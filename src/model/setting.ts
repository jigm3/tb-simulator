import type { Controls } from './controls.ts'
import type { ParamValues } from './params.ts'
import { Rng } from './rng.ts'

/**
 * The illustrative neighborhood: about 2,000 residents aged 15 and over in a dense,
 * unnamed New York City neighborhood. Apartment buildings, a few local workplaces, a
 * subway line that commuters ride to jobs elsewhere, a single-adult shelter and one
 * NYC Health chest center. Some buildings sit across an expressway, a long bus ride
 * from the chest center.
 *
 * Everything here describes an invented place and is an ASSUMPTION (see DECISIONS.md):
 * it is not calibrated to any real community. The disease and program parameters
 * that act on it come from params.ts.
 *
 * Children are not modelled: the latency rates in params.ts are for ages 15+.
 */

export type Area = 'near' | 'mid' | 'far' | 'shelter'

export interface Building {
  name: string
  area: Area
  /** Residents aged 15+ */
  people: number
  /** Door-to-door travel time to the neighborhood chest center, one way */
  minutesToChestCenter: number
}

/** Apartment buildings and the shelter. Sizes and travel times are illustrative (ASSUMPTION). */
export const BUILDINGS: Building[] = [
  { name: 'Building 1', area: 'near', people: 205, minutesToChestCenter: 10 },
  { name: 'Building 2', area: 'near', people: 195, minutesToChestCenter: 10 },
  { name: 'Building 3', area: 'near', people: 210, minutesToChestCenter: 12 },
  { name: 'Building 4', area: 'near', people: 190, minutesToChestCenter: 12 },
  { name: 'Building 5', area: 'near', people: 200, minutesToChestCenter: 15 },
  { name: 'Building 6', area: 'near', people: 200, minutesToChestCenter: 15 },
  { name: 'Building 7', area: 'mid', people: 150, minutesToChestCenter: 25 },
  { name: 'Building 8', area: 'mid', people: 150, minutesToChestCenter: 25 },
  { name: 'Building 9', area: 'far', people: 120, minutesToChestCenter: 55 },
  { name: 'Building 10', area: 'far', people: 120, minutesToChestCenter: 55 },
  { name: 'Building 11', area: 'far', people: 120, minutesToChestCenter: 60 },
  { name: 'Shelter', area: 'shelter', people: 140, minutesToChestCenter: 15 },
]

/** The index of the shelter in BUILDINGS. */
export const SHELTER = BUILDINGS.findIndex((b) => b.area === 'shelter')

/**
 * Extra one-way travel time when the neighborhood chest center is closed and residents
 * must go to the next one by subway (ASSUMPTION; the effect of travel time on care is sourced).
 */
export const CLOSURE_EXTRA_MINUTES = 40

/** One-way travel time to the nearest open chest center. */
export function minutesToCare(b: Building, chestCenterOpen: boolean): number {
  return b.minutesToChestCenter + (chestCenterOpen ? 0 : CLOSURE_EXTRA_MINUTES)
}

export const WORKPLACES = ['Warehouse', 'Restaurant', 'Supermarket', 'Office building', 'Garage'] as const
const WORKPLACE_WEIGHTS = [0.3, 0.2, 0.2, 0.2, 0.1]

/** Residents per household (aged 15+), weights. Mean about 2.5. */
const HOUSEHOLD_SIZES: [size: number, weight: number][] = [
  [1, 0.3],
  [2, 0.28],
  [3, 0.17],
  [4, 0.14],
  [5, 0.07],
  [6, 0.04],
]

/** Hours per day in each place (ASSUMPTION). */
export const HOURS = {
  /** Sleeping, 22:00–07:00: apartment, or the shelter dormitory */
  night: 9,
  /** Evening at home on workdays */
  homeEveningWorkday: 4,
  /** Daytime at home for people who are not at work, and for everyone at weekends */
  homeDay: 10,
  /** Local workplace, weekdays */
  work: 8,
  /** One subway ride, each way, for commuters on weekdays */
  subwayRide: 0.5,
  /** Shelter day room: residents not at work (every day) and shelter staff (weekdays) */
  shelterDay: 8,
  /** Chest center staff time with each patient at diagnosis */
  clinicVisit: 1,
} as const

