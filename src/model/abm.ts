/**
 * Agent-based model of TB in an illustrative small town: about 600 residents aged
 * 15+ in households, following a weekly schedule (home at night and in the
 * evening, workplaces on weekdays, a covered market twice a week, and the clinic
 * at diagnosis). Transmission is computed per shared room-hour with the
 * Wells-Riley equation and the sourced parameters in params.ts. How long a case
 * waits for diagnosis and whether treatment is finished depend on the household's
 * distance to the clinic and its costs (access.ts). Every run is reproducible
 * from its seed.
 *
 * `mixing: 'homogeneous'` replaces the rooms with one well-mixed space whose
 * transmission coefficient equals the ODE's β; it exists to check the ABM
 * against the ODE.
 */
import { type Access, townAccess } from './access.ts'
import { type Controls, DEFAULT_CONTROLS } from './controls.ts'
import { defaultParamValues, type ParamValues, perDay } from './params.ts'
import { Rng } from './rng.ts'
import {
  betaFromSetting,
  buildTown,
  contactsPerCase,
  HOODS,
  inverseAch,
  isMarketDay,
  isWeekday,
  N_TOTAL,
  type Resident,
  type Role,
  shopsOn,
  TOWN_HOURS,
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

export type { Role }

export interface AgentInfo extends Resident {
  /** Household lives 10 km or more from the clinic */
  far: boolean
  /** Household faces catastrophic costs if someone falls ill (drawn per run from catastrophicCostShare) */
  costBurden: boolean
}

export type RoomKind = 'home' | 'work' | 'market' | 'clinic' | 'mixed'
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
  marketRoom: number
  traders: number[]
  clinicRoom: number
  clinicStaff: number[]
  mixedRoom: number
  /** Access (delay and treatment outcomes) per household */
  access: Access[]
}

function buildLayout(p: ParamValues, c: Controls): Layout {
  const town = buildTown()
  const rooms: Room[] = []
  const costBurden = town.households.map((h) => h.costU < p.catastrophicCostShare)
  const agents: AgentInfo[] = town.residents.map((r) => ({
    ...r,
    far: town.households[r.household].far,
    costBurden: costBurden[r.household],
  }))
  const homeRoom: number[] = []
  const homeNumber = HOODS.map(() => 0)
  for (const h of town.households) {
    homeRoom.push(rooms.length)
    rooms.push({ kind: 'home', label: `Home ${++homeNumber[h.hood]} in ${HOODS[h.hood].name}`, volume: p.homeVolume })
  }
  const workRoom: number[] = []
  WORKPLACES.forEach((name, w) => {
    workRoom.push(rooms.length)
    rooms.push({ kind: 'work', label: `the ${name.toLowerCase()}`, volume: p.workplaceVolumePerPerson * town.workplaceMembers[w].length })
  })
  const marketRoom = rooms.length
  rooms.push({ kind: 'market', label: 'the market', volume: p.marketVolume })
  const clinicRoom = rooms.length
  rooms.push({ kind: 'clinic', label: 'the clinic', volume: p.clinicVolume })
  const mixedRoom = rooms.length
  rooms.push({ kind: 'mixed', label: 'town (well-mixed)', volume: 1 })
  return {
    agents,
    rooms,
    homeRoom,
    homeMembers: town.households.map((h) => h.members),
    workRoom,
    workMembers: town.workplaceMembers,
    marketRoom,
    traders: town.traders,
    clinicRoom,
    clinicStaff: town.clinicStaff,
    mixedRoom,
    access: townAccess(p, c, town.households).households,
  }
}

// ------------------------------------------------------------------ run

export interface AbmOptions {
  seed: number
  days?: number
  params?: ParamValues
  controls?: Controls
  mixing?: 'structured' | 'homogeneous'
  /** Undiagnosed active cases at day 0 (default: drawn from initialActivePrevalence, at least 1; never clinic staff). */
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
  const L = buildLayout(p, c)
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
  const hCure = perDay(p.selfCureRate)
  const hDie = perDay(p.untreatedMortalityRate)
  // Access to care: per household, or the town average in the well-mixed check
  const avg = homogeneous ? townAccess(p, c, buildTown().households) : null
  const accessOf = (i: number): Access =>
    avg ? { delayDays: 1 / avg.diagRate, complete: avg.complete, death: avg.death, incomplete: avg.incomplete } : L.access[L.agents[i].household]
  const hDiag = Float64Array.from(L.agents, (_, i) => 1 / accessOf(i).delayDays)
  const txDays = Math.round(p.treatmentDurationDays)
  const infDaysTx = Math.round(p.infectiousDaysOnTreatment)
  const sens = c.screeningMethod === 'cxr' ? p.screenSensitivityCXR : p.screenSensitivitySymptom
  const qp = p.quantaPerHour * p.breathingRate
  const beta = betaFromSetting(p, c)
  const invOpen = 1 / p.achWindowsOpen
  const invClosed = 1 / p.achWindowsClosed
  const contactsN = Math.round(contactsPerCase())
  const shoppers = [0, 1, 2, 3, 4, 5, 6].map((d) => L.agents.filter((a) => shopsOn(a.role, d)).map((a) => a.id))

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
  // Endemic start: each adult (not clinic staff) has undiagnosed infectious TB
  // with the surveyed prevalence; at least one case so every run has a story.
  let nIndex = opts.initialActive ?? 0
  if (opts.initialActive === undefined) {
    for (let i = 0; i < n; i++) if (L.agents[i].role !== 'clinic' && rng.chance(p.initialActivePrevalence)) nIndex++
    nIndex = Math.max(1, nIndex)
  }
  for (let k = 0; k < nIndex; k++) {
    let i: number
    do i = rng.int(n)
    while (state[i] === ST.I || L.agents[i].role === 'clinic')
    state[i] = ST.I
    events[i][0] = { day: 0, kind: 'start', from: ST.I, to: ST.I }
    mult[i] = drawMult()
  }

