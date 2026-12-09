/**
 * Agent-based model of TB in an illustrative boarding school: 400 students and
 * 40 staff following a daily schedule (dorm bedrooms at night, dorm common
 * rooms in the evening, classrooms by cohort on weekdays, a shared dining hall
 * in sittings, and a clinic isolation room). Transmission is computed per
 * shared room-hour with the Wells-Riley equation and the sourced parameters in
 * params.ts. Every run is reproducible from its seed.
 *
 * `mixing: 'homogeneous'` replaces the rooms with one well-mixed space whose
 * transmission coefficient equals the ODE's β; it exists to check the ABM
 * against the ODE.
 */
import { type Controls, DEFAULT_CONTROLS, treatmentOutcomeShares } from './controls.ts'
import { contactsPerCase } from './ode.ts'
import { defaultParamValues, type ParamValues, perDay } from './params.ts'
import { Rng } from './rng.ts'
import { betaFromSetting, inverseAch, N_STUDENTS, N_TOTAL, SCHOOL } from './setting.ts'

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
  '3>4': ['diagnosed', 'screened'],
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

export type Role = 'student' | 'teacher' | 'dormParent' | 'kitchen' | 'clinic' | 'admin'

export interface AgentInfo {
  id: number
  role: Role
  /** 0–3 for students and dorm parents, −1 otherwise */
  dorm: number
  /** Index into bedrooms (students only), −1 otherwise */
  bedroom: number
  /** 0–3 */
  year: number
  /** Class index 0–15 (students and teachers), −1 otherwise */
  klass: number
  /** Dining sitting 0–3, or −1 for kitchen staff, who serve all sittings */
  sitting: number
}

export type RoomKind = 'bedroom' | 'common' | 'classroom' | 'dining' | 'clinic' | 'mixed'
export interface Room {
  kind: RoomKind
  label: string
  volume: number
}

export const DORM_NAMES = ['A', 'B', 'C', 'D']

export function className(k: number): string {
  return `${Math.floor(k / SCHOOL.classesPerYear) + 1}${'ABCD'[k % SCHOOL.classesPerYear]}`
}

interface Layout {
  agents: AgentInfo[]
  rooms: Room[]
  bedroomRoom: number[]
  bedroomMembers: number[][]
  commonRoom: number[]
  commonMembers: number[][]
  classRoom: number[]
  classMembers: number[][]
  diningRoom: number
  sittingMembers: number[][]
  clinicRoom: number
  clinicStaff: number[]
  mixedRoom: number
}

