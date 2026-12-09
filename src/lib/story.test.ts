import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { defaultParamValues } from '../model/params.ts'
import { DEFAULT_SEED } from '../sim/simCore.ts'
import { buildStory, describeAgent } from './story.ts'

describe('agent stories', () => {
  const r = runAbm({ seed: DEFAULT_SEED })
  // a very infectious index case; in run 142 a contact infected on the subway falls ill
  const hot = runAbm({ seed: 142, params: { ...defaultParamValues(), quantaPerHour: 8.2 } })

  it('tells the story of someone ill at the start, through treatment', () => {
    const idx = r.events.findIndex((e) => e[0].to === ST.I)
    const story = buildStory(r.agents[idx], r.events[idx], r.rooms)
    expect(story.summary).toMatch(/^Had undiagnosed TB at the start/)
    expect(story.steps.length).toBeGreaterThan(1)
    expect(story.who).toMatch(/(Building \d+|The shelter), \d+ min from a chest center/)
  })

  it('names the place where an infection happened', () => {
    const id = hot.events.findIndex((evs) => evs.some((e) => e.kind === 'infected') && evs.some((e) => e.kind === 'active'))
    expect(id).toBeGreaterThanOrEqual(0)
    const story = buildStory(hot.agents[id], hot.events[id], hot.rooms)
    expect(story.summary).toMatch(/Infected in .+ on day \d+ → .*active TB day \d+/)
    expect(story.steps.find((s) => s.state === ST.E)!.text).toMatch(/^Breathed in TB bacteria in (their apartment \(Building \d+\)|the .+|a subway car|dormitory room \d+ in the shelter) and became infected\.$/)
  })

  it('describes what someone does, where they live, how far care is, and their household', () => {
    const worker = r.agents.find((a) => a.role === 'worker')!
    expect(describeAgent(worker)).toMatch(/^Works at the .+ · Building \d+, \d+ min from a chest center · (lives alone|household of \d)$/)
    const sheltered = r.agents.find((a) => a.sheltered && a.role === 'home')!
    expect(describeAgent(sheltered)).toMatch(/^Spends the day in the shelter day room · The shelter, 15 min from a chest center · sleeps in a 14-bed shelter dormitory$/)
    for (const [role, text] of [
      ['commuter', 'Takes the subway to work'],
      ['clinic', 'Chest center nurse'],
      ['shelterStaff', 'Shelter staff'],
    ] as const) {
      const a = r.agents.find((x) => x.role === role)!
      expect(describeAgent(a).startsWith(`${text} · `)).toBe(true)
    }
    const closed = runAbm({ seed: 1, days: 1, controls: { ...DEFAULT_CONTROLS, chestCenterOpen: false } })
    expect(describeAgent(closed.agents[worker.id])).toMatch(/, \d+ min from a chest center/)
    expect(closed.agents[worker.id].minutes).toBe(worker.minutes + 40)
  })

  it('only tells the story up to the current day', () => {
    const id = hot.events.findIndex((evs) => evs.some((e) => e.kind === 'infected' && e.day > 10))
    expect(id).toBeGreaterThanOrEqual(0)
    const firstInfection = hot.events[id].find((e) => e.kind === 'infected')!.day
    const early = buildStory(hot.agents[id], hot.events[id], hot.rooms, firstInfection - 1)
    expect(early.summary).not.toMatch(/Infected/)
    const later = buildStory(hot.agents[id], hot.events[id], hot.rooms, firstInfection)
    expect(later.summary).toMatch(/Infected/)
  })
})
