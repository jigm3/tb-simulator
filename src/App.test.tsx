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
    window.history.replaceState(null, '', '/?screen=cxr&every=90&bed=4')
    render(<App />)
    expect(screen.getByRole('switch', { name: /Screening campaigns/ })).toBeChecked()
    expect(window.location.search).toBe('?screen=cxr&every=90&bed=4')
    fireEvent.click(screen.getByRole('button', { name: 'Reset to baseline' }))
    expect(window.location.search).toBe('')
    window.history.replaceState(null, '', '/')
  })
})
