import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { buildTown, HOODS } from '../model/setting.ts'
import {
  buildPlacement,
  dayPlan,
  fieldArea,
  H,
  HOOD_RECTS,
  houseArea,
  houseRects,
  nightness,
  PLACES,
  poseAt,
  ROAD_BREAK,
  StateLookup,
  W,
} from './town.ts'

const inside = (p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) =>
  p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h

describe('town map geometry', () => {
  const r = runAbm({ seed: 3, days: 400 })
  const pl = buildPlacement(r)

  it('keeps everyone on the map at every quarter hour, weekdays, market days and Sundays', () => {
    for (const day of [0, 2, 5, 6]) {
      for (let h = 0; h < 24; h += 0.25) {
        for (const a of r.agents) {
          const p = poseAt(a, pl, day, h, false)
          expect(p.x).toBeGreaterThanOrEqual(0)
          expect(p.x).toBeLessThanOrEqual(W)
          expect(p.y).toBeGreaterThanOrEqual(0)
          expect(p.y).toBeLessThanOrEqual(H)
          expect(p.alpha).toBe(1)
        }
      }
    }
  })

  it('draws one house per household inside its own neighbourhood, with no overlaps', () => {
    const town = buildTown()
    const houses = houseRects()
    expect(houses).toHaveLength(town.households.length)
    town.households.forEach((h, i) => {
      const area = houseArea(h.hood)
      const r = houses[i]
      expect(inside(r, area) && inside({ x: r.x + r.w, y: r.y + r.h }, area)).toBe(true)
      expect(r.w).toBeGreaterThan(10)
      expect(r.h).toBeGreaterThan(10)
    })
    for (let i = 0; i < houses.length; i++)
      for (let j = i + 1; j < houses.length; j++) {
        const a = houses[i]
        const b = houses[j]
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        expect(overlap).toBe(false)
      }
  })

  it('puts the far hamlets past the road break, with fields, and the town before it', () => {
    HOODS.forEach((h, i) => {
      if (h.distanceKm >= 10) expect(HOOD_RECTS[i].x).toBeGreaterThan(ROAD_BREAK.x1)
      else expect(HOOD_RECTS[i].x + HOOD_RECTS[i].w).toBeLessThan(ROAD_BREAK.x0)
      expect(fieldArea(i) !== null).toBe(h.rural)
    })
    for (const p of PLACES.filter((p) => p.kind !== 'hood')) expect(p.x + p.w).toBeLessThan(ROAD_BREAK.x0)
  })

  it('follows the transmission model’s timetable', () => {
    const worker = r.agents.find((a) => a.role === 'worker')!
    const farmer = r.agents.find((a) => a.role === 'farmer')!
    const trader = r.agents.find((a) => a.role === 'trader')!
    const home = r.agents.find((a) => a.role === 'home')!
    const town = buildTown()
    const houses = houseRects()
    const atHome = (a: (typeof r.agents)[number], day: number, hour: number, iso = false) =>
      inside(poseAt(a, pl, day, hour, iso), houses[a.household])
    // Everyone sleeps at home
    for (const a of [worker, farmer, trader, home]) expect(atHome(a, 0, 2)).toBe(true)
    // Weekday: worker at work, farmer in the fields
    const work = PLACES.find((p) => p.id === `work${worker.workplace}`)!
    expect(inside(poseAt(worker, pl, 0, 11, false), work)).toBe(true)
    expect(inside(poseAt(farmer, pl, 0, 11, false), fieldArea(farmer.hood)!)).toBe(true)
    // Wednesday market: trader at a stall and the stay-at-home resident shopping; worker still at work
    const market = PLACES.find((p) => p.id === 'market')!
    expect(inside(poseAt(trader, pl, 2, 11, false), market)).toBe(true)
    expect(inside(poseAt(home, pl, 2, 11, false), market)).toBe(true)
    expect(inside(poseAt(worker, pl, 2, 11, false), work)).toBe(true)
    // Sunday: everyone home; people early on treatment stay home on a weekday
    for (const a of [worker, farmer, trader]) expect(atHome(a, 6, 11)).toBe(true)
    expect(atHome(worker, 0, 11, true)).toBe(true)
    // On the day of diagnosis, a visit to the clinic
    const clinic = PLACES.find((p) => p.id === 'clinic')!
    expect(inside(poseAt(farmer, pl, 0, 10, false, true), clinic)).toBe(true)
    expect(town.households[worker.household].members).toContain(worker.id)
  })

  it('clinic staff work weekdays only, and market trips split the day at home', () => {
    expect(dayPlan({ role: 'clinic' }, 0).some(([, , p]) => p === 'clinic')).toBe(true)
    expect(dayPlan({ role: 'clinic' }, 6).some(([, , p]) => p === 'clinic')).toBe(false)
    expect(dayPlan({ role: 'home' }, 2).map(([, , p]) => p)).toEqual(['home', 'shop', 'home'])
    expect(dayPlan({ role: 'worker' }, 5).map(([, , p]) => p)).toEqual(['home', 'shop', 'home'])
    expect(dayPlan({ role: 'worker' }, 2).map(([, , p]) => p)).toEqual(['home', 'work', 'home'])
    for (const day of [0, 2, 5, 6])
      for (const role of ['worker', 'trader', 'farmer', 'home', 'clinic'] as const) {
        const plan = dayPlan({ role }, day)
        expect(plan[0][0]).toBe(0)
        expect(plan[plan.length - 1][1]).toBe(24)
        for (let i = 1; i < plan.length; i++) expect(plan[i][0]).toBeGreaterThanOrEqual(plan[i - 1][1])
      }
  })

  it('night is dark and noon is light', () => {
    expect(nightness(2)).toBe(1)
    expect(nightness(12)).toBe(0)
    expect(nightness(6)).toBeGreaterThan(0)
    expect(nightness(6)).toBeLessThan(1)
  })

  it('state lookup agrees with the daily counts, scrubbing forwards and backwards, and flags diagnosis days', () => {
    const look = new StateLookup(r, 14)
    for (const day of [0, 100, 50, 399, 10]) {
      look.update(day)
      const counts = new Array(7).fill(0)
      for (const s of look.state) counts[s]++
      for (let s = 0; s < 7; s++) expect(counts[s]).toBe(r.counts[s][day])
    }
    const id = r.events.findIndex((evs) => evs.some((e) => e.kind === 'diagnosed'))
    if (id >= 0) {
      const d = r.events[id].find((e) => e.kind === 'diagnosed')!.day
      look.update(d)
      expect(look.diagnosedToday[id]).toBe(1)
      expect(look.isolated[id]).toBe(1)
      look.update(d + 1)
      expect(look.diagnosedToday[id]).toBe(0)
      expect(look.isolated[id]).toBe(1)
    }
    expect(ST.I).toBe(3)
  })
})
