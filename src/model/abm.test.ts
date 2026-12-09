import { describe, expect, it } from 'vitest'
import { isLegal, runAbm, ST, stateOnDay, type StateCode } from './abm.ts'
import { DEFAULT_CONTROLS } from './controls.ts'
import { buildOdeRates, IDX, initialState, solveOde } from './ode.ts'
import { defaultParamValues } from './params.ts'
import { BUILDINGS, buildNeighborhood, CLOSURE_EXTRA_MINUTES, DORM_BEDS, N_TOTAL, SHELTER } from './setting.ts'

describe('agent-based model', () => {
  it('has about 2,000 residents in apartments and a shelter, some far from the chest center', () => {
    const r = runAbm({ seed: 1, days: 10 })
    expect(N_TOTAL).toBe(2000)
    expect(r.agents).toHaveLength(N_TOTAL)
    const nb = buildNeighborhood()
    // every resident belongs to exactly one household (an apartment or a dormitory room)
    const seen = new Set<number>()
    for (const h of nb.households)
      for (const m of h.members) {
        expect(seen.has(m)).toBe(false)
        seen.add(m)
        expect(r.agents[m].household).toBe(h.id)
        expect(r.agents[m].building).toBe(h.building)
      }
    expect(seen.size).toBe(N_TOTAL)
    // building sizes match the map
    BUILDINGS.forEach((b, bi) => expect(r.agents.filter((a) => a.building === bi)).toHaveLength(b.people))
    // dormitory rooms hold at most DORM_BEDS; apartments 1–6
    for (const h of nb.households) expect(h.size).toBeLessThanOrEqual(h.kind === 'dorm' ? DORM_BEDS : 6)
    // shelter residents are exactly the shelter's building
    for (const a of r.agents) expect(a.sheltered).toBe(a.building === SHELTER)
    // the far buildings (and only they) are 30+ minutes away while the chest center is open
    for (const a of r.agents) expect(a.far).toBe(BUILDINGS[a.building].area === 'far')
    // staff and workplaces exist; staff live near the chest center
    expect(nb.clinicStaff).toHaveLength(6)
    expect(nb.shelterStaff).toHaveLength(8)
    for (const id of [...nb.clinicStaff, ...nb.shelterStaff]) expect(BUILDINGS[r.agents[id].building].area).toBe('near')
    expect(nb.workplaceMembers.every((m) => m.length >= 10)).toBe(true)
    expect(nb.commuters.length).toBeGreaterThan(400)
    // local workers have a workplace, nobody else does
    for (const a of r.agents) expect(a.workplace >= 0).toBe(a.role === 'worker')
  })

  it('the neighborhood is the same in every run; closing the chest center moves everyone far from care', () => {
    const a = runAbm({ seed: 1, days: 1 })
    const b = runAbm({ seed: 99, days: 1 })
    expect(a.agents.map((x) => x.household)).toEqual(b.agents.map((x) => x.household))
    const closed = runAbm({ seed: 1, days: 1, controls: { ...DEFAULT_CONTROLS, chestCenterOpen: false } })
    closed.agents.forEach((x, i) => {
      expect(x.minutes).toBe(a.agents[i].minutes + CLOSURE_EXTRA_MINUTES)
      expect(x.far).toBe(true)
    })
  })

  it('starts from one index case who is not staff', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const r = runAbm({ seed, days: 1 })
      expect(r.counts[ST.I][0]).toBe(1)
      const idx = r.events.findIndex((e) => e[0].to === ST.I)
      expect(['clinic', 'shelterStaff']).not.toContain(r.agents[idx].role)
    }
    expect(runAbm({ seed: 1, days: 1, initialActive: 5 }).counts[ST.I][0]).toBe(5)
  })

  it('the same seed gives an identical run', () => {
    const c = { ...DEFAULT_CONTROLS, contactInvestigation: true, shelterScreening: true, ltbiTesting: true }
    const a = runAbm({ seed: 42, controls: c })
    const b = runAbm({ seed: 42, controls: c })
    expect(JSON.stringify(a.events)).toBe(JSON.stringify(b.events))
    for (let s = 0; s < a.counts.length; s++) expect(Array.from(a.counts[s])).toEqual(Array.from(b.counts[s]))
    expect(a.totals).toEqual(b.totals)
    // and a different seed gives a different run
    const other = runAbm({ seed: 43, controls: c })
    expect(JSON.stringify(other.events)).not.toBe(JSON.stringify(a.events))
  })

  it('daily counts always add up to the whole neighborhood', () => {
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
      contactInvestigation: true,
      ltbiTesting: true,
      shelterScreening: true,
      shelterScreeningIntervalDays: 60,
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

  it('infections happen only in rooms each person actually uses', () => {
    const params = { ...defaultParamValues(), quantaPerHour: 8.2 }
    const nb = buildNeighborhood()
    let checked = 0
    for (let seed = 1; seed <= 12; seed++) {
      const r = runAbm({ seed, params })
      r.events.forEach((evs, id) => {
        const a = r.agents[id]
        for (const e of evs) {
          if (e.room === undefined) continue
          checked++
          const room = r.rooms[e.room]
          expect(room.kind).not.toBe('mixed')
          if (room.kind === 'clinic') expect(a.role).toBe('clinic')
          if (room.kind === 'subway') expect(a.role).toBe('commuter')
          if (room.kind === 'work') expect(a.role).toBe('worker')
          if (room.kind === 'dayroom') expect(a.role === 'shelterStaff' || (a.sheltered && a.role !== 'commuter')).toBe(true)
          if (room.kind === 'dorm' || room.kind === 'home') expect(nb.households[a.household].kind).toBe(room.kind === 'dorm' ? 'dorm' : 'apartment')
        }
      })
    }
    expect(checked).toBeGreaterThan(20)
  })

  it('with the chest center closed, no one is infected there', () => {
    const params = { ...defaultParamValues(), quantaPerHour: 8.2 }
    for (let seed = 1; seed <= 8; seed++) {
      const r = runAbm({ seed, params, controls: { ...DEFAULT_CONTROLS, chestCenterOpen: false } })
      const clinic = r.rooms.findIndex((x) => x.kind === 'clinic')
      for (const evs of r.events) for (const e of evs) expect(e.room).not.toBe(clinic)
    }
  })

  it('programs leave a trace: contacts traced, infections cleared, shelter cases screened', () => {
    const params = { ...defaultParamValues(), quantaPerHour: 8.2 }
    const c = { ...DEFAULT_CONTROLS, contactInvestigation: true, contactEvaluated: 1, ltbiTesting: true, shelterScreening: true, shelterScreeningIntervalDays: 30 }
    const t = { traced: 0, cleared: 0, started: 0, screened: 0 }
    for (let seed = 1; seed <= 15; seed++) {
      const r = runAbm({ seed, params, controls: c })
      t.traced += r.totals.traced
      t.cleared += r.totals.tptCleared
      t.started += r.totals.tptStarted
      t.screened += r.totals.screenDetected
      r.events.forEach((evs, id) => {
        for (const e of evs) if (e.kind === 'screened') expect(r.agents[id].sheltered).toBe(true)
      })
      expect(r.totals.tptCleared).toBeLessThanOrEqual(r.totals.tptStarted)
    }
    expect(t.cleared).toBeGreaterThan(50)
    expect(t.traced).toBeGreaterThan(0)
    // and nothing happens without the programs
    const off = runAbm({ seed: 1, params })
    expect(off.totals.tptStarted + off.totals.traced + off.totals.screenDetected).toBe(0)
  })

  it('counts each infected person once; repeat infections are counted separately', () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const r = runAbm({ seed, params: { ...defaultParamValues(), quantaPerHour: 8.2 } })
      let people = 0
      let events = 0
      let re = 0
      for (const evs of r.events) {
        const inf = evs.filter((e) => e.kind === 'infected' || e.kind === 'reinfected')
        if (inf.length) people++
        events += inf.length
        re += inf.filter((e) => e.kind === 'reinfected').length
      }
      expect(r.totals.peopleInfected).toBe(people)
      expect(r.totals.infectionEvents).toBe(events)
      expect(r.totals.reinfections).toBe(re)
      expect(r.totals.peopleInfected).toBeLessThanOrEqual(r.totals.infectionEvents)
      expect(r.totals.peopleInfected).toBeLessThanOrEqual(r.agents.length)
    }
  })
})
