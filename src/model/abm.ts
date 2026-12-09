/**
 * Agent-based model of TB in an illustrative, unnamed New York City neighborhood:
 * about 2,000 residents aged 15+ in apartments and a shelter, following a weekly
 * schedule (home at night, local workplaces, the subway for commuters, the shelter day
 * room, and the chest center at diagnosis). Transmission is computed per shared
 * room-hour with the Wells-Riley equation and the sourced parameters in params.ts. How
 * long a case waits for diagnosis and whether treatment is finished depend on travel
 * time to the chest center (access.ts). Every run starts with one infectious resident
 * (the index case) and is reproducible from its seed.
 *
 * `mixing: 'homogeneous'` replaces the rooms with one well-mixed space whose
 * transmission coefficient equals the ODE's β; it exists to check the ABM
 * against the ODE.
 */
import { type Access, neighborhoodAccess, odds, prob } from './access.ts'
import { type Controls, DEFAULT_CONTROLS, regimenCompletion } from './controls.ts'
import { defaultParamValues, type ParamValues, perDay } from './params.ts'
import { Rng } from './rng.ts'
import {
  betaFromSetting,
  BUILDINGS,
  buildNeighborhood,
  contactsPerCase,
  DORM_BEDS,
  HOURS,
  homeDayHours,
  inverseAch,
  isWeekday,
  minutesToCare,
  N_TOTAL,
  type Resident,
  type Role,
  SUBWAY_CARS,
  WORKPLACES,
} from './setting.ts'

// ------------------------------------------------------------------ states

export const ST = { S: 0, E: 1, L: 2, I: 3, T: 4, R: 5, D: 6 } as const
export type StateCode = (typeof ST)[keyof typeof ST]
export const N_STATES = 7
export const STATE_NAMES = ['susceptible', 'early latent', 'late latent', 'active TB', 'on treatment', 'recovered', 'died'] as const

export type EventKind =
  | 'start'
  | 'infected'
  | 'reinfected'
  | 'stabilized'
  | 'active'
  | 'relapse'
  | 'diagnosed'
  | 'screened'
  | 'traced'
  | 'treatment-complete'
  | 'treatment-stopped'
  | 'self-cured'
  | 'died'
  | 'tpt-cleared'
  | 'tpt-started'

export interface AgentEvent {
  day: number
  kind: EventKind
  from: StateCode
  to: StateCode
  /** Room index (see AbmResult.rooms) where an infection happened */
  room?: number
}

/** Allowed state transitions and the event kinds that may cause them. */
export const LEGAL: Record<string, EventKind[]> = {
  '0>1': ['infected'],
  '1>2': ['stabilized'],
  '1>3': ['active'],
  '1>5': ['tpt-cleared'],
  '2>1': ['reinfected'],
  '2>3': ['active'],
  '2>5': ['tpt-cleared'],
  '3>4': ['diagnosed', 'screened', 'traced'],
  '3>5': ['self-cured'],
  '3>6': ['died'],
  '4>5': ['treatment-complete', 'treatment-stopped'],
  '4>6': ['died'],
  '5>1': ['reinfected'],
  '5>3': ['relapse'],
}

export function isLegal(from: StateCode, to: StateCode, kind: EventKind): boolean {
  if (from === to) return kind === 'start' || kind === 'tpt-started'
  return (LEGAL[`${from}>${to}`] ?? []).includes(kind)
}

// ------------------------------------------------------------------ setting

export type { Role }

export interface AgentInfo extends Resident {
  /** One-way minutes to the nearest open chest center under this plan */
  minutes: number
  /** Travel time at or above the threshold of the sourced access effects */
  far: boolean
}

export type RoomKind = 'home' | 'dorm' | 'work' | 'subway' | 'dayroom' | 'clinic' | 'mixed'
export interface Room {
  kind: RoomKind
  label: string
  volume: number
}

