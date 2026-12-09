import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { CityModel } from './CityModel.tsx'

describe('CityModel reported-numbers table', () => {
  it('shows reported cases, modeled cases and the reported rate per 100,000', async () => {
    render(<CityModel />)
    const table = screen.getByRole('table')
    // the fit runs after the first render
    const row2011 = await within(table).findByRole('row', { name: /^2011/ }, { timeout: 50_000 })
    // Bronx 2011: 101 cases at 7.3 per 100,000 (2009–2011 summary, Figure 7); citywide 684 at 8.4
    expect(row2011.textContent).toContain('101')
    expect(row2011.textContent).toContain('7.3 per 100k')
    expect(row2011.textContent).toContain('8.4 per 100k')
    // 2021 counts come from an appendix table with no borough rates
    const row2021 = within(table).getByRole('row', { name: /^2021/ })
    expect(row2021.querySelectorAll('td .rate')).toHaveLength(1)
  })
})
