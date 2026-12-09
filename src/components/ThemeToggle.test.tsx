import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it } from 'vitest'
import { ThemeToggle } from './ThemeToggle.tsx'

afterEach(() => {
  localStorage.clear()
  window.history.replaceState(null, '', '/')
  delete document.documentElement.dataset.theme
})

describe('ThemeToggle', () => {
  it('starts dark in the default style and remembers the choice', () => {
    render(<ThemeToggle />)
    expect(document.documentElement.dataset.theme).toBe('dark')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to light theme' }))
    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('br-theme')).toBe('light')
  })

  it("opens a style pitch in its own mode without touching the default style's choice", () => {
    localStorage.setItem('br-theme', 'dark')
    window.history.replaceState(null, '', '/?style=editorial')
    render(<ThemeToggle />)
    expect(document.documentElement.dataset.theme).toBe('light')
    fireEvent.click(screen.getByRole('button', { name: 'Switch to dark theme' }))
    expect(localStorage.getItem('br-theme-editorial')).toBe('dark')
    expect(localStorage.getItem('br-theme')).toBe('dark')
  })
})