function buildLayout(p: ParamValues, c: Controls, rng: Rng): Layout {
  const agents: AgentInfo[] = []
  const rooms: Room[] = []
  // Students: shuffle so dorm, year and class are mixed independently
  const order = rng.shuffle(Array.from({ length: N_STUDENTS }, (_, i) => i))
  const perYear = N_STUDENTS / SCHOOL.yearGroups
  for (let i = 0; i < N_STUDENTS; i++) {
    const year = Math.floor(order[i] / perYear)
    const klass = year * SCHOOL.classesPerYear + (order[i] % SCHOOL.classesPerYear)
    agents.push({ id: i, role: 'student', dorm: Math.floor(i / SCHOOL.studentsPerDorm), bedroom: -1, year, klass, sitting: year })
  }
  // Bedrooms: within each dorm, same-year students share rooms
  const bedroomRoom: number[] = []
  const bedroomMembers: number[][] = []
  const b = Math.max(1, Math.round(c.studentsPerBedroom))
  for (let d = 0; d < SCHOOL.dorms; d++) {
    const ids = agents.filter((a) => a.role === 'student' && a.dorm === d).sort((x, y) => x.year - y.year || x.id - y.id)
    let n = 0
    for (let k = 0; k < ids.length; k += b) {
      const members = ids.slice(k, k + b).map((a) => a.id)
      const idx = bedroomMembers.length
      for (const id of members) agents[id].bedroom = idx
      bedroomMembers.push(members)
      bedroomRoom.push(rooms.length)
      rooms.push({ kind: 'bedroom', label: `Dorm ${DORM_NAMES[d]}, bedroom ${++n}`, volume: p.bedroomVolume })
    }
  }
  // Staff
  let id = N_STUDENTS
  const add = (role: Role, n: number, f: (k: number) => Partial<AgentInfo>) => {
    for (let k = 0; k < n; k++) {
      agents.push({ id, role, dorm: -1, bedroom: -1, year: 0, klass: -1, sitting: k % SCHOOL.yearGroups, ...f(k) })
      id++
    }
  }
  add('teacher', SCHOOL.staff.teachers, (k) => ({ klass: k, year: Math.floor(k / SCHOOL.classesPerYear), sitting: Math.floor(k / SCHOOL.classesPerYear) }))
  add('dormParent', SCHOOL.staff.dormParents, (k) => ({ dorm: k }))
  add('kitchen', SCHOOL.staff.kitchen, () => ({ sitting: -1 }))
  add('clinic', SCHOOL.staff.clinic, () => ({}))
  add('admin', SCHOOL.staff.admin, () => ({}))

  const commonRoom: number[] = []
  const commonMembers: number[][] = []
  for (let d = 0; d < SCHOOL.dorms; d++) {
    commonRoom.push(rooms.length)
    rooms.push({ kind: 'common', label: `Dorm ${DORM_NAMES[d]}, common room`, volume: p.commonRoomVolume })
    commonMembers.push(agents.filter((a) => a.dorm === d).map((a) => a.id))
  }
  const classRoom: number[] = []
  const classMembers: number[][] = []
  const nClasses = SCHOOL.yearGroups * SCHOOL.classesPerYear
  for (let k = 0; k < nClasses; k++) {
    classRoom.push(rooms.length)
    rooms.push({ kind: 'classroom', label: `Classroom ${className(k)}`, volume: p.classroomVolume })
    classMembers.push(agents.filter((a) => a.klass === k).map((a) => a.id))
  }
  const diningRoom = rooms.length
  rooms.push({ kind: 'dining', label: 'Dining hall', volume: p.diningVolume })
  const sittingMembers: number[][] = []
  for (let s = 0; s < SCHOOL.yearGroups; s++) {
    sittingMembers.push(agents.filter((a) => a.sitting === s || a.sitting === -1).map((a) => a.id))
  }
  const clinicRoom = rooms.length
  rooms.push({ kind: 'clinic', label: 'Clinic isolation room', volume: p.clinicVolume })
  const clinicStaff = agents.filter((a) => a.role === 'clinic').map((a) => a.id)
  const mixedRoom = rooms.length
  rooms.push({ kind: 'mixed', label: 'School (well-mixed)', volume: 1 })
  return {
    agents,
    rooms,
    bedroomRoom,
    bedroomMembers,
    commonRoom,
    commonMembers,
    classRoom,
    classMembers,
    diningRoom,
    sittingMembers,
    clinicRoom,
    clinicStaff,
    mixedRoom,
  }
}

// ------------------------------------------------------------------ run

export interface AbmOptions {
  seed: number
  days?: number
  params?: ParamValues
  controls?: Controls
  mixing?: 'structured' | 'homogeneous'
  /** Number of undiagnosed active cases at day 0 (default 1, a student). */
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
  totals: { infections: number; active: number; diagnoses: number; deaths: number; screenDetected: number; tptCleared: number }
  /** Relative infectiousness of each agent (mean 1) */
  infectiousness: Float32Array
}

