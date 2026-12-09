import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { ASSUMPTION_KEYS, PARAMS } from '../model/params.ts'
import { Explainer } from './Explainer.tsx'

describe('Explainer', () => {
  it('has seven sections, a limitations box and numbered sources', () => {
    render(<Explainer />)
    const sections = screen.getAllByRole('article')
    expect(sections).toHaveLength(7)
    const limits = screen.getByRole('note')
    for (const t of ['Illustrative setting.', 'Not calibrated to any real town.', 'Not a forecast.', 'Not medical advice.']) {
      expect(within(limits).getByText(t)).toBeInTheDocument()
    }
    // every citation number points at an existing source entry
    const cites = document.querySelectorAll<HTMLAnchorElement>('sup.cite a')
    expect(cites.length).toBeGreaterThan(15)
    cites.forEach((a) => expect(document.querySelector(a.getAttribute('href')!)).not.toBeNull())
    // every section that states facts cites at least one source
    sections.slice(0, 6).forEach((s) => expect(s.querySelectorAll('sup.cite').length).toBeGreaterThan(0))
  })

  it('lists every parameter and badges every assumption', () => {
    render(<Explainer />)
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('row')).toHaveLength(Object.keys(PARAMS).length + 1)
    expect(within(table).getAllByText('assumption')).toHaveLength(ASSUMPTION_KEYS.length)
  })
})
