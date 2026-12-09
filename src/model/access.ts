/**
 * Access to care: how travel time to the chest center changes a resident's diagnosis
 * delay, their chance of finishing treatment and their chance of completing a referral
 * for latent TB evaluation, and what video directly observed therapy (VDOT) changes.
 *
 * Every effect size comes from params.ts (access-to-care group). The conversions from
 * published odds ratios to model quantities are documented here.
 */
import { type Controls, treatmentOutcomeShares } from './controls.ts'
import type { ParamValues } from './params.ts'
import { BUILDINGS, minutesToCare } from './setting.ts'

/**
 * Turns an odds ratio for "a long delay" into a ratio of mean delays, assuming delays
 * are exponential and the cut-off sits near the reference group's median (so the
 * reference odds of a long delay are 1). The exposed group's probability of a long delay
 * is OR/(1+OR) = exp(−median/mean₁), which gives mean₁/mean₀ = ln 2 / −ln(OR/(1+OR)).
 */
export function delayRatioFromOR(or: number): number {
  if (or <= 0) return 1
  const p = or / (1 + or)
  return Math.log(2) / -Math.log(p)
}

export const odds = (p: number) => p / (1 - p)
export const prob = (o: number) => (Number.isFinite(o) ? o / (1 + o) : 1)

export interface Access {
  /** One-way minutes to the nearest open chest center */
  minutes: number
  /** Travel time is at or above the threshold the sourced effects use */
  far: boolean
  /** Mean days from becoming infectious to diagnosis */
  delayDays: number
  /** Outcome shares of treatment */
  complete: number
  death: number
  incomplete: number
  /** Multiplier on the odds of completing a referral for latent TB evaluation */
  referralOdds: number
}

/** Delay and stopping-early share for a resident near care, with in-person observation. */
export interface Reference {
  delayDays: number
  stop: number
}

/**
 * Diagnosis delay and treatment outcome shares for a resident `minutes` from care.
 *
 * - Delay: residents at or beyond the travel-time threshold wait longer by the ratio
 *   implied by the pooled odds ratio for long travel time and patient delay.
 * - Stopping treatment early: being far multiplies the odds of stopping, because
 *   in-person observation means travelling to the chest center or waiting for a visit.
 *   VDOT removes that travel effect (observation happens by video) and divides the odds of
 *   stopping by the odds ratio for completion with remote care.
 * - Latent TB evaluation: being far multiplies the odds of completing a referral.
 * - The death share on treatment is not changed.
 */
export function residentAccess(p: ParamValues, c: Controls, minutes: number, ref: Reference): Access {
  const death = treatmentOutcomeShares(c.adherence).death
  const far = minutes >= p.travelFarMinutes
  let delay = ref.delayDays
  let stop = ref.stop
  if (far) delay *= delayRatioFromOR(p.travelDelayOR)
  if (far && !c.vdot) stop = prob(odds(stop) * p.travelStopOR)
  if (c.vdot) stop = prob(odds(stop) / p.vdotCompletionOR)
  stop = Math.min(stop, 1 - death)
  return {
    minutes,
    far,
    delayDays: delay,
    death,
    incomplete: stop,
    complete: 1 - death - stop,
    referralOdds: far ? p.travelReferralOR : 1,
  }
}

export interface PlaceWeight {
  /** One-way minutes to the chest center when it is open */
  minutesOpen: number
  /** Residents */
  people: number
}

/** Buildings (and the shelter) with their residents, the default population for access. */
export function buildingWeights(): PlaceWeight[] {
  return BUILDINGS.map((b) => ({ minutesOpen: b.minutesToChestCenter, people: b.people }))
}

const minutesFor = (w: PlaceWeight, open: boolean) =>
  minutesToCare({ name: '', area: 'near', people: 0, minutesToChestCenter: w.minutesOpen }, open)