interface Layout {
  agents: AgentInfo[]
  rooms: Room[]
  homeRoom: number[]
  homeMembers: number[][]
  workRoom: number[]
  workMembers: number[][]
  subwayRoom: number[]
  commuters: number[]
  dayRoom: number
  shelterDay: number[]
  shelterStaff: number[]
  clinicRoom: number
  clinicStaff: number[]
  mixedRoom: number
  /** Access (delay, treatment outcomes, referral odds) per building */
  access: Access[]
}

function buildLayout(p: ParamValues, c: Controls): Layout {
  const nb = buildNeighborhood()
  const access = neighborhoodAccess(p, c).places
  const rooms: Room[] = []
  const agents: AgentInfo[] = nb.residents.map((r) => ({
    ...r,
    minutes: minutesToCare(BUILDINGS[r.building], c.chestCenterOpen),
    far: access[r.building].far,
  }))
  const homeRoom: number[] = []
  const unitNumber = BUILDINGS.map(() => 0)
  for (const h of nb.households) {
    homeRoom.push(rooms.length)
    const n = ++unitNumber[h.building]
    if (h.kind === 'dorm') rooms.push({ kind: 'dorm', label: `dormitory room ${n} in the shelter`, volume: p.dormVolumePerBed * DORM_BEDS })
    else rooms.push({ kind: 'home', label: `apartment ${n} in ${BUILDINGS[h.building].name}`, volume: p.homeVolume })
  }
  const workRoom: number[] = []
  WORKPLACES.forEach((name, w) => {
    workRoom.push(rooms.length)
    rooms.push({ kind: 'work', label: `the ${name.toLowerCase()}`, volume: p.workplaceVolumePerPerson * nb.workplaceMembers[w].length })
  })
  const subwayRoom: number[] = []
  for (let k = 0; k < SUBWAY_CARS; k++) {
    subwayRoom.push(rooms.length)
    rooms.push({ kind: 'subway', label: 'a subway car', volume: p.subwayCarVolume })
  }
  const dayRoom = rooms.length
  rooms.push({ kind: 'dayroom', label: 'the shelter day room', volume: p.shelterDayRoomVolume })
  const clinicRoom = rooms.length
  rooms.push({ kind: 'clinic', label: 'the chest center', volume: p.clinicVolume })
  const mixedRoom = rooms.length
  rooms.push({ kind: 'mixed', label: 'neighborhood (well-mixed)', volume: 1 })
  return {
    agents,
    rooms,
    homeRoom,
    homeMembers: nb.households.map((h) => h.members),
    workRoom,
    workMembers: nb.workplaceMembers,
    subwayRoom,
    commuters: nb.commuters,
    dayRoom,
    shelterDay: nb.shelterDay,
    shelterStaff: nb.shelterStaff,
    clinicRoom,
    clinicStaff: nb.clinicStaff,
    mixedRoom,
    access,
  }
}

// ------------------------------------------------------------------ run

export interface AbmOptions {
  seed: number
  days?: number
  params?: ParamValues
  controls?: Controls
  mixing?: 'structured' | 'homogeneous'
  /** Undiagnosed infectious residents at day 0 (default 1: the index case; never staff). */
  initialActive?: number
  /** Turn off between-case variation in infectiousness. */
  homogeneousInfectiousness?: boolean
}

export interface AbmResult {
  days: number
  agents: AgentInfo[]
  rooms: Room[]
  /** events[agentId] in time order; the first is a 'start' event at day 0 */
  events: AgentEvent[][]
  /** counts[state][day], day 0..days */
  counts: Int16Array[]
  /** Daily new events (index = day) */
  newInfections: Int16Array
  newActive: Int16Array
  newDiagnoses: Int16Array
  newDeaths: Int16Array
  /** Totals over the run */
  totals: {
    /** Distinct people infected at least once during the run (the headline count) */
    peopleInfected: number
    /** Every infection event, including repeat infections of the same person */
    infectionEvents: number
    /** Infection events in people who already carried TB infection (latent, or recovered) */
    reinfections: number
    active: number
    diagnoses: number
    deaths: number
    /** Active cases found by shelter screening */
    screenDetected: number
    /** Active cases found by contact investigation or latent TB testing */
    traced: number
    /** Latent infections cleared by preventive treatment */
    tptCleared: number
    /** People who started preventive treatment */
    tptStarted: number
  }
  /** Relative infectiousness of each agent (mean 1) */
  infectiousness: Float32Array
}

