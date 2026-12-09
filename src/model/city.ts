/**
 * Citywide layer: one compartmental TB model per New York City borough, calibrated to
 * the annual TB case counts NYC Health publishes (nycData.ts).
 *
 * Each borough is a closed, well-mixed population with the same natural history as
 * the neighborhood model (params.ts), plus background deaths balanced by entries into
 * the never-infected group so the population stays constant. Annual cases are the new
 * active TB cases in each calendar year: progression from recent infection,
 * reactivation of long-standing latent infection, and relapse.
 *
 * Two numbers are fitted per borough: the share of residents carrying late latent
 * infection at the start of the fitting window, and the transmission coefficient β.
 * Everything else is fixed at the sourced values. In New York most TB comes from
 * reactivating long-standing infection, so the fit mostly pins down the latent share;
 * β is only weakly identified and is reported with that caveat.
 */
import { ALL_YEARS, BOROUGHS, boroughCases, FIT_YEARS, impliedPopulation } from './nycData.ts'
import { type ParamValues, defaultParamValues } from './params.ts'

export interface BoroughSeries {
  name: string
  /** Population used for rates (the reports' denominators) */
  population: number
  /** Reported TB cases by calendar year */
  cases: Record<number, number>
}

export interface CityRates {
  eps: number
  kappa: number
  nu: number
  rrL: number
  rrR: number
  selfCure: number
  muTB: number
  diag: number
  txExit: number
  /** Exit rate from the recently treated group, per year */
  postTx: number
  /** Share of the recently treated who relapse */
  relapseShare: number
  mu: number
}

/** Per-year rates from the shared parameters. */
export function cityRates(p: ParamValues): CityRates {
  return {
    eps: p.earlyProgressionRate,
    kappa: p.stabilizationRate,
    nu: p.lateReactivationRate,
    rrL: p.reinfectionRRLatent,
    rrR: p.reinfectionRRRecovered,
    selfCure: p.selfCureRate,
    muTB: p.untreatedMortalityRate,
    diag: 365 / p.diagnosisDelayDays,
    txExit: 365 / p.treatmentDurationDays,
    // Relapse after completed treatment happens within the relapse window, then stops
    postTx: 365 / p.relapseMeanDays,
    relapseShare: p.relapseAfterCompletion,
    mu: p.backgroundMortalityRate,
  }
}

/**
 * S, E, L, I, T, P (recently treated, may relapse), R (recovered), as people, plus
 * cumulative new active cases. TB deaths are replaced by new never-infected residents
 * along with background deaths, so the population stays constant.
 */
type Y = [number, number, number, number, number, number, number, number]

function deriv(y: Y, r: CityRates, beta: number, N: number): Y {
  const [S, E, L, I, T, P, R] = y
  const lam = (beta * I) / N
  const relapse = r.relapseShare * r.postTx * P
  const newActive = r.eps * E + r.nu * L + relapse
  return [
    r.mu * N + r.muTB * I - lam * S - r.mu * S,
    lam * (S + r.rrL * L + r.rrR * R) - (r.eps + r.kappa + r.mu) * E,
    r.kappa * E - lam * r.rrL * L - (r.nu + r.mu) * L,
    newActive - (r.diag + r.selfCure + r.muTB + r.mu) * I,
    r.diag * I - (r.txExit + r.mu) * T,
    r.txExit * T - (r.postTx + r.mu) * P,
    (1 - r.relapseShare) * r.postTx * P + r.selfCure * I - lam * r.rrR * R - r.mu * R,
    newActive,
  ]
}

const STEPS_PER_YEAR = 24

/**
 * Annual new active cases for `years` years, starting with `latentShare` of the
 * population in late latency and the active and treated groups at the steady state
 * implied by the first year's reported cases.
 */
