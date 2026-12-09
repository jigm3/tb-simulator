import { describe, expect, it } from 'vitest'
import { checkPalette, contrast, deltaE, THRESHOLDS } from './colorCheck.ts'
import { STYLE_NAMES, STYLES, findStyle, styleCss, styleFromSearch } from './registry.ts'
import { applyStyle } from './apply.ts'

describe('colour checks', () => {
  it('match known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5)
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(deltaE('#123456', '#123456')).toBe(0)
    // red and green collapse under deuteranopia far more than under normal vision
    expect(deltaE('#d62728', '#2ca02c', 'deutan')).toBeLessThan(deltaE('#d62728', '#2ca02c') / 2)
    expect(() => contrast('red', '#fff')).toThrow()
  })
})

describe('style pitches', () => {
  it('has seven distinct, named styles', () => {
    expect(STYLES).toHaveLength(7)
    expect(new Set(STYLE_NAMES).size).toBe(7)
    expect(new Set(STYLES.map((s) => s.shape['font-ui'])).size).toBeGreaterThanOrEqual(4)
    for (const s of STYLES) expect(s.concept.length).toBeGreaterThan(40)
  })

  for (const s of STYLES)
    for (const mode of ['dark', 'light'] as const) {
      const t = s[mode]
      it(`${s.name} (${mode}): text meets WCAG AA on every surface`, () => {
        for (const bg of [t.bg, t['bg-elev'], t.surface, t['surface-2']]) {
          for (const fg of [t.text, t['text-2'], t['text-3'], t.accent])
            expect(contrast(fg, bg), `${fg} on ${bg}`).toBeGreaterThanOrEqual(THRESHOLDS.textContrast)
          // the focus ring and the muted susceptible dots are non-text: 3:1
          expect(contrast(t.focus, bg), `focus on ${bg}`).toBeGreaterThanOrEqual(THRESHOLDS.markContrast)
        }
      })

      it(`${s.name} (${mode}): data colours are colour-blind safe and visible`, () => {
        const data = [t['c-l'], t['c-i'], t['c-t'], t['c-r']]
        for (const surface of [t.surface, t['map-building']]) {
          const r = checkPalette(data, mode, surface)
          expect(r.outOfBand, 'lightness band').toEqual([])
          expect(r.lowChroma, 'chroma floor').toEqual([])
          expect(r.worstCvd, 'all-pairs CVD ΔE').toBeGreaterThanOrEqual(THRESHOLDS.cvdTarget)
          expect(r.worstNormal, 'normal-vision ΔE').toBeGreaterThanOrEqual(THRESHOLDS.normalFloor)
          expect(r.minContrast, `marks vs ${surface}`).toBeGreaterThanOrEqual(THRESHOLDS.markContrast)
          expect(contrast(t['c-s'], surface), 'susceptible dots').toBeGreaterThanOrEqual(THRESHOLDS.markContrast)
        }
        const tornado = checkPalette([t['tornado-low'], t['tornado-high']], mode, t.surface)
        expect(tornado.worstCvd).toBeGreaterThanOrEqual(THRESHOLDS.cvdTarget)
      })
    }

  it('reads a style from the query string and ignores unknown ones', () => {
    expect(styleFromSearch('?style=terminal&delay=30')).toBe('terminal')
    expect(styleFromSearch('?style=nope')).toBeNull()
    expect(styleFromSearch('')).toBeNull()
    expect(findStyle('editorial')?.title).toBe('Print edition')
  })

  it('scopes its CSS and switches mode with the theme', () => {
    const css = styleCss(STYLES[0], ":root[data-style='editorial']")
    expect(css).toContain(":root[data-style='editorial'] {")
    expect(css).toContain(":root[data-style='editorial'][data-theme='light']")
    expect(css).not.toContain('&')
  })

  it('applies a style to the document once, and clears it', () => {
    applyStyle('blueprint')
    applyStyle('blueprint')
    expect(document.documentElement.dataset.style).toBe('blueprint')
    expect(document.querySelectorAll('#style-pitch-blueprint')).toHaveLength(1)
    applyStyle(null)
    expect(document.documentElement.dataset.style).toBeUndefined()
  })
})