  const infectious = (i: number, day: number): boolean =>
    state[i] === ST.I || (state[i] === ST.T && day < txStart[i] + infDaysTx)
  /** Early on treatment, still infectious: stays home (not at work or market) but shares the home's air. */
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
   * Expose everyone in a room to the quanta emitted by its infectious members.
   * `hoursOverAch` is Σ hours / ACH over the day's stays in the room.
   */
  const exposeRoom = (members: number[], room: number, hoursOverAch: number, volume: number, day: number, home: boolean) => {
    let quanta = 0
    for (const m of members) if (infectious(m, day) && (home || !isolated(m, day))) quanta += mult[m]
    if (quanta === 0) return
    const k = (quanta * qp * hoursOverAch) / volume
    for (const m of members) {
      if (state[m] === ST.D || (!home && isolated(m, day))) continue
      const s = suscOf(m)
      if (s > 0) addHazard(m, k * s, room)
    }
  }

  /** The market: traders are there all day, shoppers for a short trip, at overlapping times. */
  const exposeMarket = (day: number, inv: number) => {
    const h = TOWN_HOURS
    const todays = shoppers[day % 7]
    let qT = 0
    let qS = 0
    for (const m of L.traders) if (infectious(m, day) && !isolated(m, day)) qT += mult[m]
    for (const m of todays) if (infectious(m, day) && !isolated(m, day)) qS += mult[m]
    if (qT + qS === 0) return
    const unit = (qp * inv) / p.marketVolume
    // A shopper overlaps with another shopper for shopper²/trader hours on average
    const shopOverlap = (h.marketShopper * h.marketShopper) / h.marketTrader
    const kTrader = unit * (qT * h.marketTrader + qS * h.marketShopper)
    const kShopper = unit * (qT * h.marketShopper + qS * shopOverlap)
    for (const m of L.traders) {
      if (state[m] === ST.D || isolated(m, day)) continue
      const s = suscOf(m)
      if (s > 0) addHazard(m, kTrader * s, L.marketRoom)
    }
    for (const m of todays) {
      if (state[m] === ST.D || isolated(m, day)) continue
      const s = suscOf(m)
      if (s > 0) addHazard(m, kShopper * s, L.marketRoom)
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
      const set = new Set<number>(L.homeMembers[a.household])
      if (a.workplace >= 0) for (const m of L.workMembers[a.workplace]) set.add(m)
      if (a.role === 'trader') for (const m of L.traders) set.add(m)
      if (a.role === 'clinic') for (const m of L.clinicStaff) set.add(m)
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

  const h = TOWN_HOURS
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
      let anyOut = false
      for (let i = 0; i < n; i++) {
        if (!infectious(i, day)) continue
        any = true
        const a = L.agents[i]
        homeFlag[a.household] = 1
        if (isolated(i, day)) continue
        anyOut = true
        if (a.workplace >= 0) workFlag[a.workplace] = 1
      }
      if (any) {
        const homeDayHours = weekday ? h.homeEveningWeekday : h.homeDayWeekend
        for (let k = 0; k < L.homeMembers.length; k++) {
          if (!homeFlag[k]) continue
          const night = rng.chance(c.nightWindowsOpenShare) ? invOpen : invClosed
          exposeRoom(L.homeMembers[k], L.homeRoom[k], h.homeNight * night + homeDayHours * dayInv(), p.homeVolume, day, true)
        }
      }
      if (anyOut && weekday) {
        for (let w = 0; w < L.workMembers.length; w++) {
          if (workFlag[w]) exposeRoom(L.workMembers[w], L.workRoom[w], h.work * dayInv(), L.rooms[L.workRoom[w]].volume, day, false)
        }
      }
      if (anyOut && isMarketDay(day)) exposeMarket(day, dayInv())
      // Clinic: staff share the consulting room with each patient diagnosed yesterday
      let clinicQuanta = 0
      for (let i = 0; i < n; i++) if (state[i] === ST.T && txStart[i] === day - 1) clinicQuanta += p.quantaPerHour * mult[i]
      if (clinicQuanta > 0) {
        const k = (clinicQuanta * p.breathingRate * h.clinicVisit) / (p.achMechanical * p.clinicVolume)
        for (const m of L.clinicStaff) {
          const s = suscOf(m)
          if (s > 0) addHazard(m, k * s, L.clinicRoom)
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
        const hI = hDiag[i] + hCure + hDie
        if (screenToday && rng.chance(sens)) {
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
