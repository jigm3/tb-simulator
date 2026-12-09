import { runAbm, ST } from '../model/abm.ts'
import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'

/** Sampling interval (days) for the banded time series. */
export const BATCH_STEP = 7

export interface Band {
  /** Day of each sample */
  days: number[]
  p05: number[]
  p50: number[]
  p95: number[]
  mean: number[]
}

export interface ScenarioStats {
  /** Cumulative active TB cases over time (including the case that starts the outbreak) */
  cum: Band
  /** Cases over 5 years, per run (including the case that starts the outbreak) */
  cases: number[]
  deaths: number[]
  infections: number[]
}

export interface Summary {
  mean: number
  p05: number
  p50: number
  p95: number
}

export interface BatchSummary {
  runs: number
  days: number
  seeds: number[]
  baseline: ScenarioStats
  plan: ScenarioStats
  /** Paired by seed: baseline cases − plan cases */
  averted: Summary
  casesBaseline: Summary
  casesPlan: Summary
  deathsBaseline: Summary
  deathsPlan: Summary
  /** Share of runs where TB spread beyond the first case */
  spreadBaseline: number
  spreadPlan: number
  /** Wall-clock milliseconds spent in the worker */
  ms: number
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function summarise(values: number[]): Summary {
  const s = [...values].sort((a, b) => a - b)
  return {
    mean: values.reduce((a, b) => a + b, 0) / Math.max(1, values.length),
    p05: quantile(s, 0.05),
    p50: quantile(s, 0.5),
    p95: quantile(s, 0.95),
  }
}

function collect(controls: Controls, seeds: number[], days: number, tick: () => void): ScenarioStats {
  const sampleDays: number[] = []
  for (let d = 0; d <= days; d += BATCH_STEP) sampleDays.push(d)
  if (sampleDays[sampleDays.length - 1] !== days) sampleDays.push(days)
  const series: number[][] = sampleDays.map(() => [])
  const cases: number[] = []
  const deaths: number[] = []
  const infections: number[] = []
  for (const seed of seeds) {
    const r = runAbm({ seed, controls, days })
    let c = r.counts[ST.I][0]
    let k = 0
    for (let d = 0; d <= days; d++) {
      if (d > 0) c += r.newActive[d]
      if (d === sampleDays[k]) {
        series[k].push(c)
        k++
      }
    }
    cases.push(r.counts[ST.I][0] + r.totals.active)
    deaths.push(r.totals.deaths)
    infections.push(r.totals.infections)
    tick()
  }
  const cum: Band = { days: sampleDays, p05: [], p50: [], p95: [], mean: [] }
  for (const vals of series) {
    const s = summarise(vals)
    cum.p05.push(s.p05)
    cum.p50.push(s.p50)
    cum.p95.push(s.p95)
    cum.mean.push(s.mean)
  }
  return { cum, cases, deaths, infections }
}

/** Runs `runs` paired seeds of the baseline and the plan. Seeds 1..runs, so results are reproducible. */
export function runBatch(
  plan: Controls,
  runs: number,
  days: number,
  onProgress: (done: number, total: number) => void,
): BatchSummary {
  const t0 = performance.now()
  const seeds = Array.from({ length: runs }, (_, i) => i + 1)
  const total = runs * 2
  let done = 0
  const tick = () => {
    done++
    if (done % 4 === 0 || done === total) onProgress(done, total)
  }
  const baseline = collect(DEFAULT_CONTROLS, seeds, days, tick)
  const p = collect(plan, seeds, days, tick)
  const averted = baseline.cases.map((c, i) => c - p.cases[i])
  const spread = (cs: number[]) => cs.filter((c) => c > 1).length / cs.length
  return {
    runs,
    days,
    seeds,
    baseline,
    plan: p,
    averted: summarise(averted),
    casesBaseline: summarise(baseline.cases),
    casesPlan: summarise(p.cases),
    deathsBaseline: summarise(baseline.deaths),
    deathsPlan: summarise(p.deaths),
    spreadBaseline: spread(baseline.cases),
    spreadPlan: spread(p.cases),
    ms: performance.now() - t0,
  }
}
