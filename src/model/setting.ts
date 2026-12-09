import type { Controls } from './controls.ts'
import type { ParamValues } from './params.ts'
import { Rng } from './rng.ts'

/**
 * The illustrative town: about 600 residents aged 15 and over in households spread over
 * four neighbourhoods, two of them farming hamlets 10 km or more from the only clinic.
 * Everything here describes an invented place (see DECISIONS.md). The disease and
 * access-to-care parameters that act on it come from params.ts.
 *
 * Children are not modelled: the latency rates in params.ts are for ages 15+, and
 * children's TB natural history differs.
 */

export interface Hood {
  name: string
  /** Road distance to the clinic */
  distanceKm: number
  /** Residents aged 15+ */
  people: number
  /** Farming hamlet: adults farm outdoors instead of working in a shared workplace */
  rural: boolean
}

export const HOODS: Hood[] = [
  { name: 'Old Town', distanceKm: 1, people: 170, rural: false },
  { name: 'Riverside', distanceKm: 4, people: 220, rural: false },
  { name: 'Hill Farms', distanceKm: 12, people: 120, rural: true },
  { name: 'Far Valley', distanceKm: 19, people: 90, rural: true },
]

/** Distance at which a household counts as far from the clinic (the cut-off in Watumo 2022). */
export const FAR_KM = 10

export const WORKPLACES = ['Sawmill', 'Garment workshop', 'Brick works', 'Shops and offices', 'Bus depot'] as const
const WORKPLACE_WEIGHTS = [0.26, 0.26, 0.2, 0.18, 0.1]

/** Residents per household (aged 15+), weights. Mean about 3. */
const HOUSEHOLD_SIZES: [size: number, weight: number][] = [
  [1, 0.12],
  [2, 0.3],
  [3, 0.25],
  [4, 0.18],
  [5, 0.1],
  [6, 0.05],
]

export const TOWN_HOURS = {
  /** Sleeping, 22:00–07:00, everyone at home shares the home's air */
  homeNight: 9,
  /** Evening at home on weekdays */
  homeEveningWeekday: 3,
  /** Daytime at home at weekends (outside market time) */
  homeDayWeekend: 6,
  /** Workplace, weekdays */
  work: 8,
  /** Market traders on market days */
  marketTrader: 8,
  /** A shopping trip on a market day */
  marketShopper: 2,
  /** Clinic staff time with each patient at diagnosis */
  clinicVisit: 1,
} as const

/** Day of week is day % 7, with 0 = Monday. Weekdays are 0–4. */
export const WEEKDAYS = 5
/** Market days: Wednesday and Saturday */
export const MARKET_DAYS = [2, 5] as const
export const isWeekday = (day: number) => day % 7 < WEEKDAYS
export const isMarketDay = (day: number) => (MARKET_DAYS as readonly number[]).includes(day % 7)

export type Role = 'worker' | 'trader' | 'farmer' | 'home' | 'clinic'

/**
 * Who goes to market on which market days. Traders work both days; people at home shop
 * on both; workers and farmers on Saturday only.
 */
export function shopsOn(role: Role, day: number): boolean {
  if (!isMarketDay(day)) return false
  if (role === 'trader') return false // traders are there all day, counted separately
  if (role === 'home') return true
  return day % 7 === 5
}

export interface Resident {
  id: number
  role: Role
  household: number
  hood: number
  /** Index into WORKPLACES for workers, −1 otherwise */
  workplace: number
}

export interface HouseholdInfo {
  id: number
  hood: number
  members: number[]
  far: boolean
  /** Fixed uniform draw; the household faces catastrophic costs when costU < catastrophicCostShare */
  costU: number
  size: number
}

export interface Town {
  residents: Resident[]
  households: HouseholdInfo[]
  /** Members of each workplace */
  workplaceMembers: number[][]
  traders: number[]
  clinicStaff: number[]
}

/** Share of town (non-farming) adults with each role; the rest stay at home. */
const TOWN_ROLES = { worker: 0.55, trader: 0.1 }
/** Share of farming-hamlet adults who farm; the rest stay at home. */
const FARMER_SHARE = 0.7
const CLINIC_STAFF = 6

let cached: Town | null = null

/**
 * Builds the town. It uses its own fixed seed, so the households, roles and map are the
 * same in every run; only the epidemic differs between runs.
 */
