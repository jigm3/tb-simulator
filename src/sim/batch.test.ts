import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { scenarioParams } from '../model/scenario.ts'
import { LARGE_OUTBREAK, quantile, reduction, runBatch, summarise } from './batch.ts'

describe('batch comparison', () => {
  it('computes quantiles', () => {
    expect(quantile([0, 10], 0.5)).toBe(5)
    expect(summarise([1, 2, 3, 4, 100]).p50).toBe(3)
  })

  it('is reproducible and pairs seeds, so an unchanged plan averts exactly zero', () => {
    const progress: number[] = []
    const a = runBatch(DEFAULT_CONTROLS, 12, 365, (d) => progress.push(d))
    const b = runBatch(DEFAULT_CONTROLS, 12, 365, () => {})
    expect(a.baseline.cases).toEqual(b.baseline.cases)
    expect(a.averted.mean).toBe(0)
    expect(a.averted.p05).toBe(0)
    expect(a.averted.p95).toBe(0)
    expect(a.infectionsAverted.mean).toBe(0)
    expect(a.casesReduction).toBe(0)
    expect(a.largePlan).toBe(a.largeBaseline)
    expect(progress[progress.length - 1]).toBe(24)
    // bands are ordered
    a.plan.cum.p05.forEach((lo, i) => {
      expect(lo).toBeLessThanOrEqual(a.plan.cum.p50[i])
      expect(a.plan.cum.p50[i]).toBeLessThanOrEqual(a.plan.cum.p95[i])
    })
    expect(a.plan.cum.days[a.plan.cum.days.length - 1]).toBe(365)
  })

  it('a strong plan averts cases on average', () => {
    const plan = { ...DEFAULT_CONTROLS, nightWindowsOpenShare: 1, diagnosisDelayDays: 21, tptEnabled: true, tptCoverage: 1 }
    const s = runBatch(plan, 40, 5 * 365, () => {})
    expect(s.averted.mean).toBeGreaterThan(0)
    expect(s.casesPlan.mean).toBeLessThan(s.casesBaseline.mean)
    expect(s.casesReduction).toBeGreaterThan(0)
    expect(s.infectionsAverted.mean).toBeGreaterThan(0)
    expect(s.infectionsReduction).toBeCloseTo(1 - s.infectionsPlan.mean / s.infectionsBaseline.mean, 10)
    expect(s.largePlan).toBeLessThanOrEqual(s.largeBaseline)
    // large-outbreak share matches its definition
    expect(s.largeBaseline).toBe(s.baseline.cases.filter((c) => c >= LARGE_OUTBREAK).length / s.runs)
  })

  it('computes relative reductions of the mean', () => {
    expect(reduction([10, 10], [2, 4])).toBeCloseTo(0.7, 10)
    expect(reduction([0, 0], [1, 1])).toBe(0)
    expect(reduction([2, 2], [3, 3])).toBeCloseTo(-0.5, 10)
  })

  it('a more infectious scenario applies to baseline and plan alike, and gives bigger outbreaks', () => {
    const typical = runBatch(DEFAULT_CONTROLS, 20, 5 * 365, () => {})
    const very = runBatch(DEFAULT_CONTROLS, 20, 5 * 365, () => {}, scenarioParams('veryHigh'))
    expect(very.averted.mean).toBe(0)
    expect(very.casesBaseline.mean).toBeGreaterThan(typical.casesBaseline.mean)
    expect(very.infectionsBaseline.mean).toBeGreaterThan(typical.infectionsBaseline.mean)
  })
})
