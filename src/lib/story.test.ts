import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { DEFAULT_SEED } from '../sim/simCore.ts'
import { buildStory } from './story.ts'

describe('agent stories', () => {
  const r = runAbm({ seed: DEFAULT_SEED })

  it('tells the index case story from arrival through treatment', () => {
    const idx = r.events.findIndex((e) => e[0].to === ST.I)
    const story = buildStory(r.agents[idx], r.events[idx], r.rooms)
    expect(story.summary).toMatch(/^Arrived with active TB/)
    expect(story.steps.length).toBeGreaterThan(1)
    expect(story.who).toMatch(/Student · Year \d · Dorm [A-D]/)
  })

  it('names the room where an infection happened and reads like the brief example', () => {
    const id = r.events.findIndex((evs) => evs.some((e) => e.kind === 'infected') && evs.some((e) => e.kind === 'active'))
    expect(id).toBeGreaterThanOrEqual(0)
    const story = buildStory(r.agents[id], r.events[id], r.rooms)
    expect(story.summary).toMatch(/Infected in .+ on day \d+ → .*active TB day \d+/)
  })

  it('only tells the story up to the current day', () => {
    const id = r.events.findIndex((evs) => evs.some((e) => e.kind === 'infected' && e.day > 10))
    const firstInfection = r.events[id].find((e) => e.kind === 'infected')!.day
    const early = buildStory(r.agents[id], r.events[id], r.rooms, firstInfection - 1)
    expect(early.summary).not.toMatch(/Infected/)
    const later = buildStory(r.agents[id], r.events[id], r.rooms, firstInfection)
    expect(later.summary).toMatch(/Infected/)
  })
})