/** Day of week is day % 7, with 0 = Monday. Weekdays are 0–4. */
export const WEEKDAYS = 5
export const isWeekday = (day: number) => day % 7 < WEEKDAYS

export type Role = 'worker' | 'commuter' | 'home' | 'clinic' | 'shelterStaff'

export interface Resident {
  id: number
  role: Role
  household: number
  /** Index into BUILDINGS */
  building: number
  /** Index into WORKPLACES for local workers, −1 otherwise */
  workplace: number
  /** Lives in the shelter (sleeps in a dormitory room) */
  sheltered: boolean
}

export interface HouseholdInfo {
  id: number
  building: number
  members: number[]
  size: number
  /** An apartment, or a shelter dormitory room */
  kind: 'apartment' | 'dorm'
}

export interface Neighborhood {
  residents: Resident[]
  households: HouseholdInfo[]
  workplaceMembers: number[][]
  commuters: number[]
  clinicStaff: number[]
  shelterStaff: number[]
  /** Shelter residents who spend the day in the day room */
  shelterDay: number[]
}

/** Shares of apartment residents by role (the rest are at home in the day). */
const ROLE_SHARES = { worker: 0.3, commuter: 0.35 }
/** Share of shelter residents who commute to work. */
const SHELTER_COMMUTERS = 0.3
const CLINIC_STAFF = 6
const SHELTER_STAFF = 8
/** Beds per shelter dormitory room. */
export const DORM_BEDS = 14
/** Subway cars the neighborhood's commuters spread over at each rush hour. */
export const SUBWAY_CARS = 16

let cached: Neighborhood | null = null

/**
 * Builds the neighborhood. It uses its own fixed seed, so households, roles and the map
 * are the same in every run; only the epidemic differs between runs.
 */
export function buildNeighborhood(): Neighborhood {
  if (cached) return cached
  const rng = new Rng(20240611)
  const residents: Resident[] = []
  const households: HouseholdInfo[] = []
  const totalW = HOUSEHOLD_SIZES.reduce((a, [, w]) => a + w, 0)
  const drawSize = () => {
    let u = rng.next() * totalW
    for (const [s, w] of HOUSEHOLD_SIZES) {
      if (u < w) return s
      u -= w
    }
    return 2
  }
  BUILDINGS.forEach((b, bi) => {
    let left = b.people
    const shelter = b.area === 'shelter'
    while (left > 0) {
      const size = Math.min(left, shelter ? DORM_BEDS : drawSize())
      const members: number[] = []
      for (let k = 0; k < size; k++) {
        const id = residents.length
        residents.push({ id, role: 'home', household: households.length, building: bi, workplace: -1, sheltered: shelter })
        members.push(id)
      }
      households.push({ id: households.length, building: bi, members, size, kind: shelter ? 'dorm' : 'apartment' })
      left -= size
    }
  })
  const workplaceMembers: number[][] = WORKPLACES.map(() => [])
  const commuters: number[] = []
  const clinicStaff: number[] = []
  const shelterStaff: number[] = []
  const shelterDay: number[] = []
  const housed = rng.shuffle(residents.filter((r) => !r.sheltered && BUILDINGS[r.building].area === 'near').map((r) => r.id))
  for (const id of housed.slice(0, CLINIC_STAFF)) {
    residents[id].role = 'clinic'
    clinicStaff.push(id)
  }
  for (const id of housed.slice(CLINIC_STAFF, CLINIC_STAFF + SHELTER_STAFF)) {
    residents[id].role = 'shelterStaff'
    shelterStaff.push(id)
  }
  for (const r of residents) {
    if (r.role !== 'home') continue
    const u = rng.next()
    if (r.sheltered) {
      if (u < SHELTER_COMMUTERS) {
        r.role = 'commuter'
        commuters.push(r.id)
      } else shelterDay.push(r.id)
    } else if (u < ROLE_SHARES.worker) {
      r.role = 'worker'
      let v = rng.next()
      let w = 0
      while (w < WORKPLACE_WEIGHTS.length - 1 && v >= WORKPLACE_WEIGHTS[w]) v -= WORKPLACE_WEIGHTS[w++]
      r.workplace = w
      workplaceMembers[w].push(r.id)
    } else if (u < ROLE_SHARES.worker + ROLE_SHARES.commuter) {
      r.role = 'commuter'
      commuters.push(r.id)
    }
  }
  cached = { residents, households, workplaceMembers, commuters, clinicStaff, shelterStaff, shelterDay }
  return cached
}

