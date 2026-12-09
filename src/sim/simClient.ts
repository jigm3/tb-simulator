import type { AbmResult } from '../model/abm.ts'
import type { Controls } from '../model/controls.ts'
import type { BatchSummary } from './batch.ts'
import { handleRequest, type SimRequest, type SimResponse } from './simCore.ts'

type Listener = (m: SimResponse) => void

/**
 * Talks to the simulation worker. Falls back to running on the main thread
 * when Workers are unavailable (tests, very old browsers).
 */
class SimClient {
  private worker: Worker | null = null
  private listeners = new Map<number, Listener>()
  private nextId = 1

  private ensure(): Worker | null {
    if (this.worker || typeof Worker === 'undefined') return this.worker
    try {
      this.worker = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
      this.worker.onmessage = (e: MessageEvent<SimResponse>) => this.listeners.get(e.data.id)?.(e.data)
    } catch {
      this.worker = null
    }
    return this.worker
  }

  private send(req: SimRequest, listener: Listener) {
    this.listeners.set(req.id, listener)
    const w = this.ensure()
    if (w) w.postMessage(req)
    else setTimeout(() => handleRequest(req, (m) => this.listeners.get(m.id)?.(m)), 0)
  }

  pair(seed: number, plan: Controls): Promise<{ plan: AbmResult; baseline: AbmResult }> {
    const id = this.nextId++
    return new Promise((resolve) => {
      this.send({ type: 'pair', id, seed, plan }, (m) => {
        if (m.type === 'pair') {
          this.listeners.delete(id)
          resolve({ plan: m.plan, baseline: m.baseline })
        }
      })
    })
  }

  batch(plan: Controls, runs: number, days: number, onProgress: (done: number, total: number) => void): Promise<BatchSummary> {
    const id = this.nextId++
    return new Promise((resolve) => {
      this.send({ type: 'batch', id, plan, runs, days }, (m) => {
        if (m.type === 'progress') onProgress(m.done, m.total)
        else if (m.type === 'batch') {
          this.listeners.delete(id)
          resolve(m.summary)
        }
      })
    })
  }
}

export const simClient = new SimClient()
