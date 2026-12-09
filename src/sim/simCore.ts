import { runAbm, type AbmResult } from '../model/abm.ts'
import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'
import { type BatchSummary, runBatch } from './batch.ts'
import { type Tornado, tornado } from '../model/sensitivity.ts'
import { type InfectiousnessKey, DEFAULT_INFECTIOUSNESS, scenarioParams } from '../model/scenario.ts'

export const DEFAULT_SEED = 149

export interface PairRequest {
  type: 'pair'
  id: number
  seed: number
  plan: Controls
  infectiousness: InfectiousnessKey
}

export interface PairResponse {
  type: 'pair'
  id: number
  plan: AbmResult
  baseline: AbmResult
}

export type SimRequest = PairRequest | BatchRequest | TornadoRequest
export type SimResponse = PairResponse | BatchProgress | BatchResponse | TornadoResponse

export interface TornadoRequest {
  type: 'tornado'
  id: number
  plan: Controls
  seeds: number
  infectiousness: InfectiousnessKey
}
export interface TornadoResponse {
  type: 'tornado'
  id: number
  result: Tornado
}

// ---- batch (scenario comparison), filled in by the comparison module
export interface BatchRequest {
  type: 'batch'
  id: number
  runs: number
  plan: Controls
  days: number
  infectiousness: InfectiousnessKey
}
export interface BatchProgress {
  type: 'progress'
  id: number
  done: number
  total: number
}
export interface BatchResponse {
  type: 'batch'
  id: number
  summary: BatchSummary
}

export function runPair(
  seed: number,
  plan: Controls,
  infectiousness: InfectiousnessKey = DEFAULT_INFECTIOUSNESS,
): { plan: AbmResult; baseline: AbmResult } {
  const params = scenarioParams(infectiousness)
  const baseline = runAbm({ seed, controls: DEFAULT_CONTROLS, params })
  const same = JSON.stringify(plan) === JSON.stringify(DEFAULT_CONTROLS)
  return { baseline, plan: same ? baseline : runAbm({ seed, controls: plan, params }) }
}

export function handleRequest(req: SimRequest, post: (m: SimResponse) => void): void {
  if (req.type === 'pair') {
    const r = runPair(req.seed, req.plan, req.infectiousness)
    post({ type: 'pair', id: req.id, ...r })
  } else if (req.type === 'batch') {
    const summary = runBatch(
      req.plan,
      req.runs,
      req.days,
      (done, total) => post({ type: 'progress', id: req.id, done, total }),
      scenarioParams(req.infectiousness),
    )
    post({ type: 'batch', id: req.id, summary })
  } else if (req.type === 'tornado') {
    const result = tornado(req.plan, {
      seeds: req.seeds,
      base: scenarioParams(req.infectiousness),
      onProgress: (done, total) => post({ type: 'progress', id: req.id, done, total }),
    })
    post({ type: 'tornado', id: req.id, result })
  }
}
