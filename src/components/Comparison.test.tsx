import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { Comparison, describeChanges } from './Comparison.tsx'

describe('Comparison', () => {
  it('lists what changed', () => {
    expect(describeChanges(DEFAULT_CONTROLS)).toEqual([])
    const rows = describeChanges({ ...DEFAULT_CONTROLS, screeningEnabled: true, screeningMethod: 'cxr', studentsPerBedroom: 4 })
    expect(rows.map((r) => r.lever)).toEqual(['Screening campaigns', 'Students per bedroom'])
  })

  it('runs the batch and shows cases averted with a range and a change table', async () => {
    const plan = { ...DEFAULT_CONTROLS, diagnosisDelayDays: 30 }
    render(<Comparison plan={plan} runs={6} />)
    fireEvent.click(screen.getByRole('button', { name: /Run 6 \+ 6 simulations/ }))
    await waitFor(() => expect(screen.getByText('Cases averted over 5 years')).toBeInTheDocument(), { timeout: 20000 })
    expect(screen.getByText(/90% of runs:/)).toBeInTheDocument()
    expect(screen.getByRole('rowheader', { name: 'Diagnosis delay' })).toBeInTheDocument()
  })
})
