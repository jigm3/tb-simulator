import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App.tsx'

describe('App', () => {
  it('renders the title and the plan controls', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Breathing Room' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Your plan' })).toBeInTheDocument()
  })
})