export function runAbm(opts: AbmOptions): AbmResult {
  const p = opts.params ?? defaultParamValues()
  const c = opts.controls ?? DEFAULT_CONTROLS
  const days = opts.days ?? 5 * 365
  const homogeneous = opts.mixing === 'homogeneous'
  const rng = new Rng(opts.seed)
  const L = buildLayout(p, c)
  const n = L.agents.length

  // Per-agent state
  const state = new Uint8Array(n)
  const mult = new Float32Array(n)
  const txStart = new Int32Array(n).fill(-1)
  const txEnd = new Int32Array(n).fill(-1)
  const txOutcome = new Uint8Array(n) // 0 complete, 1 death, 2 incomplete
  const relapseDay = new Int32Array(n).fill(-1)
  /** Already offered preventive treatment (offered once) */
  const tptOffered = new Uint8Array(n)
  const events: AgentEvent[][] = Array.from({ length: n }, () => [])

  const counts = Array.from({ length: N_STATES }, () => new Int16Array(days + 1))
  const newInfections = new Int16Array(days + 1)
  const newActive = new Int16Array(days + 1)
  const newDiagnoses = new Int16Array(days + 1)
  const newDeaths = new Int16Array(days + 1)
  const totals = {
    peopleInfected: 0,
    infectionEvents: 0,
    reinfections: 0,
    active: 0,
    diagnoses: 0,
    deaths: 0,
    screenDetected: 0,
    traced: 0,
    tptCleared: 0,
    tptStarted: 0,
  }
  const everInfected = new Uint8Array(n)

  // Rates and probabilities per day
  const shape = p.infectiousnessShape
  const drawMult = () => (opts.homogeneousInfectiousness ? 1 : rng.gamma(shape, 1 / shape))
  const eps = perDay(p.earlyProgressionRate)
  const kappa = perDay(p.stabilizationRate)
  const pE = 1 - Math.exp(-(eps + kappa))
  const pL = 1 - Math.exp(-perDay(p.lateReactivationRate))
  const hCure = perDay(p.selfCureRate)
  const hDie = perDay(p.untreatedMortalityRate)
  // Access to care: per building, or the neighborhood average in the well-mixed check
  const avg = homogeneous ? neighborhoodAccess(p, c) : null
  const accessOf = (i: number): Access =>
    avg
      ? { minutes: 0, far: false, delayDays: 1 / avg.diagRate, complete: avg.complete, death: avg.death, incomplete: avg.incomplete, referralOdds: avg.referralOdds }
      : L.access[L.agents[i].building]
  const hDiag = Float64Array.from(L.agents, (_, i) => 1 / accessOf(i).delayDays)
  const txDays = Math.round(p.treatmentDurationDays)
  const infDaysTx = Math.round(p.infectiousDaysOnTreatment)
  const qp = p.quantaPerHour * p.breathingRate
  const beta = betaFromSetting(p, c)
  const invOpen = 1 / p.achWindowsOpen
  const invClosed = 1 / p.achWindowsClosed
  const invShelter = 1 / p.achShelter
  const invSubway = 1 / p.achSubway
  const contactsN = Math.round(contactsPerCase())
  const tptComplete =
    c.regimen === '3HP' && c.vdot ? p.tptCompletion3HPVideo : regimenCompletion(p as unknown as Record<string, number>, c.regimen)

  const setState = (i: number, to: StateCode, day: number, kind: EventKind, room?: number) => {
    const from = state[i] as StateCode
    if (!isLegal(from, to, kind)) throw new Error(`Illegal transition ${from}→${to} (${kind}) for agent ${i} on day ${day}`)
    if (from === ST.R) relapseDay[i] = -1
    state[i] = to
    const ev: AgentEvent = { day, kind, from, to }
    if (room !== undefined) ev.room = room
    events[i].push(ev)
  }

  // Initial conditions: long-standing latent infection at the calibrated share
  for (let i = 0; i < n; i++) {
    if (rng.chance(p.initialLatentPrevalence)) state[i] = ST.L
    events[i].push({ day: 0, kind: 'start', from: state[i] as StateCode, to: state[i] as StateCode })
  }
  const isStaff = (i: number) => L.agents[i].role === 'clinic' || L.agents[i].role === 'shelterStaff'
  const nIndex = Math.max(0, Math.min(opts.initialActive ?? 1, n - 20))
  for (let k = 0; k < nIndex; k++) {
    let i: number
    do i = rng.int(n)
    while (state[i] === ST.I || isStaff(i))
    state[i] = ST.I
    events[i][0] = { day: 0, kind: 'start', from: ST.I, to: ST.I }
    mult[i] = drawMult()
  }

  const infectious = (i: number, day: number): boolean =>
    state[i] === ST.I || (state[i] === ST.T && day < txStart[i] + infDaysTx)
  /**
   * Early on treatment, still infectious: stays home (not at work, on the subway or in the
   * day room) but shares the apartment's air. Shelter residents are moved to a single room.
   */
  const isolated = (i: number, day: number): boolean =>
    !homogeneous && state[i] === ST.T && day < txStart[i] + infDaysTx

  // Daily scratch
  const homeFlag = new Uint8Array(L.homeMembers.length)
  const workFlag = new Uint8Array(L.workMembers.length)
  const hazard = new Float64Array(n)
  const bestContrib = new Float64Array(n)
  const bestRoom = new Int32Array(n)

  const suscOf = (i: number): number => {
    const s = state[i]
    if (s === ST.S) return 1
    if (s === ST.L) return p.reinfectionRRLatent
    if (s === ST.R) return p.reinfectionRRRecovered
    return 0
  }

  const addHazard = (m: number, h: number, room: number) => {
    hazard[m] += h
    if (h > bestContrib[m]) {
      bestContrib[m] = h
      bestRoom[m] = room
    }
  }

  /**
   * Expose everyone in a room to the quanta emitted by its infectious members, all present
   * for the same time. `hoursOverAch` is Σ hours / ACH over the day's stays in the room.
   */
  const exposeRoom = (members: number[], room: number, hoursOverAch: number, volume: number, day: number) => {
    let quanta = 0
    for (const m of members) if (infectious(m, day) && !isolated(m, day)) quanta += mult[m]
    if (quanta === 0) return
    const k = (quanta * qp * hoursOverAch) / volume
    for (const m of members) {
      if (state[m] === ST.D || isolated(m, day)) continue
      const s = suscOf(m)
      if (s > 0) addHazard(m, k * s, room)
    }
  }

  /**
   * An apartment: everyone shares the night; in the day, two people share the air only
   * while both are in (the shorter of their two stays). Someone isolated at home is in all day.
   */
  const exposeApartment = (k: number, day: number, weekday: boolean, invNight: number, invDay: number) => {
    const members = L.homeMembers[k]
    const dayHours = (i: number) => (isolated(i, day) ? HOURS.homeDay : homeDayHours(L.agents[i], weekday))
    for (const src of members) {
      if (!infectious(src, day)) continue
      const hs = dayHours(src)
      const unit = (mult[src] * qp) / p.homeVolume
      for (const m of members) {
        if (m === src || state[m] === ST.D) continue
        const s = suscOf(m)
        if (s <= 0) continue
        const hrs = HOURS.night * invNight + Math.min(hs, dayHours(m)) * invDay
        addHazard(m, unit * hrs * s, L.homeRoom[k])
      }
    }
  }

  /** Evaluates one person for TB: active TB is treated, latent infection is offered preventive treatment. */
  const evaluate = (m: number, day: number, startShare: number, alreadyTested = false) => {
    const s = state[m]
    if (s === ST.I) {
      startTreatment(m, day, 'traced')
      return
    }
    if ((s !== ST.E && s !== ST.L) || tptOffered[m]) return
    if ((!alreadyTested && !rng.chance(p.igraSensitivity)) || !rng.chance(startShare)) return
    tptOffered[m] = 1
    totals.tptStarted++
    if (rng.chance(tptComplete) && rng.chance(p.tptEfficacy)) {
      setState(m, ST.R, day, 'tpt-cleared')
      totals.tptCleared++
    } else {
      events[m].push({ day, kind: 'tpt-started', from: s as StateCode, to: s as StateCode })
    }
  }

  const traceContacts = (index: number, day: number) => {
    if (!c.contactInvestigation) return
    let contacts: number[]
    if (homogeneous) {
      contacts = []
      for (let k = 0; k < contactsN; k++) contacts.push(rng.int(n))
    } else {
      const a = L.agents[index]
      const set = new Set<number>(L.homeMembers[a.household])
      if (a.workplace >= 0) for (const m of L.workMembers[a.workplace]) set.add(m)
      if (a.role === 'clinic') for (const m of L.clinicStaff) set.add(m)
      if (a.role === 'shelterStaff') for (const m of L.shelterStaff) set.add(m)
      set.delete(index)
      contacts = [...set]
    }
    for (const m of contacts) {
      if (state[m] === ST.T || state[m] === ST.D) continue
      // Contacts far from care complete the evaluation less often
      if (!rng.chance(prob(odds(c.contactEvaluated) * accessOf(m).referralOdds))) continue
      evaluate(m, day, p.contactTreatmentStart)
    }
  }

  /** Latent TB testing: a share of residents is tested each year; positives are referred. */
  const testResidents = (day: number) => {
    for (let i = 0; i < n; i++) {
      const s = state[i]
      if (s === ST.T || s === ST.D || !rng.chance(p.ltbiTestUptake)) continue
      if (s !== ST.I && s !== ST.E && s !== ST.L) continue // a negative test
      if (s !== ST.I && tptOffered[i]) continue
      // Active TB is also picked up by the evaluation (chest X-ray) after a positive test
      if (!rng.chance(p.igraSensitivity)) continue
      if (!rng.chance(prob(odds(p.ltbiReferralCompletion) * accessOf(i).referralOdds))) continue
      if (s === ST.I) startTreatment(i, day, 'traced')
      else evaluate(i, day, p.ltbiTreatmentStart, true)
    }
  }

  const startTreatment = (i: number, day: number, kind: 'diagnosed' | 'screened' | 'traced') => {
    setState(i, ST.T, day, kind)
    txStart[i] = day
    const shares = accessOf(i)
    const u = rng.next()
    if (u < shares.complete) {
      txOutcome[i] = 0
      txEnd[i] = day + txDays
    } else if (u < shares.complete + shares.death) {
      txOutcome[i] = 1
      txEnd[i] = day + 1 + rng.int(txDays)
    } else {
      txOutcome[i] = 2
      txEnd[i] = day + infDaysTx + rng.int(Math.max(1, txDays - infDaysTx))
    }
    newDiagnoses[day]++
    totals.diagnoses++
    if (kind === 'screened') totals.screenDetected++
    if (kind === 'traced') totals.traced++
    traceContacts(i, day)
  }

  const becomeActive = (i: number, day: number, kind: 'active' | 'relapse') => {
    setState(i, ST.I, day, kind)
    mult[i] = drawMult()
    newActive[day]++
    totals.active++
  }

  const record = (day: number) => {
    for (let s = 0; s < N_STATES; s++) counts[s][day] = 0
    for (let i = 0; i < n; i++) counts[state[i]][day]++
  }
  record(0)

  const carOf = new Int16Array(n)
  for (let day = 1; day <= days; day++) {
    hazard.fill(0)
    bestContrib.fill(0)

    // ---------------------------------------------- 1. exposure
    if (homogeneous) {
      let inf = 0
      let alive = 0
      for (let i = 0; i < n; i++) {
        if (state[i] === ST.D) continue
        alive++
        if (infectious(i, day)) inf += mult[i]
      }
      if (inf > 0) {
        const lam = (beta * inf) / alive
        for (let i = 0; i < n; i++) {
          const s = suscOf(i)
          if (s > 0) {
            hazard[i] = lam * s
            bestRoom[i] = L.mixedRoom
          }
        }
      }
    } else {
      const dayInv = () => (rng.chance(p.dayWindowsOpenShare) ? invOpen : invClosed)
      const weekday = isWeekday(day)
      // Only places that hold at least one infectious person matter today
      homeFlag.fill(0)
      workFlag.fill(0)
      let any = false
      let anyCommuter = false
      let anyDayRoom = false
      for (let i = 0; i < n; i++) {
        if (!infectious(i, day)) continue
        any = true
        const a = L.agents[i]
        if (a.sheltered && isolated(i, day)) continue // moved to a single room
        homeFlag[a.household] = 1
        if (isolated(i, day)) continue
        if (a.workplace >= 0) workFlag[a.workplace] = 1
        if (a.role === 'commuter') anyCommuter = true
        if ((a.sheltered && a.role !== 'commuter') || a.role === 'shelterStaff') anyDayRoom = true
      }
      if (any) {
        for (let k = 0; k < L.homeMembers.length; k++) {
          if (!homeFlag[k]) continue
          if (L.rooms[L.homeRoom[k]].kind === 'dorm') {
            exposeRoom(L.homeMembers[k], L.homeRoom[k], HOURS.night * invShelter, L.rooms[L.homeRoom[k]].volume, day)
          } else {
            const night = rng.chance(p.nightWindowsOpenShare) ? invOpen : invClosed
            exposeApartment(k, day, weekday, night, dayInv())
          }
        }
      }
      if (any && weekday) {
        for (let w = 0; w < L.workMembers.length; w++) {
          if (workFlag[w]) exposeRoom(L.workMembers[w], L.workRoom[w], HOURS.work * dayInv(), L.rooms[L.workRoom[w]].volume, day)
        }
      }
      // Subway: commuters spread at random over the cars, morning and evening
      if (anyCommuter && weekday) {
        for (let ride = 0; ride < 2; ride++) {
          const cars: number[][] = Array.from({ length: SUBWAY_CARS }, () => [])
          for (const m of L.commuters) {
            carOf[m] = rng.int(SUBWAY_CARS)
            cars[carOf[m]].push(m)
          }
          cars.forEach((members, k) => exposeRoom(members, L.subwayRoom[k], HOURS.subwayRide * invSubway, p.subwayCarVolume, day))
        }
      }
      // Shelter day room: residents who are not at work every day, staff on weekdays
      if (anyDayRoom) {
        const members = weekday ? L.shelterDay.concat(L.shelterStaff) : L.shelterDay
        exposeRoom(members, L.dayRoom, HOURS.shelterDay * invShelter, p.shelterDayRoomVolume, day)
      }
      // Chest center: staff share the examination room with each patient diagnosed yesterday
      if (c.chestCenterOpen) {
        let clinicQuanta = 0
        for (let i = 0; i < n; i++) if (state[i] === ST.T && txStart[i] === day - 1) clinicQuanta += p.quantaPerHour * mult[i]
        if (clinicQuanta > 0) {
          const k = (clinicQuanta * p.breathingRate * HOURS.clinicVisit) / (p.achMechanical * p.clinicVolume)
          for (const m of L.clinicStaff) {
            const s = suscOf(m)
            if (s > 0) addHazard(m, k * s, L.clinicRoom)
          }
        }
      }
    }

    // ---------------------------------------------- 2. infections (from start-of-day state)
    for (let i = 0; i < n; i++) {
      if (hazard[i] <= 0) continue
      if (rng.chance(1 - Math.exp(-hazard[i]))) {
        const kind = state[i] === ST.S ? 'infected' : 'reinfected'
        setState(i, ST.E, day, kind, bestRoom[i])
        newInfections[day]++
        totals.infectionEvents++
        if (kind === 'reinfected') totals.reinfections++
        if (!everInfected[i]) {
          everInfected[i] = 1
          totals.peopleInfected++
        }
      }
    }

    // ---------------------------------------------- 3. programs
    if (c.ltbiTesting && day % 365 === 30) testResidents(day)
    const screenToday = c.shelterScreening && day % Math.max(1, Math.round(c.shelterScreeningIntervalDays)) === 0

    // ---------------------------------------------- 4. natural history and care
    for (let i = 0; i < n; i++) {
      const s = state[i]
      const last = events[i][events[i].length - 1]
      if (last.day === day && last.kind !== 'start' && last.kind !== 'tpt-started') continue // one transition per day
      if (s === ST.E) {
        if (rng.chance(pE)) {
          if (rng.next() < eps / (eps + kappa)) becomeActive(i, day, 'active')
          else setState(i, ST.L, day, 'stabilized')
        }
      } else if (s === ST.L) {
        if (rng.chance(pL)) becomeActive(i, day, 'active')
      } else if (s === ST.I) {
        const hI = hDiag[i] + hCure + hDie
        if (screenToday && L.agents[i].sheltered && rng.chance(p.screenSensitivityCXR)) {
          startTreatment(i, day, 'screened')
        } else if (rng.chance(1 - Math.exp(-hI))) {
          const u = rng.next() * hI
          if (u < hDiag[i]) startTreatment(i, day, 'diagnosed')
          else if (u < hDiag[i] + hCure) setState(i, ST.R, day, 'self-cured')
          else {
            setState(i, ST.D, day, 'died')
            newDeaths[day]++
            totals.deaths++
          }
        }
      } else if (s === ST.T) {
        if (day >= txEnd[i]) {
          if (txOutcome[i] === 1) {
            setState(i, ST.D, day, 'died')
            newDeaths[day]++
            totals.deaths++
          } else {
            const complete = txOutcome[i] === 0
            setState(i, ST.R, day, complete ? 'treatment-complete' : 'treatment-stopped')
            const pr = complete ? p.relapseAfterCompletion : p.relapseAfterIncomplete
            relapseDay[i] = rng.chance(pr) ? day + 1 + Math.floor(rng.exp(p.relapseMeanDays)) : -1
          }
        }
      } else if (s === ST.R) {
        if (relapseDay[i] >= 0 && day >= relapseDay[i]) {
          relapseDay[i] = -1
          becomeActive(i, day, 'relapse')
        }
      }
    }
    record(day)
  }

  return {
    days,
    agents: L.agents,
    rooms: L.rooms,
    events,
    counts,
    newInfections,
    newActive,
    newDiagnoses,
    newDeaths,
    totals,
    infectiousness: mult,
  }
}

/** State of one agent on a given day, from its event log. */
export function stateOnDay(events: AgentEvent[], day: number): StateCode {
  let s = events[0].to
  for (const e of events) {
    if (e.day > day) break
    s = e.to
  }
  return s
}

export { N_TOTAL, inverseAch }
