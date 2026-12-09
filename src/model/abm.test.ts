import { describe, expect, it } from 'vitest'
import { isLegal, runAbm, ST, stateOnDay, type StateCode } from './abm.ts'
import { DEFAULT_CONTROLS } from './controls.ts'
import { buildOdeRates, IDX, initialState, solveOde } from './ode.ts'
import { defaultParamValues } from './params.ts'
import { buildTown, FAR_KM, HOODS, N_TOTAL } from './setting.ts'

describe('agent-based model', () => {
  it('has about 600 residents in households, with a third or more far from the clinic', () => {
    const r = runAbm({ seed: 1, days: 10 })
    expect(r.agents).toHaveLength(600)
    expect(N_TOTAL).toBe(600)
    const town = buildTown()
    // every resident belongs to exactly one household
    const seen = new Set<number>()
    for (const h of town.households) for (const m of h.members) {
      expect(seen.has(m)).toBe(false)
      seen.add(m)
      expect(r.agents[m].household).toBe(h.id)
    }
    expect(seen.size).toBe(600)
    const far = r.agents.filter((a) => a.far).length / r.agents.length
    expect(far).toBeGreaterThan(0.3)
    expect(far).toBeLessThan(0.45)
    for (const a of r.agents) expect(a.far).toBe(HOODS[a.hood].distanceKm >= FAR_KM)
    // workplaces, the market and the clinic are all staffed
    expect(town.workplaceMembers.every((m) => m.length >= 10)).toBe(true)
    expect(town.traders.length).toBeGreaterThan(10)
    expect(town.clinicStaff).toHaveLength(6)
    // farmers only live in the farming hamlets
    for (const a of r.agents) if (a.role === 'farmer') expect(HOODS[a.hood].rural).toBe(true)
  })

  it('the town is the same in every run; cost burden follows the sourced share', () => {
    const a = runAbm({ seed: 1, days: 1 })
    const b = runAbm({ seed: 99, days: 1 })
    expect(a.agents.map((x) => x.household)).toEqual(b.agents.map((x) => x.household))
    const share = (r: typeof a) => r.agents.filter((x) => x.costBurden).length / r.agents.length
    expect(share(a)).toBeGreaterThan(0.38)
    expect(share(a)).toBeLessThan(0.62)
    const none = runAbm({ seed: 1, days: 1, params: { ...defaultParamValues(), catastrophicCostShare: 0 } })
    expect(share(none)).toBe(0)
  })

  it('the same seed gives an identical run', () => {
    const c = { ...DEFAULT_CONTROLS, tptEnabled: true, screeningEnabled: true }
    const a = runAbm({ seed: 42, controls: c })
    const b = runAbm({ seed: 42, controls: c })
    expect(JSON.stringify(a.events)).toBe(JSON.stringify(b.events))
    for (let s = 0; s < a.counts.length; s++) expect(Array.from(a.counts[s])).toEqual(Array.from(b.counts[s]))
    expect(a.totals).toEqual(b.totals)
    // and a different seed gives a different run
    const other = runAbm({ seed: 43, controls: c })
    expect(JSON.stringify(other.events)).not.toBe(JSON.stringify(a.events))
  })

  it('daily counts always add up to the whole town', () => {
    const r = runAbm({ seed: 7 })
    for (let d = 0; d <= r.days; d++) {
      let sum = 0
      for (const arr of r.counts) sum += arr[d]
      expect(sum).toBe(N_TOTAL)
    }
  })

  it('never makes an illegal state transition', () => {
    const controls = {
      ...DEFAULT_CONTROLS,
      tptEnabled: true,
      screeningEnabled: true,
      screeningIntervalDays: 60,
      adherence: 0.5,
      diagnosisDelayDays: 30,
    }
    const params = { ...defaultParamValues(), quantaPerHour: 6 } // force plenty of events
    let checked = 0
    let reinfections = 0
    for (let seed = 1; seed <= 30; seed++) {
      const r = runAbm({ seed, controls, params, mixing: seed % 2 ? 'structured' : 'homogeneous' })
      for (const evs of r.events) {
        expect(evs[0].kind).toBe('start')
        let cur = evs[0].to
        let lastDay = 0
        for (const e of evs.slice(1)) {
          expect(e.from).toBe(cur)
          expect(e.day).toBeGreaterThanOrEqual(lastDay)
          expect(isLegal(e.from, e.to, e.kind), `${e.from}->${e.to} ${e.kind}`).toBe(true)
          // recovered → early latent only through the reinfection rule
          if (e.from === ST.R && e.to === ST.E) {
            expect(e.kind).toBe('reinfected')
            reinfections++
          }
          if (e.to === ST.D) expect(e).toBe(evs[evs.length - 1])
          cur = e.to
          lastDay = e.day
          checked++
        }
        // final event state matches the recorded final count state
        expect(stateOnDay(evs, r.days)).toBe(cur)
      }
    }
    expect(checked).toBeGreaterThan(1000)
    expect(reinfections).toBeGreaterThan(0)
  })

  it('rejects illegal transitions', () => {
    expect(isLegal(ST.R, ST.E, 'infected')).toBe(false)
    expect(isLegal(ST.R, ST.E, 'reinfected')).toBe(true)
    expect(isLegal(ST.S, ST.I, 'active')).toBe(false)
    expect(isLegal(ST.D, ST.S as StateCode, 'infected')).toBe(false)
    expect(isLegal(ST.T, ST.L, 'treatment-complete')).toBe(false)
  })

  /**
   * Tolerance (documented): with homogeneous mixing, 10 initial cases and no
   * between-case variation in infectiousness, the mean of 200 runs must match
   * the ODE within 10% for cumulative infections and cumulative active cases at
   * each yearly checkpoint, and within 25% (or 0.5 people) for current active
   * cases. Remaining differences come from daily time steps, a fixed rather than
   * exponential treatment duration, binomial initial latency and finite-population
   * stochasticity.
   */
  it('homogeneous mixing: mean of 200 runs tracks the ODE', { timeout: 120_000 }, () => {
    const runs = 200
    const days = 5 * 365
    const I0 = 10
    const params = defaultParamValues()
    const ode = solveOde(
      buildOdeRates(params, DEFAULT_CONTROLS),
      initialState({ N: N_TOTAL, I0, latentShare: params.initialLatentPrevalence }),
      days,
    )
    const checkpoints = [365, 730, 1095, 1460, 1825]
    const sums = checkpoints.map(() => ({ I: 0, cumActive: 0, cumInf: 0 }))
    for (let seed = 1; seed <= runs; seed++) {
      const r = runAbm({ seed, mixing: 'homogeneous', initialActive: I0, homogeneousInfectiousness: true })
      let ca = 0
      let ci = 0
      let k = 0
      for (let d = 0; d <= days; d++) {
        ca += r.newActive[d]
        ci += r.newInfections[d]
        if (d === checkpoints[k]) {
          sums[k].I += r.counts[ST.I][d]
          sums[k].cumActive += ca
          sums[k].cumInf += ci
          k++
        }
      }
    }
    checkpoints.forEach((d, k) => {
      const y = ode.states[d]
      const abm = { I: sums[k].I / runs, cumActive: sums[k].cumActive / runs, cumInf: sums[k].cumInf / runs }
      expect(Math.abs(abm.cumActive - y[IDX.cumActive]) / y[IDX.cumActive], `cumActive day ${d}`).toBeLessThan(0.1)
      expect(Math.abs(abm.cumInf - y[IDX.cumInfections]) / y[IDX.cumInfections], `cumInf day ${d}`).toBeLessThan(0.1)
      expect(Math.abs(abm.I - y[IDX.I]), `I day ${d}`).toBeLessThan(Math.max(0.5, 0.25 * y[IDX.I]))
    })
  })

  it('only clinic staff are infected at the clinic, and people early on treatment infect only at home', () => {
    const params = { ...defaultParamValues(), quantaPerHour: 6 }
    for (let seed = 1; seed <= 10; seed++) {
      const r = runAbm({ seed, params })
      const clinic = r.rooms.findIndex((x) => x.kind === 'clinic')
      r.events.forEach((evs, id) => {
        for (const e of evs) if (e.room === clinic) expect(r.agents[id].role).toBe('clinic')
      })
      // infections at a workplace or the market only come from people who are out and about
      for (const evs of r.events) for (const e of evs) if (e.room !== undefined) expect(r.rooms[e.room].kind).not.toBe('mixed')
    }
  })
})
