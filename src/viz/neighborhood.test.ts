import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { BUILDINGS, buildNeighborhood, WORKPLACES } from '../model/setting.ts'
import {
  BUILDING_RECTS,
  buildPlacement,
  byId,
  clinicAreas,
  dayPlan,
  EXIT,
  EXPRESSWAY,
  H,
  nightness,
  PLACES,
  poseAt,
  shelterAreas,
  StateLookup,
  SUBWAY,
  unitRects,
  W,
} from './neighborhood.ts'

const inside = (p: { x: number; y: number }, r: { x: number; y: number; w: number; h: number }) =>
  p.x >= r.x - 0.01 && p.x <= r.x + r.w + 0.01 && p.y >= r.y - 0.01 && p.y <= r.y + r.h + 0.01
const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }) =>
  a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h

describe('neighborhood map geometry', () => {
  const r = runAbm({ seed: 3, days: 400 })
  const pl = buildPlacement(r)
  const nb = buildNeighborhood()

  it('keeps everyone on the map at every quarter hour (all non-home roles, a sample of the rest); only commuters and patients going elsewhere leave it', () => {
    for (const day of [0, 4, 5, 6]) {
      for (let h = 0; h < 24; h += 0.25) {
        for (const a of r.agents.filter((x) => x.id % 7 === day % 7 || x.role !== 'home')) {
          const p = poseAt(a, pl, day, h, false)
          expect(p.x).toBeGreaterThanOrEqual(0)
          expect(p.x).toBeLessThanOrEqual(W)
          expect(p.y).toBeGreaterThanOrEqual(0)
          expect(p.y).toBeLessThanOrEqual(H)
          if (p.alpha < 1) expect(a.role).toBe('commuter')
        }
      }
    }
  })

  it('places are inside the map and do not overlap each other, the subway line or the expressway', () => {
    for (const p of PLACES) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.x + p.w).toBeLessThanOrEqual(W)
      expect(p.y + p.h).toBeLessThanOrEqual(H)
      for (const q of PLACES) if (q !== p) expect(overlaps(p, q), `${p.id} / ${q.id}`).toBe(false)
      expect(overlaps(p, { x: 0, y: SUBWAY.y0, w: EXPRESSWAY.x0, h: SUBWAY.y1 - SUBWAY.y0 }), p.id).toBe(false)
      expect(overlaps(p, { x: EXPRESSWAY.x0, y: 0, w: EXPRESSWAY.x1 - EXPRESSWAY.x0, h: H }), p.id).toBe(false)
    }
    expect(PLACES.filter((p) => p.kind === 'work')).toHaveLength(WORKPLACES.length)
  })

  it('puts the far buildings across the expressway and everything else on the chest center side', () => {
    BUILDINGS.forEach((b, i) => {
      if (b.area === 'far') expect(BUILDING_RECTS[i].x).toBeGreaterThan(EXPRESSWAY.x1)
      else expect(BUILDING_RECTS[i].x + BUILDING_RECTS[i].w).toBeLessThan(EXPRESSWAY.x0)
    })
    expect(byId('clinic').x).toBeLessThan(EXPRESSWAY.x0)
  })

  it('draws one unit per apartment or dormitory room inside its own building, with no overlaps', () => {
    const units = unitRects()
    expect(units).toHaveLength(nb.households.length)
    nb.households.forEach((h, i) => {
      const area = BUILDING_RECTS[h.building]
      const u = units[i]
      expect(inside(u, area) && inside({ x: u.x + u.w, y: u.y + u.h }, area)).toBe(true)
      expect(u.w).toBeGreaterThan(3)
      expect(u.h).toBeGreaterThan(3)
    })
    for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) expect(overlaps(units[i], units[j])).toBe(false)
    // dormitory rooms sit above the day room
    const { dorms, dayRoom } = shelterAreas()
    expect(dorms.y + dorms.h).toBeLessThanOrEqual(dayRoom.y)
  })

  it('follows the transmission model’s timetable', () => {
    const find = (f: (a: (typeof r.agents)[number]) => boolean) => r.agents.find(f)!
    const worker = find((a) => a.role === 'worker')
    const commuter = find((a) => a.role === 'commuter' && !a.sheltered)
    const dayRoomer = find((a) => a.sheltered && a.role === 'home')
    const nurse = find((a) => a.role === 'clinic')
    const units = unitRects()
    const atHome = (a: (typeof r.agents)[number], day: number, hour: number, iso = false) => inside(poseAt(a, pl, day, hour, iso), units[a.household])
    // Everyone sleeps at home
    for (const a of [worker, commuter, dayRoomer, nurse]) expect(atHome(a, 0, 2)).toBe(true)
    // Weekday: worker at work, commuter off the map, shelter resident in the day room, nurse at the chest center
    expect(inside(poseAt(worker, pl, 0, 11, false), byId(`work${worker.workplace}`))).toBe(true)
    expect(poseAt(commuter, pl, 0, 11, false).alpha).toBe(0)
    expect(poseAt(commuter, pl, 0, 11, false)).toMatchObject({ x: EXIT.x, y: EXIT.y })
    expect(inside(poseAt(dayRoomer, pl, 0, 11, false), shelterAreas().dayRoom)).toBe(true)
    expect(inside(poseAt(nurse, pl, 0, 11, false), clinicAreas().staff)).toBe(true)
    // Sunday: workers and commuters home; the shelter day room is open every day
    for (const a of [worker, commuter]) expect(atHome(a, 6, 11)).toBe(true)
    expect(inside(poseAt(dayRoomer, pl, 6, 11, false), shelterAreas().dayRoom)).toBe(true)
    // People early on treatment stay home on a weekday
    expect(atHome(worker, 0, 11, true)).toBe(true)
    // On the day of diagnosis: a visit to the chest center, or a trip off the map when it is closed
    expect(inside(poseAt(commuter, pl, 0, 10, false, true), clinicAreas().patients)).toBe(true)
    expect(poseAt(commuter, pl, 0, 10.5, false, true, false).alpha).toBe(0)
  })

  it('day plans cover the whole day in order; staff work weekdays only', () => {
    expect(dayPlan({ role: 'clinic', sheltered: false }, 0).some(([, , p]) => p === 'clinic')).toBe(true)
    expect(dayPlan({ role: 'clinic', sheltered: false }, 6).some(([, , p]) => p === 'clinic')).toBe(false)
    expect(dayPlan({ role: 'shelterStaff', sheltered: false }, 5).some(([, , p]) => p === 'staffRoom')).toBe(false)
    for (const day of [0, 4, 5, 6])
      for (const role of ['worker', 'commuter', 'home', 'clinic', 'shelterStaff'] as const)
        for (const sheltered of [false, true])
          for (const opts of [{}, { diagnosedToday: true }, { diagnosedToday: true, chestCenterOpen: false }, { atHome: true }]) {
            const plan = dayPlan({ role, sheltered }, day, opts)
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
    expect(nightness(20)).toBeGreaterThan(0)
  })

  it('state lookup agrees with the daily counts, scrubbing forwards and backwards, and flags diagnosis days', () => {
    const look = new StateLookup(r, 14)
    for (const day of [0, 100, 50, 399, 10]) {
      look.update(day)
      const counts = new Array(7).fill(0)
      for (const s of look.state) counts[s]++
      for (let s = 0; s < 7; s++) expect(counts[s]).toBe(r.counts[s][day])
    }
    const big = runAbm({ seed: 5, days: 600 })
    const runs = [r, big]
    let found = false
    for (const run of runs) {
      const id = run.events.findIndex((evs) => evs.some((e) => e.kind === 'diagnosed'))
      if (id < 0) continue
      found = true
      const lk = new StateLookup(run, 14)
      const d = run.events[id].find((e) => e.kind === 'diagnosed')!.day
      lk.update(d)
      expect(lk.diagnosedToday[id]).toBe(1)
      expect(lk.isolated[id]).toBe(1)
      lk.update(d + 1)
      expect(lk.diagnosedToday[id]).toBe(0)
      expect(lk.isolated[id]).toBe(1)
      break
    }
    expect(found).toBe(true)
    expect(ST.I).toBe(3)
  })
})
