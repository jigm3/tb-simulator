/**
 * Access to care: how distance to the clinic and the cost of being ill change a
 * household's diagnosis delay and its chance of finishing treatment.
 *
 * Every effect size comes from params.ts (access-to-care group). The conversions
 * from published odds or hazard ratios to model quantities are documented here.
 */
import { type Controls, treatmentOutcomeShares } from './controls.ts'
import type { ParamValues } from './params.ts'

export interface Household {
  /** Lives 10 km or more from the clinic */
  far: boolean
  /** Faces catastrophic costs (≥ 20% of household income) if someone falls ill */
  costBurden: boolean
}

/**
 * Turns an odds ratio for "delay longer than the median" into a ratio of mean delays,
 * assuming delays are exponential. Studies split delay at the median, so the reference
 * group's odds of a long delay are 1; the exposed group's probability of exceeding the
 * reference median is OR/(1+OR) = exp(−median/mean₁), which gives
 * mean₁/mean₀ = ln 2 / −ln(OR/(1+OR)).
 */
export function delayRatioFromOR(or: number): number {
  if (or <= 0) return 1
  const p = or / (1 + or)
  return Math.log(2) / -Math.log(p)
}

/** Outreach removes a share of the extra effect of distance: ratio → 1 + (ratio − 1)(1 − share). */
function shrink(ratio: number, share: number): number {
  return 1 + (ratio - 1) * (1 - share)
}

const odds = (p: number) => p / (1 - p)
const prob = (o: number) => (Number.isFinite(o) ? o / (1 + o) : 1)

export interface Access {
  /** Mean days from becoming infectious to diagnosis */
  delayDays: number
  /** Outcome shares of treatment for someone in this household */
  complete: number
  death: number
  incomplete: number
}

/** Delay and stopping-early share for a household near the clinic without catastrophic costs. */
export interface Reference {
  delayDays: number
  stop: number
}

/**
 * Diagnosis delay and treatment outcome shares for one household, given the reference
 * household's values.
 *
 * - Delay: the reference delay times a ratio for distance (Cai 2015, travel distance)
 *   and one for low income (Cai 2015).
 * - Stopping treatment early: distance acts as a hazard ratio (Watumo 2022):
 *   P = 1 − (1 − P₀)^HR. Catastrophic costs multiply the odds (Wingfield 2014). Cash
 *   support divides the odds of stopping by the pooled odds ratio for success
 *   (Richterman 2018). Outreach shrinks only the distance effects.
 * - The death share on treatment is not changed.
 */
export function householdAccess(p: ParamValues, c: Controls, h: Household, ref: Reference): Access {
  const death = treatmentOutcomeShares(c.adherence).death
  const outreach = c.outreach ? p.outreachShare : 0
  let delay = ref.delayDays
  let stop = ref.stop
  if (h.far) {
    delay *= shrink(delayRatioFromOR(p.distanceDelayOR), outreach)
    stop = 1 - Math.pow(1 - stop, shrink(p.distanceStopHR, outreach))
  }
  if (h.costBurden) {
    delay *= delayRatioFromOR(p.costDelayOR)
    stop = prob(odds(stop) * p.costStopOR)
  }
  if (c.cashSupport) stop = prob(odds(stop) / p.cashSupportOR)
  // Keep the shares valid: stopping early can take at most what is left after deaths
  stop = Math.min(stop, 1 - death)
  return { delayDays: delay, death, incomplete: stop, complete: 1 - death - stop }
}

export interface TownHousehold {
  far: boolean
  /** The household faces catastrophic costs when costU < catastrophicCostShare */
  costU: number
  size: number
}

const burdened = (p: ParamValues, h: TownHousehold) => h.costU < p.catastrophicCostShare

/**
 * Finds the reference household's values so that, before any plan, the town-wide
 * averages (weighted by residents) equal the levers: the diagnosis delay lever is the
 * average delay (Bello 2019 pooled a mean over all patients) and the adherence lever is
 * the average share finishing treatment (WHO's global treatment success). The sourced
 * ratios then decide who waits longer and who stops early.
 */
export function calibrate(p: ParamValues, c: Controls, households: TownHousehold[]): Reference {
  const before: Controls = { ...c, cashSupport: false, outreach: false }
  const target = treatmentOutcomeShares(c.adherence).incomplete
  const avgOver = (f: (h: TownHousehold) => number) => {
    let n = 0
    let t = 0
    for (const h of households) {
      n += h.size
      t += h.size * f(h)
    }
    return n ? t / n : 0
  }
  const unit = { delayDays: 1, stop: 0 }
  const meanRatio = avgOver((h) => householdAccess(p, before, { far: h.far, costBurden: burdened(p, h) }, unit).delayDays)
  const delayDays = c.diagnosisDelayDays / meanRatio
  // Average stopping share rises monotonically with the reference share: bisect
  const avgStop = (stop: number) =>
    avgOver((h) => householdAccess(p, before, { far: h.far, costBurden: burdened(p, h) }, { delayDays, stop }).incomplete)
  let lo = 0
  let hi = target
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2
    if (avgStop(mid) < target) lo = mid
    else hi = mid
  }
  return { delayDays, stop: (lo + hi) / 2 }
}

export interface TownAccess {
  reference: Reference
  /** One entry per household, in order */
  households: Access[]
  /** Resident-weighted averages, for the compartmental model */
  diagRate: number
  meanDelay: number
  complete: number
  death: number
  incomplete: number
}

/** Access for every household in the town, with town-wide averages. */
export function townAccess(p: ParamValues, c: Controls, households: TownHousehold[]): TownAccess {
  const reference = calibrate(p, c, households)
  const per = households.map((h) => householdAccess(p, c, { far: h.far, costBurden: burdened(p, h) }, reference))
  let n = 0
  let rate = 0
  let delay = 0
  let complete = 0
  let death = 0
  let incomplete = 0
  households.forEach((h, i) => {
    const a = per[i]
    n += h.size
    rate += h.size / a.delayDays
    delay += h.size * a.delayDays
    complete += h.size * a.complete
    death += h.size * a.death
    incomplete += h.size * a.incomplete
  })
  return { reference, households: per, diagRate: rate / n, meanDelay: delay / n, complete: complete / n, death: death / n, incomplete: incomplete / n }
}

export interface GroupAccess {
  /** Residents in the group */
  people: number
  delayDays: number
  complete: number
  incomplete: number
}

/**
 * Resident-weighted delay and outcome shares for households near the clinic and for those
 * 10 km or more away, under a plan. Used to show what the access levers change.
 */
export function accessByDistance(p: ParamValues, c: Controls, households: TownHousehold[]): { near: GroupAccess; far: GroupAccess } {
  const t = townAccess(p, c, households)
  const empty = (): GroupAccess => ({ people: 0, delayDays: 0, complete: 0, incomplete: 0 })
  const near = empty()
  const far = empty()
  households.forEach((h, i) => {
    const g = h.far ? far : near
    const a = t.households[i]
    g.people += h.size
    g.delayDays += h.size * a.delayDays
    g.complete += h.size * a.complete
    g.incomplete += h.size * a.incomplete
  })
  for (const g of [near, far]) {
    if (!g.people) continue
    g.delayDays /= g.people
    g.complete /= g.people
    g.incomplete /= g.people
  }
  return { near, far }
}
