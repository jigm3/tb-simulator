/**
 * Deterministic compartmental TB model, solved with fixed-step RK4.
 *
 * Compartments (people):
 *   S   susceptible (never infected, or cleared by preventive treatment → see R)
 *   E   early latent infection (recent; higher progression risk)
 *   L   late latent infection
 *   I   active TB, not yet diagnosed (infectious)
 *   T   on treatment (infectious only for the first days, see fT)
 *   PC  recovered after completing treatment, still inside the relapse window
 *   PI  recovered after stopping treatment early, inside the (higher) relapse window
 *   R   recovered / protected (self-cure, finished relapse window, successful preventive treatment)
 *   D   cumulative TB deaths (tracked so S+…+R+D is conserved)
 * plus three cumulative counters: infections, new active cases, diagnoses.
 *
 * The population is closed: there are no births, migration or other deaths, and
 * the only exits are TB deaths, which accumulate in D. Diagnosis delay and
 * treatment outcomes are the neighborhood-wide averages of the per-building values in
 * access.ts. The programs are spread evenly over everyone: shelter screening becomes a
 * small diagnosis rate for the whole population (the shelter's share of residents),
 * latent TB testing a steady clearing rate of latent infection, and contact
 * investigation a clearing of latent infection per diagnosis. Contact investigation
 * also finds active cases in the agent-based model; the ODE leaves that out.
 */
import { neighborhoodAccess, odds, prob } from './access.ts'
import { type Controls, DEFAULT_CONTROLS, regimenCompletion } from './controls.ts'
import { defaultParamValues, type ParamValues, perDay } from './params.ts'
import { BUILDINGS, betaFromSetting, contactsPerCase, N_TOTAL, SHELTER } from './setting.ts'

export const IDX = {
  S: 0,
  E: 1,
  L: 2,
  I: 3,
  T: 4,
  PC: 5,
  PI: 6,
  R: 7,
  D: 8,
  cumInfections: 9,
  cumActive: 10,
  cumDiagnosed: 11,
} as const
export const N_VARS = 12
/** Indices of the living compartments. */
export const ALIVE = [IDX.S, IDX.E, IDX.L, IDX.I, IDX.T, IDX.PC, IDX.PI, IDX.R] as const

/** All rates per day; probabilities are per event. */
export interface OdeRates {
  /** Transmission coefficient: λ = beta · (I + fT·T) / N */
  beta: number
  /** Early latent → active */
  eps: number
  /** Early latent → late latent */
  kappa: number
  /** Late latent → active */
  nu: number
  /** Relative susceptibility to reinfection: late latent, recovered */
  rrL: number
  rrR: number
  /** Active (undiagnosed) → recovered */
  selfCure: number
  /** Active (undiagnosed) → death */
  muTB: number
  /** Active → treatment: passive diagnosis plus screening */
  diag: number
  /** Treatment exit rate (1 / duration) */
  tau: number
  /** Relative infectiousness of a person on treatment, averaged over the course */
  fT: number
  /** Treatment outcome shares, summing to 1 */
  pComplete: number
  pIncomplete: number
  pDeathTx: number
  /** Relapse risk in each post-treatment group, and the rate at which the window closes */
  pRelapseComplete: number
  pRelapseIncomplete: number
  relapseWindowRate: number
  /**
   * Latent infections cleared per diagnosis, per latent person, per head of
   * population: contacts × evaluated × test sensitivity × start × completion × efficacy.
   */
  tptPerDiagnosis: number
  /** Latent TB testing: rate at which latent infection is cleared, per day */
  tptTesting: number
}

export interface OdeInit {
  N: number
  /** Initial undiagnosed active cases */
  I0: number
  /** Initial late-latent share of the rest */
  latentShare: number
  /** Optional initial early-latent count */
  E0?: number
}

export { contactsPerCase }

/** Continuous-rate equivalent of a campaign every `interval` days with sensitivity `sens`. */
export function screeningRate(sens: number, intervalDays: number): number {
  return -Math.log(1 - sens) / intervalDays
}

/** Completion of the chosen preventive regimen, with video observation for 3HP when VDOT is on. */
export function tptCompletionFor(p: ParamValues, c: Controls): number {
  return c.regimen === '3HP' && c.vdot ? p.tptCompletion3HPVideo : regimenCompletion(p as unknown as Record<string, number>, c.regimen)
}

export function buildOdeRates(p: ParamValues = defaultParamValues(), c: Controls = DEFAULT_CONTROLS): OdeRates {
  const shares = neighborhoodAccess(p, c)
  const shelterShare = BUILDINGS[SHELTER].people / N_TOTAL
  const screen = c.shelterScreening ? shelterShare * screeningRate(p.screenSensitivityCXR, c.shelterScreeningIntervalDays) : 0
  const tptChain = p.igraSensitivity * tptCompletionFor(p, c) * p.tptEfficacy
  const evaluated = prob(odds(c.contactEvaluated) * shares.referralOdds)
  const referred = prob(odds(p.ltbiReferralCompletion) * shares.referralOdds)
  return {
    beta: betaFromSetting(p, c),
    eps: perDay(p.earlyProgressionRate),
    kappa: perDay(p.stabilizationRate),
    nu: perDay(p.lateReactivationRate),
    rrL: p.reinfectionRRLatent,
    rrR: p.reinfectionRRRecovered,
    selfCure: perDay(p.selfCureRate),
    muTB: perDay(p.untreatedMortalityRate),
    diag: shares.diagRate + screen,
    tau: 1 / p.treatmentDurationDays,
    fT: Math.min(1, p.infectiousDaysOnTreatment / p.treatmentDurationDays),
    pComplete: shares.complete,
    pIncomplete: shares.incomplete,
    pDeathTx: shares.death,
    pRelapseComplete: p.relapseAfterCompletion,
    pRelapseIncomplete: p.relapseAfterIncomplete,
    relapseWindowRate: 1 / p.relapseMeanDays,
    tptPerDiagnosis: c.contactInvestigation ? contactsPerCase() * evaluated * p.contactTreatmentStart * tptChain : 0,
    tptTesting: c.ltbiTesting ? (p.ltbiTestUptake / 365) * referred * p.ltbiTreatmentStart * tptChain : 0,
  }
}

