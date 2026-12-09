import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import {
  ALIVE,
  aliveTotal,
  buildOdeRates,
  defaultInit,
  IDX,
  initialState,
  type OdeRates,
  runOde,
  solveOde,
} from './ode.ts'
import { defaultParamValues } from './params.ts'

const zeroRates: OdeRates = {
  beta: 0,
  eps: 0,
  kappa: 0,
  nu: 0,
  rrL: 0,
  rrR: 0,
  selfCure: 0,
  muTB: 0,
  diag: 0,
  tau: 0,
  fT: 0,
  pComplete: 1,
  pIncomplete: 0,
  pDeathTx: 0,
  pRelapseComplete: 0,
  pRelapseIncomplete: 0,
  relapseWindowRate: 0,
  tptPerDiagnosis: 0,
  tptTesting: 0,
}

/** Solve s∞ = s0·exp(−R0·(1 − s∞)) style final-size relation by bisection. */
function finalSize(R0: number, s0: number, total: number): number {
  // ln(s0/s∞) = R0 (total − s∞), with fractions of N
  const f = (s: number) => Math.log(s0 / s) - R0 * (total - s)
  let lo = 1e-12,
    hi = s0 - 1e-12
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2
    // f(lo) > 0, f(hi) < 0 for R0 > 1 on the lower branch
    if (f(mid) > 0) lo = mid
    else hi = mid
  }
  return (lo + hi) / 2
}

describe('ODE model', () => {
  it('conserves total population (alive + deaths) with all processes and interventions on', () => {
    const p = defaultParamValues()
    const c = {
      ...DEFAULT_CONTROLS,
      screeningEnabled: true,
      tptEnabled: true,
      adherence: 0.7,
      nightWindowsOpenShare: 0.3,
    }
    const res = runOde(p, c, 5 * 365)
    const N0 = defaultInit(p).N
    for (const y of res.states) {
      expect(aliveTotal(y) + y[IDX.D]).toBeCloseTo(N0, 8)
      for (const i of ALIVE) expect(y[i]).toBeGreaterThanOrEqual(-1e-9)
    }
    // TB is actually happening in this run, so the check is not vacuous
    const last = res.states[res.states.length - 1]
    expect(last[IDX.cumActive]).toBeGreaterThan(0.5)
    expect(last[IDX.D]).toBeGreaterThan(0)
  })

  it('zero transmission means zero new infections', () => {
    const p = { ...defaultParamValues(), quantaPerHour: 0 }
    const rates = buildOdeRates(p, DEFAULT_CONTROLS)
    expect(rates.beta).toBe(0)
    const res = runOde(p, DEFAULT_CONTROLS, 5 * 365)
    for (const y of res.states) {
      expect(y[IDX.cumInfections]).toBe(0)
      expect(y[IDX.E]).toBe(0)
    }
    // Reactivation from the latent pool still produces cases, as it should
    const last = res.states[res.states.length - 1]
    expect(last[IDX.cumActive]).toBeGreaterThan(0)
  })

  it('reduced SIR special case matches the analytic final-size relation within 1%', () => {
    const N = 1000
    for (const R0 of [1.5, 2, 3]) {
      const gamma = 0.1
      const rates: OdeRates = { ...zeroRates, beta: R0 * gamma, eps: 0.5, selfCure: gamma }
      const y0 = initialState({ N, I0: 1, latentShare: 0 })
      const res = solveOde(rates, y0, 3000, 4)
      const last = res.states[res.states.length - 1]
      const sInf = last[IDX.S] / N
      const expected = finalSize(R0, y0[IDX.S] / N, 1)
      const attackModel = 1 - sInf
      const attackTheory = 1 - expected
      expect(Math.abs(attackModel - attackTheory) / attackTheory).toBeLessThan(0.01)
    }
  })

  it('programs reduce active cases in the default neighborhood', () => {
    const p = defaultParamValues()
    const base = runOde(p, DEFAULT_CONTROLS)
    const plan = runOde(p, { ...DEFAULT_CONTROLS, shelterScreening: true, contactInvestigation: true, ltbiTesting: true })
    const lastBase = base.states[base.states.length - 1][IDX.cumActive]
    const lastPlan = plan.states[plan.states.length - 1][IDX.cumActive]
    expect(lastPlan).toBeLessThan(lastBase)
  })
})
