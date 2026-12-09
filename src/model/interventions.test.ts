import { describe, expect, it } from 'vitest'
import { runAbm } from './abm.ts'
import { type Controls, DEFAULT_CONTROLS } from './controls.ts'
import { IDX, runOde } from './ode.ts'
import { defaultParamValues } from './params.ts'

const base = DEFAULT_CONTROLS
const odeActive = (c: Controls) => {
  const r = runOde(defaultParamValues(), c)
  return r.states[r.states.length - 1][IDX.cumActive]
}
const odeInfections = (c: Controls) => {
  const r = runOde(defaultParamValues(), c)
  return r.states[r.states.length - 1][IDX.cumInfections]
}

/** Paired seeds, higher infectiousness (q = 3.9, within the sourced range) so effects stand out of the noise. */
function abmTotals(c: Controls, seeds = 40) {
  const params = { ...defaultParamValues(), quantaPerHour: 3.9 }
  const t = { active: 0, infections: 0, screenDetected: 0, tptCleared: 0, relapses: 0, stopped: 0 }
  for (let seed = 1; seed <= seeds; seed++) {
    const r = runAbm({ seed, controls: c, params })
    t.active += r.totals.active
    t.infections += r.totals.infections
    t.screenDetected += r.totals.screenDetected
    t.tptCleared += r.totals.tptCleared
    for (const evs of r.events)
      for (const e of evs) {
        if (e.kind === 'relapse') t.relapses++
        if (e.kind === 'treatment-stopped') t.stopped++
      }
  }
  return t
}

describe('interventions: ODE', () => {
  it('screening campaigns reduce cases; X-ray beats symptoms; more often beats less often', () => {
    const none = odeActive(base)
    const sym = odeActive({ ...base, screeningEnabled: true, screeningMethod: 'symptom' })
    const cxr = odeActive({ ...base, screeningEnabled: true, screeningMethod: 'cxr' })
    const cxrOften = odeActive({ ...base, screeningEnabled: true, screeningMethod: 'cxr', screeningIntervalDays: 60 })
    expect(sym).toBeLessThan(none)
    expect(cxr).toBeLessThan(sym)
    expect(cxrOften).toBeLessThan(cxr)
  })

  it('preventive treatment reduces cases, more with higher coverage and completion', () => {
    const none = odeActive(base)
    const low = odeActive({ ...base, tptEnabled: true, tptCoverage: 0.3, tptCompletion: 0.5 })
    const high = odeActive({ ...base, tptEnabled: true, tptCoverage: 1, tptCompletion: 0.95 })
    expect(low).toBeLessThan(none)
    expect(high).toBeLessThan(low)
  })

  it('better treatment adherence means fewer relapse cases', () => {
    expect(odeActive({ ...base, adherence: 0.95 })).toBeLessThan(odeActive({ ...base, adherence: 0.6 }))
  })

  it('open windows at night reduce infections', () => {
    expect(odeInfections({ ...base, nightWindowsOpenShare: 1 })).toBeLessThan(odeInfections(base))
  })

  it('cash support and outreach reduce cases (better completion, shorter delays far away)', () => {
    expect(odeActive({ ...base, cashSupport: true })).toBeLessThan(odeActive(base))
    expect(odeActive({ ...base, outreach: true })).toBeLessThan(odeActive(base))
  })

  it('shorter diagnosis delay reduces cases', () => {
    expect(odeActive({ ...base, diagnosisDelayDays: 30 })).toBeLessThan(odeActive({ ...base, diagnosisDelayDays: 150 }))
  })
})

describe('interventions: agent-based model', { timeout: 120_000 }, () => {
  it('screening campaigns find cases and reduce transmission', () => {
    const none = abmTotals(base)
    const cxr = abmTotals({ ...base, screeningEnabled: true, screeningMethod: 'cxr', screeningIntervalDays: 60 })
    expect(none.screenDetected).toBe(0)
    expect(cxr.screenDetected).toBeGreaterThan(0)
    expect(cxr.infections).toBeLessThan(none.infections)
  })

  it('preventive treatment clears latent infections and reduces cases', () => {
    const none = abmTotals(base)
    const tpt = abmTotals({ ...base, tptEnabled: true, tptCoverage: 1, tptCompletion: 0.95 })
    expect(tpt.tptCleared).toBeGreaterThan(0)
    expect(tpt.active).toBeLessThan(none.active)
  })

  it('poor adherence produces more relapses', () => {
    const good = abmTotals({ ...base, adherence: 0.95 })
    const poor = abmTotals({ ...base, adherence: 0.55 })
    expect(poor.relapses).toBeGreaterThan(good.relapses)
  })

  it('open windows at night reduce infections', () => {
    const shut = abmTotals(base)
    const open = abmTotals({ ...base, nightWindowsOpenShare: 1 })
    expect(open.infections).toBeLessThan(shut.infections)
  })

  it('cash support means fewer people stop treatment early', () => {
    const none = abmTotals(base)
    const cash = abmTotals({ ...base, cashSupport: true })
    expect(cash.stopped).toBeLessThan(none.stopped)
  })

  it('faster diagnosis reduces cases', () => {
    const fast = abmTotals({ ...base, diagnosisDelayDays: 21 })
    const slow = abmTotals({ ...base, diagnosisDelayDays: 150 })
    expect(fast.active).toBeLessThan(slow.active)
  })
})