export const N_TOTAL = BUILDINGS.reduce((a, b) => a + b.people, 0)

/**
 * Time-averaged 1/ACH for a room whose windows are open a given share of the
 * time. Wells-Riley exposure is proportional to 1/Q, so this is the right average.
 */
export function inverseAch(p: ParamValues, openShare: number): number {
  return openShare / p.achWindowsOpen + (1 - openShare) / p.achWindowsClosed
}

/**
 * Daily infection hazard that one untreated case of average infectiousness
 * gives to one person sharing air in a room: q·p·h / (ACH·V).
 */
export function roomHazard(p: ParamValues, hours: number, volume: number, invAch: number): number {
  return (p.quantaPerHour * p.breathingRate * hours * invAch) / volume
}

/** Hours in the apartment on a given day, outside the night (shelter residents: none). */
export function homeDayHours(r: Pick<Resident, 'role' | 'sheltered'>, weekday: boolean): number {
  if (r.sheltered) return 0
  if (!weekday) return HOURS.homeDay
  return r.role === 'home' ? HOURS.homeDay : HOURS.homeEveningWorkday
}

/**
 * Transmission coefficient β (per day) for the homogeneous ODE: the expected
 * number of effective exposures one infectious resident generates per day,
 * summed over every place they share air, averaged over residents and over the week.
 * In the ODE the force of infection is λ = β · I_eff / N.
 */
export function betaFromSetting(p: ParamValues, _c?: Controls): number {
  const nb = buildNeighborhood()
  const wk = WEEKDAYS / 7
  const dayInv = inverseAch(p, p.dayWindowsOpenShare)
  const nightInv = inverseAch(p, p.nightWindowsOpenShare)
  const shelterInv = 1 / p.achShelter
  const perCar = nb.commuters.length / SUBWAY_CARS
  const dayRoomPair = roomHazard(p, HOURS.shelterDay, p.shelterDayRoomVolume, shelterInv)
  const nDay = nb.shelterDay.length
  const nStaff = nb.shelterStaff.length
  let total = 0
  for (const r of nb.residents) {
    const hh = nb.households[r.household]
    if (r.sheltered) total += (hh.size - 1) * roomHazard(p, HOURS.night, p.dormVolumePerBed * DORM_BEDS, shelterInv)
    else {
      // Daytime at home is shared only while both people are in
      for (const m of hh.members) {
        if (m === r.id) continue
        const o = nb.residents[m]
        const day = wk * Math.min(homeDayHours(r, true), homeDayHours(o, true)) + (1 - wk) * HOURS.homeDay
        total += roomHazard(p, HOURS.night, p.homeVolume, nightInv) + roomHazard(p, day, p.homeVolume, dayInv)
      }
    }
    if (r.role === 'worker') {
      const n = nb.workplaceMembers[r.workplace].length
      total += wk * (n - 1) * roomHazard(p, HOURS.work, p.workplaceVolumePerPerson * n, dayInv)
    }
    if (r.role === 'commuter') total += wk * 2 * (perCar - 1) * roomHazard(p, HOURS.subwayRide, p.subwayCarVolume, 1 / p.achSubway)
    // Shelter day room: residents every day, staff on weekdays
    if (r.sheltered && r.role === 'home') total += (nDay - 1 + wk * nStaff) * dayRoomPair
    if (r.role === 'shelterStaff') total += wk * (nDay + nStaff - 1) * dayRoomPair
  }
  return total / nb.residents.length
}

/** Average number of contacts named per diagnosed case: the household or dorm room, plus workmates. */
export function contactsPerCase(): number {
  const nb = buildNeighborhood()
  let total = 0
  for (const r of nb.residents) {
    total += nb.households[r.household].size - 1
    if (r.role === 'worker') total += nb.workplaceMembers[r.workplace].length - 1
    if (r.role === 'clinic') total += nb.clinicStaff.length - 1
    if (r.role === 'shelterStaff') total += nb.shelterStaff.length - 1
  }
  return total / nb.residents.length
}