export function runAbm(opts: AbmOptions): AbmResult {
  const p = opts.params ?? defaultParamValues()
  const c = opts.controls ?? DEFAULT_CONTROLS
  const days = opts.days ?? 5 * 365
  const homogeneous = opts.mixing === 'homogeneous'
  const rng = new Rng(opts.seed)
  const L = buildLayout(p, c, rng)
  const n = L.agents.length

  // Per-agent state
  const state = new Uint8Array(n)
  const mult = new Float32Array(n)
  const txStart = new Int32Array(n).fill(-1)
  const txEnd = new Int32Array(n).fill(-1)
  const txOutcome = new Uint8Array(n) // 0 complete, 1 death, 2 incomplete
  const relapseDay = new Int32Array(n).fill(-1)
  const events: AgentEvent[][] = Array.from({ length: n }, () => [])

  const counts = Array.from({ length: N_STATES }, () => new Int16Array(days + 1))
  const newInfections = new Int16Array(days + 1)
  const newActive = new Int16Array(days + 1)
  const newDiagnoses = new Int16Array(days + 1)
  const newDeaths = new Int16Array(days + 1)
  const totals = { infections: 0, active: 0, diagnoses: 0, deaths: 0, screenDetected: 0, tptCleared: 0 }

  // Rates and probabilities per day
  const shape = p.infectiousnessShape
  const drawMult = () => (opts.homogeneousInfectiousness ? 1 : rng.gamma(shape, 1 / shape))
  const eps = perDay(p.earlyProgressionRate)
  const kappa = perDay(p.stabilizationRate)
  const pE = 1 - Math.exp(-(eps + kappa))
  const pL = 1 - Math.exp(-perDay(p.lateReactivationRate))
  const hDiag = 1 / c.diagnosisDelayDays
  const hCure = perDay(p.selfCureRate)
  const hDie = perDay(p.untreatedMortalityRate)
  const hI = hDiag + hCure + hDie
  const pI = 1 - Math.exp(-hI)
  const shares = treatmentOutcomeShares(c.adherence)
  const txDays = Math.round(p.treatmentDurationDays)
  const infDaysTx = Math.round(p.infectiousDaysOnTreatment)
  const sens = c.screeningMethod === 'cxr' ? p.screenSensitivityCXR : p.screenSensitivitySymptom
  const qp = p.quantaPerHour * p.breathingRate
  const beta = betaFromSetting(p, c)
  const dayInvOpen = 1 / p.achWindowsOpen
  const dayInvClosed = 1 / p.achWindowsClosed
  const contactsN = Math.round(contactsPerCase(c))

  const setState = (i: number, to: StateCode, day: number, kind: EventKind, room?: number) => {
    const from = state[i] as StateCode
    if (!isLegal(from, to, kind)) throw new Error(`Illegal transition ${from}→${to} (${kind}) for agent ${i} on day ${day}`)
    if (from === ST.R) relapseDay[i] = -1
    state[i] = to
    const ev: AgentEvent = { day, kind, from, to }
    if (room !== undefined) ev.room = room
    events[i].push(ev)
  }

  // Initial conditions
  for (let i = 0; i < n; i++) {
    if (rng.chance(p.initialLatentPrevalence)) state[i] = ST.L
    events[i].push({ day: 0, kind: 'start', from: state[i] as StateCode, to: state[i] as StateCode })
  }
  const nIndex = opts.initialActive ?? 1
  for (let k = 0; k < nIndex; k++) {
    let i: number
    do i = rng.int(N_STUDENTS)
    while (state[i] === ST.I)
    state[i] = ST.I
    events[i][0] = { day: 0, kind: 'start', from: ST.I, to: ST.I }
    mult[i] = drawMult()
  }

  const infectious = (i: number, day: number): boolean =>
    state[i] === ST.I || (state[i] === ST.T && day < txStart[i] + infDaysTx)
  const isolated = (i: number, day: number): boolean =>
    !homogeneous && state[i] === ST.T && day < txStart[i] + infDaysTx

  // Daily scratch
  const bedFlag = new Uint8Array(L.bedroomMembers.length)
  const commonFlag = new Uint8Array(SCHOOL.dorms)
  const classFlag = new Uint8Array(L.classMembers.length)
  const sittingFlag = new Uint8Array(SCHOOL.yearGroups)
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

  /** Expose everyone in a room to the quanta emitted by its infectious members. */
  const exposeRoom = (members: number[], room: number, hours: number, volume: number, invAch: number, day: number) => {
    let quanta = 0
    for (const m of members) if (infectious(m, day) && !isolated(m, day)) quanta += p.quantaPerHour * mult[m]
    if (quanta === 0) return
    const k = (quanta / p.quantaPerHour) * qp * hours * invAch / volume
    for (const m of members) {
      if (state[m] === ST.D || isolated(m, day)) continue
      const s = suscOf(m)
      if (s === 0) continue
      const h = k * s
      hazard[m] += h
      if (h > bestContrib[m]) {
        bestContrib[m] = h
        bestRoom[m] = room
      }
    }
  }

  const traceContacts = (index: number, day: number) => {
    if (!c.tptEnabled) return
    let contacts: number[]
    if (homogeneous) {
      contacts = []
      for (let k = 0; k < contactsN; k++) contacts.push(rng.int(n))
    } else {
      const a = L.agents[index]
      const set = new Set<number>()
      if (a.bedroom >= 0) for (const m of L.bedroomMembers[a.bedroom]) set.add(m)
      if (a.klass >= 0) for (const m of L.classMembers[a.klass]) set.add(m)
      if (a.role === 'dormParent') for (const m of L.commonMembers[a.dorm]) set.add(m)
      if (a.role === 'kitchen' || a.role === 'clinic' || a.role === 'admin') {
        for (const b of L.agents) if (b.role === a.role) set.add(b.id)
      }
      set.delete(index)
      contacts = [...set]
    }
    for (const m of contacts) {
      const s = state[m]
      if (s === ST.I || s === ST.T || s === ST.D) continue
      if (!rng.chance(c.tptCoverage)) continue
      const completes = rng.chance(c.tptCompletion)
      if ((s === ST.E || s === ST.L) && completes && rng.chance(p.tptEfficacy)) {
        setState(m, ST.R, day, 'tpt-cleared')
        totals.tptCleared++
      } else {
        events[m].push({ day, kind: 'tpt-started', from: s as StateCode, to: s as StateCode })
      }
    }
  }

  const startTreatment = (i: number, day: number, kind: 'diagnosed' | 'screened') => {
    setState(i, ST.T, day, kind)
    txStart[i] = day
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

  const h = SCHOOL.hours
  for (let day = 1; day <= days; day++) {
    const weekday = day % 7 < SCHOOL.weekdaysPerWeek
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
      const dayInv = () => (rng.chance(p.dayWindowsOpenShare) ? dayInvOpen : dayInvClosed)
      // Only rooms that hold at least one infectious (non-isolated) person matter today
      bedFlag.fill(0)
      commonFlag.fill(0)
      classFlag.fill(0)
      sittingFlag.fill(0)
      let any = false
      for (let i = 0; i < n; i++) {
        if (!infectious(i, day) || isolated(i, day)) continue
        any = true
        const a = L.agents[i]
        if (a.bedroom >= 0) bedFlag[a.bedroom] = 1
        if (a.dorm >= 0) commonFlag[a.dorm] = 1
        if (a.klass >= 0) classFlag[a.klass] = 1
        if (a.sitting >= 0) sittingFlag[a.sitting] = 1
        else sittingFlag.fill(1)
      }
      if (any) {
        for (let b = 0; b < L.bedroomMembers.length; b++) {
          if (!bedFlag[b]) continue
          const inv = rng.chance(c.nightWindowsOpenShare) ? dayInvOpen : dayInvClosed
          exposeRoom(L.bedroomMembers[b], L.bedroomRoom[b], h.night, p.bedroomVolume, inv, day)
        }
        const commonHours = weekday ? h.commonWeekday : h.commonWeekend
        for (let d = 0; d < SCHOOL.dorms; d++) {
          if (commonFlag[d]) exposeRoom(L.commonMembers[d], L.commonRoom[d], commonHours, p.commonRoomVolume, dayInv(), day)
        }
        if (weekday) {
          for (let k = 0; k < L.classMembers.length; k++) {
            if (classFlag[k]) exposeRoom(L.classMembers[k], L.classRoom[k], h.classes, p.classroomVolume, dayInv(), day)
          }
        }
        for (let s = 0; s < L.sittingMembers.length; s++) {
          if (sittingFlag[s]) exposeRoom(L.sittingMembers[s], L.diningRoom, h.meals, p.diningVolume, dayInv(), day)
        }
      }
      // Clinic: isolated patients and clinic staff, mechanically ventilated
      let clinicQuanta = 0
      for (let i = 0; i < n; i++) if (isolated(i, day)) clinicQuanta += p.quantaPerHour * mult[i]
      if (clinicQuanta > 0) {
        const k = (clinicQuanta * p.breathingRate * h.clinicVisit) / (p.achMechanical * p.clinicVolume)
        for (const m of L.clinicStaff) {
          const s = suscOf(m)
          if (s === 0) continue
          hazard[m] += k * s
          if (k * s > bestContrib[m]) {
            bestContrib[m] = k * s
            bestRoom[m] = L.clinicRoom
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
        totals.infections++
      }
    }

    // ---------------------------------------------- 3. natural history and care
    const screenToday = c.screeningEnabled && day % Math.max(1, Math.round(c.screeningIntervalDays)) === 0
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
        if (screenToday && rng.chance(sens)) {
          startTreatment(i, day, 'screened')
        } else if (rng.chance(pI)) {
          const u = rng.next() * hI
          if (u < hDiag) startTreatment(i, day, 'diagnosed')
          else if (u < hDiag + hCure) setState(i, ST.R, day, 'self-cured')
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
