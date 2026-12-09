import { ST, runAbm } from './abm.ts'
import { type Controls, DEFAULT_CONTROLS } from './controls.ts'
import { IDX, buildOdeRates, defaultInit, initialState, solveOde } from './ode.ts'
import { PARAMS, type ParamKey, type ParamValues, defaultParamValues } from './params.ts'

/**
 * One-at-a-time sensitivity of "cases averted" to each parameter's documented range.
 *
 * Step 1 (fast screen): the compartmental model ranks every parameter by how much moving it
 * to either end of its range changes the cases averted. Parameters the plan's own levers
 * override, or that have no effect, drop out.
 * Step 2 (the numbers shown): for the top parameters, the agent-based model, the one behind
 * the headline comparison, is run at the low and the high end on the same paired seeds.
 * The compartmental model alone is not used for the bars: it describes a large mean-field
 * epidemic, whereas in the structured neighborhood most introductions fizzle out, so its absolute
 * numbers are several times larger than the agent model's.
 */

export interface TornadoRow {
  key: ParamKey
  label: string
  assumption: boolean
  unit: string
  lowValue: number
  highValue: number
  /** Mean cases averted with the parameter at the low / high end of its range */
  atLow: number
  atHigh: number
}

export interface Tornado {
  /** Mean cases averted with every parameter central */
  central: number
  /** Standard error of a bar end (paired runs), as a guide to noise */
  se: number
  seeds: number
  rows: TornadoRow[]
  ms: number
}

const DAYS = 5 * 365

function odeCases(p: ParamValues, c: Controls): number {
  const r = solveOde(buildOdeRates(p, c), initialState(defaultInit(p)), DAYS, 1)
  return r.states[r.states.length - 1][IDX.cumActive]
}

/** Parameters ranked by their effect on cases averted in the compartmental model. */
export function screenParameters(plan: Controls, top = 10, base: ParamValues = defaultParamValues()): ParamKey[] {
  const averted = (p: ParamValues) => odeCases(p, DEFAULT_CONTROLS) - odeCases(p, plan)
  const central = averted(base)
  const scored: { key: ParamKey; width: number }[] = []
  for (const key of Object.keys(PARAMS) as ParamKey[]) {
    const [lo, hi] = PARAMS[key].range
    if (lo === hi) continue
    const a = averted({ ...base, [key]: lo })
    const b = averted({ ...base, [key]: hi })
    const width = Math.max(Math.abs(a - central), Math.abs(b - central))
    if (width > 1e-6) scored.push({ key, width })
  }
  scored.sort((x, y) => y.width - x.width)
  return scored.slice(0, top).map((s) => s.key)
}

function abmCases(seed: number, params: ParamValues, controls: Controls): number {
  const r = runAbm({ seed, params, controls })
  return r.counts[ST.I][0] + r.totals.active
}

/** Paired cases averted, one value per seed. */
function avertedAbm(params: ParamValues, plan: Controls, seeds: number): number[] {
  const out: number[] = []
  for (let s = 1; s <= seeds; s++) out.push(abmCases(s, params, DEFAULT_CONTROLS) - abmCases(s, params, plan))
  return out
}

const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length

export function tornado(
  plan: Controls,
  opts: {
    seeds?: number
    top?: number
    onProgress?: (done: number, total: number) => void
    /** Central parameter values (default: the sourced defaults); each bar moves one of them to its range ends */
    base?: ParamValues
  } = {},
): Tornado {
  const t0 = performance.now()
  const seeds = opts.seeds ?? 30
  const base = opts.base ?? defaultParamValues()
  const keys = screenParameters(plan, opts.top ?? 10, base)
  const total = 1 + keys.length * 2
  let done = 0
  const tick = () => opts.onProgress?.(++done, total)

  const c = avertedAbm(base, plan, seeds)
  tick()
  const central = mean(c)
  const sd = Math.sqrt(c.reduce((a, v) => a + (v - central) ** 2, 0) / Math.max(1, c.length - 1))

  const rows: TornadoRow[] = keys.map((key) => {
    const prm = PARAMS[key] as (typeof PARAMS)[ParamKey] & { assumption?: boolean }
    const [lo, hi] = prm.range
    const atLow = mean(avertedAbm({ ...base, [key]: lo }, plan, seeds))
    tick()
    const atHigh = mean(avertedAbm({ ...base, [key]: hi }, plan, seeds))
    tick()
    return { key, label: prm.label, assumption: !!prm.assumption, unit: prm.unit, lowValue: lo, highValue: hi, atLow, atHigh }
  })
  rows.sort((a, b) => Math.abs(b.atHigh - b.atLow) - Math.abs(a.atHigh - a.atLow))
  return { central, se: sd / Math.sqrt(seeds), seeds, rows, ms: performance.now() - t0 }
}