export function buildTown(): Town {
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
    return 3
  }
  HOODS.forEach((hood, hi) => {
    let left = hood.people
    while (left > 0) {
      const size = Math.min(left, drawSize())
      const members: number[] = []
      for (let k = 0; k < size; k++) {
        const id = residents.length
        residents.push({ id, role: 'home', household: households.length, hood: hi, workplace: -1 })
        members.push(id)
      }
      households.push({ id: households.length, hood: hi, members, far: hood.distanceKm >= FAR_KM, costU: rng.next(), size })
      left -= size
    }
  })
  // Roles
  const workplaceMembers: number[][] = WORKPLACES.map(() => [])
  const traders: number[] = []
  const clinicStaff: number[] = []
  const oldTown = rng.shuffle(residents.filter((r) => r.hood === 0).map((r) => r.id))
  for (const id of oldTown.slice(0, CLINIC_STAFF)) {
    residents[id].role = 'clinic'
    clinicStaff.push(id)
  }
  for (const r of residents) {
    if (r.role === 'clinic') continue
    const u = rng.next()
    if (HOODS[r.hood].rural) {
      r.role = u < FARMER_SHARE ? 'farmer' : 'home'
    } else if (u < TOWN_ROLES.worker) {
      r.role = 'worker'
      let v = rng.next()
      let w = 0
      while (w < WORKPLACE_WEIGHTS.length - 1 && v >= WORKPLACE_WEIGHTS[w]) v -= WORKPLACE_WEIGHTS[w++]
      r.workplace = w
      workplaceMembers[w].push(r.id)
    } else if (u < TOWN_ROLES.worker + TOWN_ROLES.trader) {
      r.role = 'trader'
      traders.push(r.id)
    }
  }
  cached = { residents, households, workplaceMembers, traders, clinicStaff }
  return cached
}

export const N_TOTAL = HOODS.reduce((a, h) => a + h.people, 0)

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

/** Average number of shoppers on a market day (Wednesday or Saturday). */
function shoppersOn(day: number): number {
  return buildTown().residents.filter((r) => shopsOn(r.role, day)).length
}

/**
 * Transmission coefficient β (per day) for the homogeneous ODE: the expected
 * number of effective exposures one infectious resident generates per day,
 * summed over every place they share air, averaged over residents and over the week.
 * In the ODE the force of infection is λ = β · I_eff / N.
 */
export function betaFromSetting(p: ParamValues, c: Controls): number {
  const town = buildTown()
  const h = TOWN_HOURS
  const dayInv = inverseAch(p, p.dayWindowsOpenShare)
  const nightInv = inverseAch(p, c.nightWindowsOpenShare)
  const weekdayShare = WEEKDAYS / 7
  const homeDayHours = weekdayShare * h.homeEveningWeekday + (1 - weekdayShare) * h.homeDayWeekend
  const homePair = roomHazard(p, h.homeNight, p.homeVolume, nightInv) + roomHazard(p, homeDayHours, p.homeVolume, dayInv)
  const nTraders = town.traders.length
  const wed = shoppersOn(2)
  const sat = shoppersOn(5)
  let total = 0
  for (const r of town.residents) {
    const hh = town.households[r.household]
    total += (hh.size - 1) * homePair
    if (r.role === 'worker') {
      const n = town.workplaceMembers[r.workplace].length
      total += weekdayShare * (n - 1) * roomHazard(p, h.work, p.workplaceVolumePerPerson * n, dayInv)
    }
    // Market: hours of overlap with each other person present that day
    const market = (hours: number, others: number) => others * roomHazard(p, hours, p.marketVolume, dayInv)
    for (const [d, shoppers] of [
      [2, wed],
      [5, sat],
    ] as const) {
      if (r.role === 'trader') {
        total += (market(h.marketTrader, nTraders - 1) + market(h.marketShopper, shoppers)) / 7
      } else if (shopsOn(r.role, d)) {
        const overlap = (h.marketShopper * h.marketShopper) / h.marketTrader
        total += (market(h.marketShopper, nTraders) + market(overlap, shoppers - 1)) / 7
      }
    }
  }
  return total / town.residents.length
}

/** Average number of contacts traced per diagnosed case: the household, plus workmates or fellow traders. */
export function contactsPerCase(): number {
  const town = buildTown()
  let total = 0
  for (const r of town.residents) {
    total += town.households[r.household].size - 1
    if (r.role === 'worker') total += town.workplaceMembers[r.workplace].length - 1
    if (r.role === 'trader') total += town.traders.length - 1
    if (r.role === 'clinic') total += town.clinicStaff.length - 1
  }
  return total / town.residents.length
}