export function initialState(init: OdeInit): Float64Array {
  const y = new Float64Array(N_VARS)
  const E0 = init.E0 ?? 0
  const rest = init.N - init.I0 - E0
  y[IDX.I] = init.I0
  y[IDX.E] = E0
  y[IDX.L] = rest * init.latentShare
  y[IDX.S] = rest - y[IDX.L]
  return y
}

export function defaultInit(p: ParamValues = defaultParamValues()): OdeInit {
  return { N: N_TOTAL, I0: 1, latentShare: p.initialLatentPrevalence }
}

/** Right-hand side dy/dt. Writes into `out`. */
export function derivatives(y: Float64Array, r: OdeRates, out: Float64Array): void {
  const S = y[IDX.S],
    E = y[IDX.E],
    L = y[IDX.L],
    I = y[IDX.I],
    T = y[IDX.T],
    PC = y[IDX.PC],
    PI = y[IDX.PI],
    R = y[IDX.R]
  const N = S + E + L + I + T + PC + PI + R
  const lam = N > 0 ? (r.beta * (I + r.fT * T)) / N : 0
  const diagFlux = r.diag * I
  const tptE = (N > 0 ? (diagFlux * r.tptPerDiagnosis * E) / N : 0) + r.tptTesting * E
  const tptL = (N > 0 ? (diagFlux * r.tptPerDiagnosis * L) / N : 0) + r.tptTesting * L
  const reinfR = lam * r.rrR
  const relC = r.relapseWindowRate * PC
  const relI = r.relapseWindowRate * PI
  const newInf = lam * S + lam * r.rrL * L + reinfR * (PC + PI + R)
  const newActive = r.eps * E + r.nu * L + r.pRelapseComplete * relC + r.pRelapseIncomplete * relI

  out[IDX.S] = -lam * S
  out[IDX.E] = newInf - (r.eps + r.kappa) * E - tptE
  out[IDX.L] = r.kappa * E - lam * r.rrL * L - r.nu * L - tptL
  out[IDX.I] = newActive - (r.diag + r.selfCure + r.muTB) * I
  out[IDX.T] = diagFlux - r.tau * T
  out[IDX.PC] = r.tau * r.pComplete * T - relC - reinfR * PC
  out[IDX.PI] = r.tau * r.pIncomplete * T - relI - reinfR * PI
  out[IDX.R] =
    r.selfCure * I +
    (1 - r.pRelapseComplete) * relC +
    (1 - r.pRelapseIncomplete) * relI +
    tptE +
    tptL -
    reinfR * R
  out[IDX.D] = r.muTB * I + r.tau * r.pDeathTx * T
  out[IDX.cumInfections] = newInf
  out[IDX.cumActive] = newActive
  out[IDX.cumDiagnosed] = diagFlux
}

/** One classical RK4 step of size dt (days). Returns a new state. */
export function rk4Step(y: Float64Array, r: OdeRates, dt: number): Float64Array {
  const n = y.length
  const k1 = new Float64Array(n),
    k2 = new Float64Array(n),
    k3 = new Float64Array(n),
    k4 = new Float64Array(n),
    tmp = new Float64Array(n)
  derivatives(y, r, k1)
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k1[i]
  derivatives(tmp, r, k2)
  for (let i = 0; i < n; i++) tmp[i] = y[i] + 0.5 * dt * k2[i]
  derivatives(tmp, r, k3)
  for (let i = 0; i < n; i++) tmp[i] = y[i] + dt * k3[i]
  derivatives(tmp, r, k4)
  const next = new Float64Array(n)
  for (let i = 0; i < n; i++) next[i] = y[i] + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i])
  return next
}

export interface OdeResult {
  /** Day of each row (0..days) */
  t: Float64Array
  /** One state vector per day */
  states: Float64Array[]
}

/**
 * Integrates for `days` days with `stepsPerDay` RK4 steps per day and records
 * the state once a day.
 */
export function solveOde(rates: OdeRates, y0: Float64Array, days: number, stepsPerDay = 4): OdeResult {
  const dt = 1 / stepsPerDay
  const t = new Float64Array(days + 1)
  const states: Float64Array[] = [Float64Array.from(y0)]
  let y: Float64Array = Float64Array.from(y0)
  for (let d = 1; d <= days; d++) {
    for (let s = 0; s < stepsPerDay; s++) y = rk4Step(y, rates, dt)
    t[d] = d
    states.push(y)
  }
  return { t, states }
}

/** Convenience: run the default neighborhood with given parameters and controls. */
export function runOde(
  p: ParamValues = defaultParamValues(),
  c: Controls = DEFAULT_CONTROLS,
  days = 5 * 365,
): OdeResult {
  return solveOde(buildOdeRates(p, c), initialState(defaultInit(p)), days)
}

export function aliveTotal(y: Float64Array): number {
  let s = 0
  for (const i of ALIVE) s += y[i]
  return s
}
