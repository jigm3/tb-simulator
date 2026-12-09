import { runAbm, ST } from '../model/abm.ts'
import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'
import type { ParamValues } from '../model/params.ts'

/** A run counts as a large outbreak when at least this many people have TB, counting the first case. */
export const LARGE_OUTBREAK = 10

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
  /** Cumulative active TB cases over time (including the first case) */
  cum: Band
  /** Cases over 5 years, per run (including the first case) */
  cases: number[]
  /** People who developed TB during the run (not counting the first case), per run */
  fresh: number[]
  deaths: number[]
  /** Distinct people infected at least once over 5 years, per run */
  infected: number[]
  /** Infection events in people who already carried TB infection, per run (secondary detail) */
  reinfections: number[]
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
  /** Paired by seed: baseline − plan, distinct people infected (headline) */
  infectedAverted: Summary
  infectedBaseline: Summary
  infectedPlan: Summary
  /** Infection events in people already carrying TB infection (secondary detail) */
  reinfectionsBaseline: Summary
  reinfectionsPlan: Summary
  /** 1 − plan mean / baseline mean (0 when the baseline mean is 0). Negative if the plan is worse. */
  casesReduction: number
  infectedReduction: number
  /** Share of runs where someone new developed TB (beyond the first case) */
  spreadBaseline: number
  spreadPlan: number
  /** Share of runs with at least LARGE_OUTBREAK cases */
  largeBaseline: number
  largePlan: number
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

function collect(controls: Controls, params: ParamValues | undefined, seeds: number[], days: number, tick: () => void): ScenarioStats {
  const sampleDays: number[] = []
  for (let d = 0; d <= days; d += BATCH_STEP) sampleDays.push(d)
  if (sampleDays[sampleDays.length - 1] !== days) sampleDays.push(days)
  const series: number[][] = sampleDays.map(() => [])
  const cases: number[] = []
  const deaths: number[] = []
  const infected: number[] = []
  const reinfections: number[] = []
  const fresh: number[] = []
  for (const seed of seeds) {
    const r = runAbm({ seed, controls, days, params })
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
    fresh.push(r.totals.active)
    deaths.push(r.totals.deaths)
    infected.push(r.totals.peopleInfected)
    reinfections.push(r.totals.reinfections)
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
  return { cum, cases, deaths, infected, reinfections, fresh }
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length)
/** Relative reduction of the mean, e.g. 0.62 for “62% fewer”. */
export function reduction(baseline: number[], plan: number[]): number {
  const b = mean(baseline)
  return b > 0 ? 1 - mean(plan) / b : 0
}

/**
 * Runs `runs` paired seeds of the baseline and the plan. Seeds 1..runs, so results are reproducible.
 * `params` (e.g. a more infectious scenario) applies to both, so only the plan differs.
 */
export function runBatch(
  plan: Controls,
  runs: number,
  days: number,
  onProgress: (done: number, total: number) => void,
  params?: ParamValues,
): BatchSummary {
  const t0 = performance.now()
  const seeds = Array.from({ length: runs }, (_, i) => i + 1)
  const total = runs * 2
  let done = 0
  const tick = () => {
    done++
    if (done % 4 === 0 || done === total) onProgress(done, total)
  }
  const baseline = collect(DEFAULT_CONTROLS, params, seeds, days, tick)
  const p = collect(plan, params, seeds, days, tick)
  const averted = baseline.cases.map((c, i) => c - p.cases[i])
  const infAverted = baseline.infected.map((c, i) => c - p.infected[i])
  const share = (cs: number[], min: number) => cs.filter((c) => c >= min).length / Math.max(1, cs.length)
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
    infectedAverted: summarise(infAverted),
    infectedBaseline: summarise(baseline.infected),
    infectedPlan: summarise(p.infected),
    reinfectionsBaseline: summarise(baseline.reinfections),
    reinfectionsPlan: summarise(p.reinfections),
    casesReduction: reduction(baseline.cases, p.cases),
    infectedReduction: reduction(baseline.infected, p.infected),
    spreadBaseline: share(baseline.fresh, 1),
    spreadPlan: share(p.fresh, 1),
    largeBaseline: share(baseline.cases, LARGE_OUTBREAK),
    largePlan: share(p.cases, LARGE_OUTBREAK),
    ms: performance.now() - t0,
  }
}
