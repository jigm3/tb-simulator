import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASSUMPTION_KEYS, PARAMS, type Param, type ParamKey, wellsRiley } from './params.ts'
import { buildParametersMarkdown } from './paramsDoc.ts'

describe('parameters', () => {
  const keys = Object.keys(PARAMS) as ParamKey[]

  it('every parameter is sourced or flagged as an assumption', () => {
    for (const k of keys) {
      const p = PARAMS[k] as Param
      if (!p.assumption) {
        expect(p.url, k).toMatch(/^https:\/\//)
        expect(p.source, k).not.toMatch(/ASSUMPTION/)
      }
      expect(p.note.length, k).toBeGreaterThan(10)
    }
  })

  it('every value lies inside its plausible range', () => {
    for (const k of keys) {
      const p = PARAMS[k] as Param
      expect(p.range[0], k).toBeLessThanOrEqual(p.value)
      expect(p.range[1], k).toBeGreaterThanOrEqual(p.value)
    }
  })

  it('lists the assumptions', () => {
    expect(ASSUMPTION_KEYS).toContain('infectiousnessShape')
    expect(ASSUMPTION_KEYS).not.toContain('quantaPerHour')
  })

  it('Wells-Riley behaves sensibly', () => {
    expect(wellsRiley(0, 0.6, 8, 90, 1.6)).toBe(0)
    const closed = wellsRiley(1.25, 0.6, 8, 90, 1.6)
    const open = wellsRiley(1.25, 0.6, 8, 90, 28)
    expect(closed).toBeGreaterThan(open)
    expect(closed).toBeLessThan(1)
  })

  it('docs/PARAMETERS.md is up to date (run npm run docs:params)', () => {
    const onDisk = readFileSync('docs/PARAMETERS.md', 'utf8')
    expect(onDisk).toBe(buildParametersMarkdown())
  })
})
