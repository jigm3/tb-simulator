import type { AbmResult } from '../model/abm.ts'
import type { Controls } from '../model/controls.ts'
import type { BatchSummary } from './batch.ts'
import type { Tornado } from '../model/sensitivity.ts'
import { type InfectiousnessKey, DEFAULT_INFECTIOUSNESS } from '../model/scenario.ts'
import { handleRequest, type SimRequest, type SimResponse } from './simCore.ts'

type Listener = (m: SimResponse) => void

/**
 * Talks to the simulation worker. Falls back to running on the main thread
 * when Workers are unavailable (tests, very old browsers).
 */
class SimClient {
  /** One worker for the live run, one for batch comparisons, so a batch never delays the live view. */
  private workers: Record<'live' | 'batch', Worker | null> = { live: null, batch: null }
  private listeners = new Map<number, Listener>()
  private nextId = 1

  private ensure(kind: 'live' | 'batch'): Worker | null {
    if (this.workers[kind] || typeof Worker === 'undefined') return this.workers[kind]
    try {
      const w = new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
      w.onmessage = (e: MessageEvent<SimResponse>) => this.listeners.get(e.data.id)?.(e.data)
      this.workers[kind] = w
    } catch {
      this.workers[kind] = null
    }
    return this.workers[kind]
  }

  private send(req: SimRequest, listener: Listener) {
    this.listeners.set(req.id, listener)
    const w = this.ensure(req.type === 'pair' ? 'live' : 'batch')
    if (w) w.postMessage(req)
    else setTimeout(() => handleRequest(req, (m) => this.listeners.get(m.id)?.(m)), 0)
  }

  pair(seed: number, plan: Controls, infectiousness: InfectiousnessKey = DEFAULT_INFECTIOUSNESS): Promise<{ plan: AbmResult; baseline: AbmResult }> {
    const id = this.nextId++
    return new Promise((resolve) => {
      this.send({ type: 'pair', id, seed, plan, infectiousness }, (m) => {
        if (m.type === 'pair') {
          this.listeners.delete(id)
          resolve({ plan: m.plan, baseline: m.baseline })
        }
      })
    })
  }

  batch(
    plan: Controls,
    runs: number,
    days: number,
    onProgress: (done: number, total: number) => void,
    infectiousness: InfectiousnessKey = DEFAULT_INFECTIOUSNESS,
  ): Promise<BatchSummary> {
    const id = this.nextId++
    return new Promise((resolve) => {
      this.send({ type: 'batch', id, plan, runs, days, infectiousness }, (m) => {
        if (m.type === 'progress') onProgress(m.done, m.total)
        else if (m.type === 'batch') {
          this.listeners.delete(id)
          resolve(m.summary)
        }
      })
    })
  }

  tornado(
    plan: Controls,
    seeds: number,
    onProgress: (done: number, total: number) => void,
    infectiousness: InfectiousnessKey = DEFAULT_INFECTIOUSNESS,
  ): Promise<Tornado> {
    const id = this.nextId++
    return new Promise((resolve) => {
      this.send({ type: 'tornado', id, plan, seeds, infectiousness }, (m) => {
        if (m.type === 'progress') onProgress(m.done, m.total)
        else if (m.type === 'tornado') {
          this.listeners.delete(id)
          resolve(m.result)
        }
      })
    })
  }
}

export const simClient = new SimClient()
