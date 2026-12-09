import { describe, expect, it } from 'vitest'
import { PARAMS, defaultParamValues } from './params.ts'
import { INFECTIOUSNESS, INFECTIOUSNESS_KEYS, isInfectiousnessKey, scenarioParams } from './scenario.ts'

describe('infectiousness scenarios', () => {
  it('the typical setting is the sourced default, so nothing changes unless asked', () => {
    expect(scenarioParams('typical')).toEqual(defaultParamValues())
    expect(INFECTIOUSNESS.typical.q).toBe(PARAMS.quantaPerHour.value)
  })

  it('every option has a source and lies within the documented range', () => {
    const [lo, hi] = PARAMS.quantaPerHour.range
    for (const k of INFECTIOUSNESS_KEYS) {
      const o = INFECTIOUSNESS[k]
      expect(o.q).toBeGreaterThanOrEqual(lo)
      expect(o.q).toBeLessThanOrEqual(hi)
      expect(o.url).toMatch(/^https:\/\/doi\.org\//)
      expect(o.basis.length).toBeGreaterThan(20)
    }
    expect(INFECTIOUSNESS_KEYS.map((k) => INFECTIOUSNESS[k].q)).toEqual([1.25, 3.9, 8.2])
  })

  it('changes only the quanta rate', () => {
    const p = scenarioParams('veryHigh')
    const d = defaultParamValues()
    expect(p.quantaPerHour).toBe(8.2)
    expect({ ...p, quantaPerHour: d.quantaPerHour }).toEqual(d)
    expect(isInfectiousnessKey('high')).toBe(true)
    expect(isInfectiousnessKey('extreme')).toBe(false)
  })
})
