import type { Controls } from '../model/controls.ts'

/** Filled in by task 6 (scenario comparison). */
export interface BatchSummary {
  runs: number
}

export function runBatch(_plan: Controls, runs: number, _days: number, _onProgress: (d: number, t: number) => void): BatchSummary {
  return { runs }
}
