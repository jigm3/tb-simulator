import { describe, expect, it } from 'vitest'
import { runAbm, ST } from '../model/abm.ts'
import { DEFAULT_SEED } from '../sim/simCore.ts'
import { buildStory, describeAgent } from './story.ts'

describe('agent stories', () => {
  const r = runAbm({ seed: DEFAULT_SEED })

  it('tells the story of someone ill at the start, through treatment', () => {
    const idx = r.events.findIndex((e) => e[0].to === ST.I)
    const story = buildStory(r.agents[idx], r.events[idx], r.rooms)
    expect(story.summary).toMatch(/^Had undiagnosed TB at the start/)
    expect(story.steps.length).toBeGreaterThan(1)
    expect(story.who).toMatch(/(Old Town|Riverside|Hill Farms|Far Valley), \d+ km from the clinic/)
  })

  it('names the place where an infection happened', () => {
    const id = r.events.findIndex((evs) => evs.some((e) => e.kind === 'infected') && evs.some((e) => e.kind === 'active'))
    expect(id).toBeGreaterThanOrEqual(0)
    const story = buildStory(r.agents[id], r.events[id], r.rooms)
    expect(story.summary).toMatch(/Infected in .+ on day \d+ → .*active TB day \d+/)
    expect(story.steps.find((s) => s.state === ST.E)!.text).toMatch(/^Breathed in TB bacteria in (their home \(.+\)|the .+) and became infected\.$/)
  })

  it('describes job, neighbourhood, household and cost burden', () => {
    const worker = r.agents.find((a) => a.role === 'worker' && a.costBurden)!
    expect(describeAgent(worker)).toMatch(/^Works at the .+ · .+, \d+ km from the clinic · (lives alone|household of \d) · TB would cost/)
    const farmer = r.agents.find((a) => a.role === 'farmer' && !a.costBurden)!
    expect(describeAgent(farmer)).toMatch(/^Farmer · (Hill Farms, 12|Far Valley, 19) km from the clinic · (lives alone|household of \d)$/)
    for (const role of ['trader', 'clinic', 'home'] as const) {
      const a = r.agents.find((x) => x.role === role)!
      expect(describeAgent(a)).toMatch(/^(Market trader|Clinic nurse|Mostly at home) · /)
    }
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
