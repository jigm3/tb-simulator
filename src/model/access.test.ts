import { describe, expect, it } from 'vitest'
import { accessByArea, calibrate, delayRatioFromOR, neighborhoodAccess, residentAccess } from './access.ts'
import { DEFAULT_CONTROLS, treatmentOutcomeShares } from './controls.ts'
import { defaultParamValues } from './params.ts'
import { BUILDINGS, CLOSURE_EXTRA_MINUTES, minutesToCare } from './setting.ts'

const p = defaultParamValues()
const ref = { delayDays: 60, stop: 0.08 }
const odds = (x: number) => x / (1 - x)
const NEAR = 10
const FAR = 55

describe('access to care', () => {
  it('converts a median-split odds ratio into a ratio of mean delays', () => {
    expect(delayRatioFromOR(1)).toBeCloseTo(1, 10)
    // OR 1.34 → exposed group exceeds the reference median with p = 0.5726 → mean ratio ≈ 1.243
    expect(delayRatioFromOR(1.34)).toBeCloseTo(1.243, 3)
    expect(delayRatioFromOR(0.5)).toBeLessThan(1)
    expect(delayRatioFromOR(0)).toBe(1)
  })

  it('a resident near care gets the reference values', () => {
    const a = residentAccess(p, DEFAULT_CONTROLS, NEAR, ref)
    expect(a.far).toBe(false)
    expect(a.delayDays).toBe(60)
    expect(a.incomplete).toBeCloseTo(0.08, 10)
    expect(a.referralOdds).toBe(1)
    expect(a.complete + a.incomplete + a.death).toBeCloseTo(1, 10)
  })

  it('30 minutes or more applies the sourced travel effects', () => {
    expect(residentAccess(p, DEFAULT_CONTROLS, p.travelFarMinutes - 1, ref).far).toBe(false)
    const a = residentAccess(p, DEFAULT_CONTROLS, p.travelFarMinutes, ref)
    expect(a.far).toBe(true)
    expect(a.delayDays / 60).toBeCloseTo(delayRatioFromOR(p.travelDelayOR), 10)
    expect(odds(a.incomplete) / odds(0.08)).toBeCloseTo(p.travelStopOR, 10)
    expect(a.referralOdds).toBe(p.travelReferralOR)
  })

  it('VDOT removes the travel effect on stopping treatment but not on the delay', () => {
    const far = residentAccess(p, DEFAULT_CONTROLS, FAR, ref)
    const v = residentAccess(p, { ...DEFAULT_CONTROLS, vdot: true }, FAR, ref)
    const near = residentAccess(p, DEFAULT_CONTROLS, NEAR, ref)
    expect(v.incomplete).toBeCloseTo(near.incomplete, 10) // vdotCompletionOR is 1 by default
    expect(v.delayDays).toBe(far.delayDays)
    // with a direct VDOT effect, the odds of stopping are divided by it
    const v2 = residentAccess({ ...p, vdotCompletionOR: 2 }, { ...DEFAULT_CONTROLS, vdot: true }, NEAR, ref)
    expect(odds(near.incomplete) / odds(v2.incomplete)).toBeCloseTo(2, 10)
  })

  it('shares stay valid even with extreme inputs', () => {
    const a = residentAccess({ ...p, travelStopOR: 1000 }, { ...DEFAULT_CONTROLS, adherence: 0.5 }, FAR, { delayDays: 60, stop: 0.6 })
    expect(a.incomplete).toBeLessThanOrEqual(1 - a.death)
    expect(a.complete).toBeGreaterThanOrEqual(0)
    expect(a.complete + a.incomplete + a.death).toBeCloseTo(1, 10)
  })

  it('calibration makes the neighborhood averages equal the levers with the chest center open', () => {
    for (const c of [DEFAULT_CONTROLS, { ...DEFAULT_CONTROLS, diagnosisDelayDays: 30, adherence: 0.6 }]) {
      const t = neighborhoodAccess(p, c)
      expect(t.meanDelay).toBeCloseTo(c.diagnosisDelayDays, 6)
      expect(t.incomplete).toBeCloseTo(treatmentOutcomeShares(c.adherence).incomplete, 6)
      expect(t.complete).toBeCloseTo(c.adherence, 6)
      expect(t.complete + t.incomplete + t.death).toBeCloseTo(1, 10)
    }
  })

  it('closing the chest center lengthens delays and lowers completion; VDOT recovers completion', () => {
    const open = neighborhoodAccess(p, DEFAULT_CONTROLS)
    const closed = neighborhoodAccess(p, { ...DEFAULT_CONTROLS, chestCenterOpen: false })
    expect(closed.reference).toEqual(open.reference)
    expect(closed.meanDelay).toBeGreaterThan(open.meanDelay * 1.1)
    expect(closed.complete).toBeLessThan(open.complete - 0.03)
    expect(closed.referralOdds).toBeCloseTo(p.travelReferralOR, 10)
    const closedVdot = neighborhoodAccess(p, { ...DEFAULT_CONTROLS, chestCenterOpen: false, vdot: true })
    expect(closedVdot.complete).toBeGreaterThan(open.complete)
    expect(calibrate(p, { ...DEFAULT_CONTROLS, vdot: true, chestCenterOpen: false })).toEqual(open.reference)
  })

  it('splits residents by side of the expressway', () => {
    const a = accessByArea(p, DEFAULT_CONTROLS)
    const farPeople = BUILDINGS.filter((b) => b.area === 'far').reduce((s, b) => s + b.people, 0)
    expect(a.far.people).toBe(farPeople)
    expect(a.near.people + a.far.people).toBe(2000)
    expect(a.far.minutes).toBeGreaterThan(50)
    expect(a.near.minutes).toBeLessThan(20)
    expect(a.far.delayDays).toBeGreaterThan(a.near.delayDays)
    expect(a.far.incomplete).toBeGreaterThan(a.near.incomplete)
    const c = accessByArea(p, { ...DEFAULT_CONTROLS, chestCenterOpen: false })
    expect(c.near.minutes).toBeCloseTo(a.near.minutes + CLOSURE_EXTRA_MINUTES, 6)
    expect(minutesToCare(BUILDINGS[0], false)).toBe(BUILDINGS[0].minutesToChestCenter + CLOSURE_EXTRA_MINUTES)
  })
})
