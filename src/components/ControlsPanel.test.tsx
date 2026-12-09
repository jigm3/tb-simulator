import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { ControlsPanel } from './ControlsPanel.tsx'

describe('ControlsPanel', () => {
  it('wires every lever to the plan', () => {
    const onChange = vi.fn()
    render(<ControlsPanel controls={DEFAULT_CONTROLS} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('Diagnosis delay'), { target: { value: '30' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, diagnosisDelayDays: 30 })

    fireEvent.click(screen.getByRole('switch', { name: 'Screening campaigns' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, screeningEnabled: true })

    fireEvent.click(screen.getByRole('switch', { name: 'Preventive treatment for contacts' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, tptEnabled: true })

    fireEvent.change(screen.getByLabelText('Patients who finish treatment'), { target: { value: '0.95' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, adherence: 0.95 })

    fireEvent.change(screen.getByLabelText(/Nights with windows open/), { target: { value: '0.5' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, nightWindowsOpenShare: 0.5 })

    fireEvent.change(screen.getByLabelText(/Students per bedroom/), { target: { value: '4' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, studentsPerBedroom: 4 })
  })

  it('disables screening details until screening is switched on, and badges assumptions', () => {
    render(<ControlsPanel controls={DEFAULT_CONTROLS} onChange={() => {}} />)
    expect(screen.getByLabelText('Every')).toBeDisabled()
    expect(screen.getAllByText('assumption').length).toBeGreaterThanOrEqual(2)
  })

  it('method switch changes the quoted sensitivity', () => {
    const { rerender } = render(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, screeningEnabled: true }} onChange={() => {}} />)
    expect(screen.getByText(/Finds about 71%/)).toBeInTheDocument()
    rerender(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, screeningEnabled: true, screeningMethod: 'cxr' }} onChange={() => {}} />)
    expect(screen.getByText(/Finds about 85%/)).toBeInTheDocument()
  })
})