export function simulateBorough(
  r: CityRates,
  N: number,
  latentShare: number,
  beta: number,
  years: number,
  firstYearCases: number,
): number[] {
  const I0 = firstYearCases / (r.diag + r.selfCure + r.muTB)
  const T0 = (r.diag * I0) / r.txExit
  const P0 = (r.txExit * T0) / r.postTx
  const L0 = latentShare * N
  let y: Y = [N - L0 - I0 - T0 - P0, 0, L0, I0, T0, P0, 0, 0]
  const h = 1 / STEPS_PER_YEAR
  const out: number[] = []
  for (let yr = 0; yr < years; yr++) {
    const start = y[7]
    for (let s = 0; s < STEPS_PER_YEAR; s++) {
      const k1 = deriv(y, r, beta, N)
      const k2 = deriv(y.map((v, i) => v + (h / 2) * k1[i]) as Y, r, beta, N)
      const k3 = deriv(y.map((v, i) => v + (h / 2) * k2[i]) as Y, r, beta, N)
      const k4 = deriv(y.map((v, i) => v + h * k3[i]) as Y, r, beta, N)
      y = y.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])) as Y
    }
    out.push(y[7] - start)
  }
  return out
}

export interface BoroughFit {
  name: string
  years: number[]
  /** Reported cases, null where no borough figure was published */
  reported: (number | null)[]
  modeled: number[]
  /** Years used in the fit */
  fitYears: number[]
  latentShare: number
  /** Transmission coefficient, per year */
  beta: number
  /** Mean absolute percentage error over the fitted years */
  mape: number
}

/** Poisson deviance: the natural misfit for counts. */
function deviance(model: number[], obs: number[]): number {
  let d = 0
  for (let i = 0; i < obs.length; i++) {
    const m = Math.max(model[i], 1e-9)
    const o = obs[i]
    d += 2 * ((o > 0 ? o * Math.log(o / m) : 0) - (o - m))
  }
  return d
}

/**
 * Fits the latent share and β for one borough to the reported cases in `fitYears`,
 * by a coarse grid followed by coordinate refinement. Deterministic.
 */
export function fitBorough(s: BoroughSeries, fitYears: number[], allYears: number[], p: ParamValues = defaultParamValues()): BoroughFit {
  const r = cityRates(p)
  const y0 = allYears[0]
  const obsFit = fitYears.map((y) => s.cases[y])
  const idx = fitYears.map((y) => y - y0)
  const n = Math.max(...idx) + 1
  const first = s.cases[y0]
  const loss = (ls: number, b: number) => {
    const m = simulateBorough(r, s.population, ls, b, n, first)
    return deviance(
      idx.map((i) => m[i]),
      obsFit,
    )
  }
  // Coarse grid: latent share on a log scale, β linear (per year)
  let best = { ls: 0.05, b: 0, l: Infinity }
  for (let i = 0; i <= 24; i++) {
    const ls = Math.exp(Math.log(0.002) + (i / 24) * (Math.log(0.3) - Math.log(0.002)))
    for (let j = 0; j <= 12; j++) {
      const b = (j / 12) * 12
      const l = loss(ls, b)
      if (l < best.l) best = { ls, b, l }
    }
  }
  // Refine
  let stepL = 0.08
  let stepB = 0.6
  for (let it = 0; it < 60; it++) {
    let moved = false
    for (const [dl, db] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const ls = best.ls * Math.exp(dl * stepL)
      const b = Math.max(0, best.b + db * stepB)
      const l = loss(ls, b)
      if (l < best.l - 1e-12) {
        best = { ls, b, l }
        moved = true
      }
    }
    if (!moved) {
      stepL /= 2
      stepB /= 2
    }
  }
  const modeled = simulateBorough(r, s.population, best.ls, best.b, allYears.length, first)
  const reported = allYears.map((y) => s.cases[y] ?? null)
  const errs = fitYears.map((y) => Math.abs(modeled[y - y0] - s.cases[y]) / Math.max(1, s.cases[y]))
  return {
    name: s.name,
    years: allYears,
    reported,
    modeled,
    fitYears,
    latentShare: best.ls,
    beta: best.b,
    mape: errs.reduce((a, b) => a + b, 0) / errs.length,
  }
}

/** Fits every borough in nycData.ts. Deterministic; takes a few hundred milliseconds. */
export function fitAllBoroughs(p: ParamValues = defaultParamValues()): BoroughFit[] {
  return BOROUGHS.map((name, b) =>
    fitBorough({ name, population: impliedPopulation(b), cases: boroughCases(b) }, FIT_YEARS, ALL_YEARS, p),
  )
}
