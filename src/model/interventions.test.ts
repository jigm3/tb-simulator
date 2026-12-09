import { describe, expect, it } from 'vitest'
import { runAbm, ST } from './abm.ts'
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
function abmTotals(c: Controls, seeds = 40, q = 3.9) {
  const params = { ...defaultParamValues(), quantaPerHour: q }
  const t = { active: 0, infections: 0, screenDetected: 0, tptCleared: 0, traced: 0, relapses: 0, stopped: 0 }
  for (let seed = 1; seed <= seeds; seed++) {
    const r = runAbm({ seed, controls: c, params })
    t.active += r.totals.active
    t.infections += r.totals.peopleInfected
    t.screenDetected += r.totals.screenDetected
    t.tptCleared += r.totals.tptCleared
    t.traced += r.totals.traced
    for (const evs of r.events)
      for (const e of evs) {
        if (e.kind === 'relapse') t.relapses++
        if (e.kind === 'treatment-stopped') t.stopped++
      }
  }
  return t
}

describe('interventions: ODE', () => {
  it('shelter screening reduces cases, more often beats less often', () => {
    const none = odeActive(base)
    const yearly = odeActive({ ...base, shelterScreening: true, shelterScreeningIntervalDays: 365 })
    const often = odeActive({ ...base, shelterScreening: true, shelterScreeningIntervalDays: 30 })
    expect(yearly).toBeLessThan(none)
    expect(often).toBeLessThan(yearly)
  })

  it('contact investigation reduces cases, more with more contacts evaluated', () => {
    const none = odeActive(base)
    const low = odeActive({ ...base, contactInvestigation: true, contactEvaluated: 0.4 })
    const high = odeActive({ ...base, contactInvestigation: true, contactEvaluated: 1 })
    expect(low).toBeLessThan(none)
    expect(high).toBeLessThan(low)
  })

  it('testing for TB infection reduces cases; regimens finished more often do more', () => {
    const none = odeActive(base)
    const h9 = odeActive({ ...base, ltbiTesting: true, regimen: '9H' })
    const r4 = odeActive({ ...base, ltbiTesting: true, regimen: '4R' })
    const hp3 = odeActive({ ...base, ltbiTesting: true, regimen: '3HP' })
    const hp3Video = odeActive({ ...base, ltbiTesting: true, regimen: '3HP', vdot: true })
    expect(h9).toBeLessThan(none)
    expect(r4).toBeLessThan(h9)
    expect(hp3).toBeLessThan(r4)
    expect(hp3Video).toBeLessThan(hp3)
  })

  it('better treatment completion means fewer relapse cases', () => {
    expect(odeActive({ ...base, adherence: 0.94 })).toBeLessThan(odeActive({ ...base, adherence: 0.6 }))
  })

  it('closing the chest center raises cases and infections; VDOT recovers part of it', () => {
    const closed = { ...base, chestCenterOpen: false }
    expect(odeActive(closed)).toBeGreaterThan(odeActive(base))
    expect(odeInfections(closed)).toBeGreaterThan(odeInfections(base))
    expect(odeActive({ ...closed, vdot: true })).toBeLessThan(odeActive(closed))
  })

  it('shorter diagnosis delay reduces cases', () => {
    expect(odeActive({ ...base, diagnosisDelayDays: 30 })).toBeLessThan(odeActive({ ...base, diagnosisDelayDays: 150 }))
  })
})

describe('interventions: agent-based model', { timeout: 180_000 }, () => {
  it('shelter screening finds cases only in the shelter', () => {
    const none = abmTotals(base)
    const s = abmTotals({ ...base, shelterScreening: true, shelterScreeningIntervalDays: 30 }, 60)
    expect(none.screenDetected).toBe(0)
    expect(s.screenDetected).toBeGreaterThan(0)
  })

  it('contact investigation clears latent infections and finds active cases', () => {
    const none = abmTotals(base)
    const ci = abmTotals({ ...base, contactInvestigation: true, contactEvaluated: 1 })
    expect(none.tptCleared).toBe(0)
    expect(ci.tptCleared).toBeGreaterThan(0)
    expect(ci.traced).toBeGreaterThan(0)
    // The effect on case counts is small (most contacts are infected before the index case
    // is diagnosed), so check the mechanism: nobody cleared by preventive treatment falls ill
    // from that infection, and contacts found with active TB start treatment.
    const params = { ...defaultParamValues(), quantaPerHour: 3.9 }
    for (let seed = 1; seed <= 10; seed++) {
      const r = runAbm({ seed, params, controls: { ...base, contactInvestigation: true, contactEvaluated: 1 } })
      for (const evs of r.events) {
        const cleared = evs.findIndex((e) => e.kind === 'tpt-cleared')
        if (cleared < 0) continue
        const nextInfection = evs.findIndex((e, i) => i > cleared && e.kind === 'infected')
        const end = nextInfection < 0 ? evs.length : nextInfection
        expect(evs.slice(cleared + 1, end).some((e) => e.kind === 'active')).toBe(false)
      }
      for (const evs of r.events)
        for (const e of evs)
          if (e.kind === 'traced') {
            expect(e.from).toBe(ST.I)
            expect(e.to).toBe(ST.T)
          }
    }
  })

  it('poor completion produces more relapses', () => {
    // Relapses are rare, so this needs many treated patients: very infectious TB, 100 paired runs
    const good = abmTotals({ ...base, adherence: 0.94 }, 100, 8.2)
    const poor = abmTotals({ ...base, adherence: 0.55 }, 100, 8.2)
    expect(poor.relapses).toBeGreaterThan(good.relapses)
  })

  it('closing the chest center means more people stop treatment; VDOT brings it back down', () => {
    const open = abmTotals(base)
    const closed = abmTotals({ ...base, chestCenterOpen: false })
    const closedVdot = abmTotals({ ...base, chestCenterOpen: false, vdot: true })
    expect(closed.stopped).toBeGreaterThan(open.stopped)
    expect(closedVdot.stopped).toBeLessThan(closed.stopped)
  })

  it('faster diagnosis reduces cases', () => {
    const fast = abmTotals({ ...base, diagnosisDelayDays: 21 })
    const slow = abmTotals({ ...base, diagnosisDelayDays: 150 })
    expect(fast.active).toBeLessThan(slow.active)
  })
})
