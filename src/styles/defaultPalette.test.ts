import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { checkPalette, contrast, THRESHOLDS } from './colorCheck.ts'

// The default style's tokens live in src/index.css, not in the pitch registry, so read them from there.
// (Vitest runs from the project root; a ?raw import of a .css file comes back empty under its CSS handling.)
const css = readFileSync(resolve(process.cwd(), 'src/index.css'), 'utf8')

function block(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`)
  if (start < 0) throw new Error(`no ${selector} block`)
  const body = css.slice(start, css.indexOf('}', start))
  return Object.fromEntries([...body.matchAll(/--([\w-]+):\s*(#[0-9a-fA-F]{6})/g)].map((m) => [m[1], m[2]]))
}

// The map draws buildings in these colours (fallbacks in src/viz/neighborhood.ts readTheme).
const MODES = [
  { mode: 'dark' as const, tokens: block(':root'), building: '#14203a' },
  { mode: 'light' as const, tokens: block(":root[data-theme='light']"), building: '#ffffff' },
]

describe('default style data palette', () => {
  for (const { mode, tokens, building } of MODES)
    it(`(${mode}) is colour-blind safe across all pairs and visible on the panel and the map`, () => {
      const data = [tokens['c-l'], tokens['c-i'], tokens['c-t'], tokens['c-r']]
      expect(data.every(Boolean)).toBe(true)
      for (const surface of [tokens.surface, building]) {
        const r = checkPalette(data, mode, surface)
        expect(r.outOfBand, 'lightness band').toEqual([])
        expect(r.lowChroma, 'chroma floor').toEqual([])
        expect(r.worstCvd, 'all-pairs CVD ΔE').toBeGreaterThanOrEqual(THRESHOLDS.cvdTarget)
        expect(r.worstNormal, 'normal-vision ΔE').toBeGreaterThanOrEqual(THRESHOLDS.normalFloor)
        expect(r.minContrast, `marks vs ${surface}`).toBeGreaterThanOrEqual(THRESHOLDS.markContrast)
        expect(contrast(tokens['c-s'], surface), 'susceptible dots').toBeGreaterThanOrEqual(THRESHOLDS.markContrast)
      }
    })
})
