import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App.tsx'

describe('App', () => {
  it('renders the title and the plan controls', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Breathing Room' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your plan' })).toBeInTheDocument()
  })
})

describe('App and the address bar', () => {
  it('opens a shared plan from the URL and keeps the URL in step', async () => {
    window.history.replaceState(null, '', '/?closed=1&vdot=1')
    render(<App />)
    expect(screen.getByRole('switch', { name: /Neighborhood chest center open/ })).not.toBeChecked()
    expect(window.location.search).toBe('?closed=1&vdot=1')
    expect(screen.getByRole('switch', { name: /Video directly observed therapy/ })).toBeChecked()
    fireEvent.click(screen.getByRole('button', { name: 'Reset to baseline' }))
    expect(window.location.search).toBe('')
    expect(screen.getByRole('switch', { name: /Neighborhood chest center open/ })).toBeChecked()
    window.history.replaceState(null, '', '/')
  })

  it('opens a shared infectiousness setting, which Reset to baseline leaves alone', () => {
    window.history.replaceState(null, '', '/?inf=high&delay=30')
    render(<App />)
    expect(screen.getByRole('radio', { name: 'Smear\u2011positive' })).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByRole('button', { name: 'Reset to baseline' }))
    expect(window.location.search).toBe('?inf=high')
    fireEvent.click(screen.getByRole('radio', { name: 'Typical' }))
    expect(window.location.search).toBe('')
    window.history.replaceState(null, '', '/')
  })
})

describe('Guided tour', () => {
  it('walks through five presets, setting the plan and infectiousness at each stop', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Take the guided tour' }))
    expect(screen.getByRole('heading', { name: 'One case, no extra programs' })).toBeInTheDocument()
    expect(screen.getByText(/1 of 5/)).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'The chest center closes' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: /Neighborhood chest center open/ })).not.toBeChecked()
    expect(window.location.search).toBe('?closed=1')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Video DOT and contact investigation' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: /Neighborhood chest center open/ })).toBeChecked()
    expect(screen.getByRole('switch', { name: /Video directly observed therapy/ })).toBeChecked()
    expect(screen.getByRole('switch', { name: /^Contact investigation/ })).toBeChecked()
    expect(window.location.search).toBe('?vdot=1&contacts=68')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'Test for dormant TB, screen the shelter' })).toBeInTheDocument()
    expect(screen.getByRole('switch', { name: /Video directly observed therapy/ })).not.toBeChecked()
    expect(screen.getByRole('switch', { name: /Test residents for TB infection/ })).toBeChecked()
    expect(screen.getByRole('switch', { name: /^Shelter screening/ })).toBeChecked()
    expect(window.location.search).toBe('?ltbi=3HP&shelter=90')
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('heading', { name: 'If the TB is very infectious' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Very infectious' })).toHaveAttribute('aria-checked', 'true')
    expect(window.location.search).toContain('inf=veryHigh')
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }))
    expect(screen.queryByRole('heading', { name: 'If the TB is very infectious' })).toBeNull()
    window.history.replaceState(null, '', '/')
  })
})
