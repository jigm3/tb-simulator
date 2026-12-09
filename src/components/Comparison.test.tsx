import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { Comparison, describeChanges } from './Comparison.tsx'
import { headlineStats, takeaway } from '../lib/framing.ts'
import type { BatchSummary } from '../sim/batch.ts'

const sum = (m: number) => ({ mean: m, p05: m, p50: m, p95: m })
function fake(over: Partial<BatchSummary>): BatchSummary {
  return {
    runs: 100,
    days: 1825,
    seeds: [],
    baseline: { cum: { days: [], p05: [], p50: [], p95: [], mean: [] }, cases: [], deaths: [], infected: [], reinfections: [], fresh: [] },
    plan: { cum: { days: [], p05: [], p50: [], p95: [], mean: [] }, cases: [], deaths: [], infected: [], reinfections: [], fresh: [] },
    averted: sum(4),
    casesBaseline: sum(6.5),
    casesPlan: sum(2.5),
    deathsBaseline: sum(0.46),
    deathsPlan: sum(0.08),
    infectedAverted: sum(80),
    infectedBaseline: sum(99),
    infectedPlan: sum(19),
    reinfectionsBaseline: sum(12),
    reinfectionsPlan: sum(3),
    casesReduction: 1 - 2.5 / 6.5,
    infectedReduction: 1 - 19 / 99,
    spreadBaseline: 0.6,
    spreadPlan: 0.3,
    largeBaseline: 0.24,
    largePlan: 0.01,
    ms: 1,
    ...over,
  }
}

describe('Comparison', () => {
  it('lists what changed', () => {
    expect(describeChanges(DEFAULT_CONTROLS)).toEqual([])
    const rows = describeChanges({ ...DEFAULT_CONTROLS, chestCenterOpen: false, vdot: true, shelterScreening: true, ltbiTesting: true, regimen: '4R' })
    expect(rows.map((r) => r.lever)).toEqual([
      'Neighborhood chest center',
      'Treatment observation',
      'Shelter screening',
      'Testing for TB infection',
      'Preventive regimen',
    ])
    // the regimen only matters when a program uses it
    expect(describeChanges({ ...DEFAULT_CONTROLS, regimen: '9H' })).toEqual([])
  })

  it('leads with relative change, infections prevented and large-outbreak risk', () => {
    const s = fake({})
    expect(takeaway(s)).toBe(
      'Your plan means 62% fewer TB cases and 80 fewer people infected per outbreak, and cuts the chance of a large outbreak from 24% to 1%.',
    )
    const h = headlineStats(s)
    expect(h.map((x) => `${x.value} ${x.label}`)).toEqual([
      '62% fewer TB cases over 5 years',
      '80 fewer people infected per outbreak',
      '24% → 1% Chance of a large outbreak (10+ cases)',
    ])
    expect(h[0].detail).toContain('6.5 → 2.5')
  })

  it('says so when a plan makes little difference or makes things worse', () => {
    expect(takeaway(fake({ casesReduction: 0, averted: sum(0) }))).toBe('Your plan makes little difference to TB in this neighborhood.')
    expect(takeaway(fake({ casesReduction: -0.2, averted: sum(-1.3) }))).toBe('Your plan leads to 20% more TB cases than the baseline.')
  })

  it('runs the batch and shows the headline, absolute counts and a change table', async () => {
    // 30 paired runs: with fewer, this plan's effect is lost in run-to-run noise
    const plan = { ...DEFAULT_CONTROLS, diagnosisDelayDays: 14 }
    render(<Comparison plan={plan} runs={30} infectiousness="veryHigh" />)
    fireEvent.click(screen.getByRole('button', { name: /Run 30 \+ 30 simulations/ }))
    await waitFor(() => expect(screen.getByText('Cases averted per outbreak')).toBeInTheDocument(), { timeout: 50000 })
    expect(screen.getByText(/fewer TB cases over 5 years/)).toBeInTheDocument()
    expect(screen.getByText(/^(fewer|more) people infected per outbreak$/)).toBeInTheDocument()
    expect(screen.getByText('Reinfection events (secondary)')).toBeInTheDocument()
    expect(screen.getByText('Chance of a large outbreak (10+ cases)')).toBeInTheDocument()
    expect(screen.getByText(/90% of runs:/)).toBeInTheDocument()
    expect(screen.getByText(/How infectious TB cases are: very infectious, 8.2 quanta\/h/)).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Diagnosis delay' })).toBeInTheDocument()
  })
})
