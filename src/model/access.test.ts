import { describe, expect, it } from 'vitest'
import { calibrate, delayRatioFromOR, householdAccess, townAccess } from './access.ts'
import { DEFAULT_CONTROLS, treatmentOutcomeShares } from './controls.ts'
import { defaultParamValues } from './params.ts'
import { buildTown } from './setting.ts'

const p = defaultParamValues()
const near = { far: false, costBurden: false }
const far = { far: true, costBurden: false }
const poor = { far: false, costBurden: true }
const ref = { delayDays: 60, stop: 0.04 }
const odds = (x: number) => x / (1 - x)
const households = buildTown().households

describe('access to care', () => {
  it('converts a median-split odds ratio into a ratio of mean delays', () => {
    expect(delayRatioFromOR(1)).toBeCloseTo(1, 10)
    // OR 1.39 → exposed group exceeds the reference median with p = 0.5816 → mean ratio ≈ 1.28
    expect(delayRatioFromOR(1.39)).toBeCloseTo(1.279, 3)
    expect(delayRatioFromOR(1.23)).toBeGreaterThan(1)
    expect(delayRatioFromOR(0.5)).toBeLessThan(1)
    expect(delayRatioFromOR(0)).toBe(1)
  })

  it('the reference household gets the reference values', () => {
    const a = householdAccess(p, DEFAULT_CONTROLS, near, ref)
    expect(a.delayDays).toBe(60)
    expect(a.incomplete).toBeCloseTo(0.04, 10)
    expect(a.complete + a.incomplete + a.death).toBeCloseTo(1, 10)
  })

  it('distance lengthens the delay and applies the hazard ratio to stopping early', () => {
    const a = householdAccess(p, DEFAULT_CONTROLS, far, ref)
    expect(a.delayDays / 60).toBeCloseTo(delayRatioFromOR(p.distanceDelayOR), 10)
    expect(a.incomplete).toBeCloseTo(1 - Math.pow(1 - 0.04, p.distanceStopHR), 10)
  })

  it('catastrophic costs multiply the odds of stopping by the sourced odds ratio', () => {
    const a = householdAccess(p, DEFAULT_CONTROLS, poor, ref)
    expect(odds(a.incomplete) / odds(0.04)).toBeCloseTo(p.costStopOR, 10)
    expect(a.delayDays / 60).toBeCloseTo(delayRatioFromOR(p.costDelayOR), 10)
  })

  it('cash support divides the odds of stopping; outreach shrinks only the distance effect', () => {
    const without = householdAccess(p, DEFAULT_CONTROLS, far, ref)
    const cash = householdAccess(p, { ...DEFAULT_CONTROLS, cashSupport: true }, far, ref)
    expect(odds(without.incomplete) / odds(cash.incomplete)).toBeCloseTo(p.cashSupportOR, 10)
    expect(cash.delayDays).toBe(without.delayDays) // cash is paid during treatment, not before diagnosis
    const out = householdAccess(p, { ...DEFAULT_CONTROLS, outreach: true }, far, ref)
    expect(out.delayDays).toBeLessThan(without.delayDays)
    expect(out.incomplete).toBeLessThan(without.incomplete)
    // outreach does nothing near the clinic
    expect(householdAccess(p, { ...DEFAULT_CONTROLS, outreach: true }, near, ref)).toEqual(householdAccess(p, DEFAULT_CONTROLS, near, ref))
    // full outreach removes the distance effect entirely
    const full = householdAccess({ ...p, outreachShare: 1 }, { ...DEFAULT_CONTROLS, outreach: true }, far, ref)
    const n = householdAccess(p, DEFAULT_CONTROLS, near, ref)
    expect(full.delayDays).toBeCloseTo(n.delayDays, 10)
    expect(full.incomplete).toBeCloseTo(n.incomplete, 10)
  })

  it('shares stay valid even with extreme inputs', () => {
    const a = householdAccess({ ...p, distanceStopHR: 50, costStopOR: 10 }, { ...DEFAULT_CONTROLS, adherence: 0.5 }, { far: true, costBurden: true }, { delayDays: 60, stop: 0.6 })
    expect(a.incomplete).toBeLessThanOrEqual(1 - a.death)
    expect(a.complete).toBeGreaterThanOrEqual(0)
    expect(a.complete + a.incomplete + a.death).toBeCloseTo(1, 10)
  })

  it('calibration makes the town averages equal the levers before any plan', () => {
    for (const c of [DEFAULT_CONTROLS, { ...DEFAULT_CONTROLS, diagnosisDelayDays: 30, adherence: 0.6 }]) {
      const t = townAccess(p, c, households)
      expect(t.meanDelay).toBeCloseTo(c.diagnosisDelayDays, 6)
      expect(t.incomplete).toBeCloseTo(treatmentOutcomeShares(c.adherence).incomplete, 6)
      expect(t.complete + t.incomplete + t.death).toBeCloseTo(1, 10)
    }
  })

  it('the split matches the source: few stop early near the clinic, about one in five far away', () => {
    const t = townAccess(p, DEFAULT_CONTROLS, households)
    const nearA = householdAccess(p, DEFAULT_CONTROLS, near, t.reference)
    const farA = householdAccess(p, DEFAULT_CONTROLS, far, t.reference)
    // Watumo 2022 observed 2.4% (< 10 km) and 20.5% (≥ 10 km)
    expect(nearA.incomplete).toBeGreaterThan(0.01)
    expect(nearA.incomplete).toBeLessThan(0.05)
    expect(farA.incomplete).toBeGreaterThan(0.1)
    expect(farA.incomplete).toBeLessThan(0.3)
    expect(farA.delayDays).toBeGreaterThan(nearA.delayDays)
  })

  it('cash support and outreach improve the town averages; calibration ignores them', () => {
    const base = townAccess(p, DEFAULT_CONTROLS, households)
    const plan = townAccess(p, { ...DEFAULT_CONTROLS, cashSupport: true, outreach: true }, households)
    expect(plan.reference).toEqual(base.reference)
    expect(plan.complete).toBeGreaterThan(base.complete)
    expect(plan.meanDelay).toBeLessThan(base.meanDelay)
    expect(calibrate(p, { ...DEFAULT_CONTROLS, outreach: true }, households)).toEqual(base.reference)
  })
})
