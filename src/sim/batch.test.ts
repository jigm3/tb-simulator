import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { quantile, runBatch, summarise } from './batch.ts'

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
  })
})
