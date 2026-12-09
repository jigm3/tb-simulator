import { afterEach, describe, expect, it } from 'vitest'
import { readTheme } from './neighborhood.ts'

afterEach(() => {
  document.body.innerHTML = ''
})

function el(style: string): HTMLElement {
  const d = document.createElement('div')
  d.setAttribute('style', style)
  document.body.appendChild(d)
  return d
}

describe('readTheme (map tokens a style pitch can override)', () => {
  it('keeps the default look when no tokens are set', () => {
    const t = readTheme(el(''))
    expect(t.corner).toBe(1)
    expect(t.labelScale).toBe(1)
    expect(t.building).toBe('#14203a')
  })

  it('reads colours, corner and label scale from CSS custom properties', () => {
    const t = readTheme(el('--map-building: #123456; --map-corner: 0; --map-label-scale: 1.15; --font-ui: Mono'))
    expect(t.building).toBe('#123456')
    expect(t.corner).toBe(0)
    expect(t.labelScale).toBeCloseTo(1.15)
    expect(t.font).toBe('Mono')
  })

  it('ignores nonsense and clamps label sizes', () => {
    const t = readTheme(el('--map-corner: banana; --map-label-scale: 9'))
    expect(t.corner).toBe(1)
    expect(t.labelScale).toBe(1.3)
  })
})