/**
 * Finds the reference values so that, with the chest center open and in-person
 * observation, the neighborhood averages (weighted by residents) equal the levers. The
 * sourced ratios then decide who waits longer and who stops early; closing the chest
 * center or adding VDOT moves the averages away from the levers.
 */
export function calibrate(p: ParamValues, c: Controls, places: PlaceWeight[] = buildingWeights()): Reference {
  const before: Controls = { ...c, chestCenterOpen: true, vdot: false }
  const target = treatmentOutcomeShares(c.adherence).incomplete
  const avgOver = (f: (w: PlaceWeight) => number) => {
    let n = 0
    let t = 0
    for (const w of places) {
      n += w.people
      t += w.people * f(w)
    }
    return n ? t / n : 0
  }
  const unit = { delayDays: 1, stop: 0 }
  const meanRatio = avgOver((w) => residentAccess(p, before, minutesFor(w, true), unit).delayDays)
  const delayDays = c.diagnosisDelayDays / meanRatio
  const avgStop = (stop: number) => avgOver((w) => residentAccess(p, before, minutesFor(w, true), { delayDays, stop }).incomplete)
  let lo = 0
  let hi = target
  for (let k = 0; k < 60; k++) {
    const mid = (lo + hi) / 2
    if (avgStop(mid) < target) lo = mid
    else hi = mid
  }
  return { delayDays, stop: (lo + hi) / 2 }
}

export interface NeighborhoodAccess {
  reference: Reference
  /** One entry per building, in BUILDINGS order */
  places: Access[]
  /** Resident-weighted averages, for the compartmental model */
  diagRate: number
  meanDelay: number
  complete: number
  death: number
  incomplete: number
  referralOdds: number
}

/** Access for every building under a plan, with neighborhood-wide averages. */
export function neighborhoodAccess(p: ParamValues, c: Controls, places: PlaceWeight[] = buildingWeights()): NeighborhoodAccess {
  const reference = calibrate(p, c, places)
  const per = places.map((w) => residentAccess(p, c, minutesFor(w, c.chestCenterOpen), reference))
  let n = 0
  const sum = { rate: 0, delay: 0, complete: 0, death: 0, incomplete: 0, referral: 0 }
  places.forEach((w, i) => {
    const a = per[i]
    n += w.people
    sum.rate += w.people / a.delayDays
    sum.delay += w.people * a.delayDays
    sum.complete += w.people * a.complete
    sum.death += w.people * a.death
    sum.incomplete += w.people * a.incomplete
    sum.referral += w.people * a.referralOdds
  })
  return {
    reference,
    places: per,
    diagRate: sum.rate / n,
    meanDelay: sum.delay / n,
    complete: sum.complete / n,
    death: sum.death / n,
    incomplete: sum.incomplete / n,
    referralOdds: sum.referral / n,
  }
}

export interface GroupAccess {
  /** Residents in the group */
  people: number
  minutes: number
  delayDays: number
  complete: number
  incomplete: number
}

/**
 * Resident-weighted travel time, delay and outcome shares for residents on the chest
 * center's side of the expressway and for those across it, under a plan. Used to show
 * what the access levers change.
 */
export function accessByArea(p: ParamValues, c: Controls): { near: GroupAccess; far: GroupAccess } {
  const t = neighborhoodAccess(p, c)
  const empty = (): GroupAccess => ({ people: 0, minutes: 0, delayDays: 0, complete: 0, incomplete: 0 })
  const near = empty()
  const far = empty()
  BUILDINGS.forEach((b, i) => {
    const g = b.area === 'far' ? far : near
    const a = t.places[i]
    g.people += b.people
    g.minutes += b.people * a.minutes
    g.delayDays += b.people * a.delayDays
    g.complete += b.people * a.complete
    g.incomplete += b.people * a.incomplete
  })
  for (const g of [near, far]) {
    if (!g.people) continue
    g.minutes /= g.people
    g.delayDays /= g.people
    g.complete /= g.people
    g.incomplete /= g.people
  }
  return { near, far }
}
