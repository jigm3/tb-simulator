import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from './controls.ts'
import { screenParameters, tornado } from './sensitivity.ts'

const plan = { ...DEFAULT_CONTROLS, diagnosisDelayDays: 30, tptEnabled: true }

describe('sensitivity analysis', () => {
  it('screens out parameters that the plan overrides or that have no effect', () => {
    const keys = screenParameters(plan, 40)
    expect(keys).not.toContain('diagnosisDelayDays') // set by the plan's lever
    expect(keys).not.toContain('outreachShare') // outreach is off in this plan, so it has no effect
    expect(keys).toContain('quantaPerHour')
  }, 30_000)

  it('returns bars ordered by width, with progress, and is reproducible', () => {
    const steps: number[] = []
    const a = tornado(plan, { seeds: 4, top: 3, onProgress: (d) => steps.push(d) })
    const b = tornado(plan, { seeds: 4, top: 3 })
    expect(a.rows).toHaveLength(3)
    expect(steps).toEqual([1, 2, 3, 4, 5, 6, 7])
    const widths = a.rows.map((r) => Math.abs(r.atHigh - r.atLow))
    expect([...widths].sort((x, y) => y - x)).toEqual(widths)
    expect(b.rows).toEqual(a.rows)
    expect(b.central).toBe(a.central)
  }, 60_000)

  it('an unchanged plan averts nothing at any parameter value', () => {
    const t = tornado(DEFAULT_CONTROLS, { seeds: 2, top: 2 })
    expect(t.central).toBe(0)
    for (const r of t.rows) {
      expect(r.atLow).toBe(0)
      expect(r.atHigh).toBe(0)
    }
  }, 30_000)
})
