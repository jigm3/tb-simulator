import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { ControlsPanel } from './ControlsPanel.tsx'

describe('ControlsPanel', () => {
  it('wires every lever to the plan', () => {
    const onChange = vi.fn()
    render(<ControlsPanel controls={DEFAULT_CONTROLS} onChange={onChange} />)

    fireEvent.click(screen.getByRole('switch', { name: 'Neighborhood chest center open' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, chestCenterOpen: false })

    fireEvent.click(screen.getByRole('switch', { name: 'Video directly observed therapy (VDOT)' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, vdot: true })

    fireEvent.change(screen.getByLabelText('Patients who finish treatment'), { target: { value: '0.9' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, adherence: 0.9 })

    fireEvent.change(screen.getByLabelText('Diagnosis delay'), { target: { value: '30' } })
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, diagnosisDelayDays: 30 })

    fireEvent.click(screen.getByRole('switch', { name: 'Contact investigation' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, contactInvestigation: true })

    fireEvent.click(screen.getByRole('switch', { name: 'Shelter screening' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, shelterScreening: true })

    fireEvent.click(screen.getByRole('switch', { name: /Test residents for TB infection/ }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, ltbiTesting: true })

    fireEvent.click(screen.getByRole('radio', { name: '9H' }))
    expect(onChange).toHaveBeenLastCalledWith({ ...DEFAULT_CONTROLS, regimen: '9H' })
  })

  it('shows what closing the chest center and VDOT do to waits and drop-out', () => {
    const row = (name: RegExp) => screen.getByRole('row', { name }).querySelectorAll('td')
    const read = () => ({
      nearMin: parseInt(row(/Chest center side/)[0].textContent!),
      nearWait: parseInt(row(/Chest center side/)[1].textContent!),
      nearStop: parseFloat(row(/Chest center side/)[2].textContent!),
      farStop: parseFloat(row(/Across the expressway/)[2].textContent!),
    })
    const { rerender } = render(<ControlsPanel controls={DEFAULT_CONTROLS} onChange={() => {}} />)
    const open = read()
    expect(open.farStop).toBeGreaterThan(open.nearStop)
    rerender(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, chestCenterOpen: false }} onChange={() => {}} />)
    const closed = read()
    expect(closed.nearMin).toBe(open.nearMin + 40)
    expect(closed.nearWait).toBeGreaterThan(open.nearWait)
    expect(closed.nearStop).toBeGreaterThan(open.nearStop)
    rerender(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, chestCenterOpen: false, vdot: true }} onChange={() => {}} />)
    expect(read().nearStop).toBeLessThan(closed.nearStop)
  })

  it('disables program details until the program is on, and badges assumptions', () => {
    render(<ControlsPanel controls={DEFAULT_CONTROLS} onChange={() => {}} />)
    expect(screen.getByLabelText('Every')).toBeDisabled()
    expect(screen.getByLabelText('Contacts evaluated')).toBeDisabled()
    expect(screen.getAllByText('assumption').length).toBeGreaterThanOrEqual(1)
  })

  it('quotes the completion of the chosen regimen, with video for 3HP', () => {
    const { rerender } = render(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, regimen: '9H' }} onChange={() => {}} />)
    expect(screen.getByText(/With this plan about 34% finish it/)).toBeInTheDocument()
    rerender(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, regimen: '3HP' }} onChange={() => {}} />)
    expect(screen.getByText(/With this plan about 65% finish it/)).toBeInTheDocument()
    rerender(<ControlsPanel controls={{ ...DEFAULT_CONTROLS, regimen: '3HP', vdot: true }} onChange={() => {}} />)
    expect(screen.getByText(/With this plan about 88% finish it/)).toBeInTheDocument()
  })
})
