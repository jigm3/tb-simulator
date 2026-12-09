import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { buildPlacement, H, nightness, poseAt, StateLookup, W } from './campus.ts'

describe('campus geometry', () => {
  const r = runAbm({ seed: 3, days: 400 })
  const pl = buildPlacement(r, 8)

  it('keeps everyone inside the campus at every quarter hour, weekdays and weekends', () => {
    for (const day of [0, 5, 6]) {
      for (let h = 0; h < 24; h += 0.25) {
        for (const a of r.agents) {
          const p = poseAt(a, pl, day, h, false)
          expect(p.x).toBeGreaterThanOrEqual(0)
          expect(p.x).toBeLessThanOrEqual(W)
          expect(p.y).toBeGreaterThanOrEqual(0)
          expect(p.y).toBeLessThanOrEqual(H)
          expect(p.alpha).toBeGreaterThanOrEqual(0)
          expect(p.alpha).toBeLessThanOrEqual(1)
        }
      }
    }
  })

  it('puts students in bedrooms at night and staff off campus', () => {
    const student = r.agents.find((a) => a.role === 'student')!
    const teacher = r.agents.find((a) => a.role === 'teacher')!
    expect(poseAt(student, pl, 1, 2, false).alpha).toBe(1)
    expect(poseAt(teacher, pl, 1, 2, false).alpha).toBe(0)
  })

  it('night is dark and noon is light', () => {
    expect(nightness(2)).toBe(1)
    expect(nightness(12)).toBe(0)
    expect(nightness(6)).toBeGreaterThan(0)
    expect(nightness(6)).toBeLessThan(1)
  })

  it('state lookup agrees with the daily counts, scrubbing forwards and backwards', () => {
    const look = new StateLookup(r, 14)
    for (const day of [0, 100, 50, 399, 10]) {
      look.update(day)
      const counts = new Array(7).fill(0)
      for (const s of look.state) counts[s]++
      for (let s = 0; s < 7; s++) expect(counts[s]).toBe(r.counts[s][day])
    }
    expect(ST.I).toBe(3)
  })
})
