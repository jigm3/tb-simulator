/**
 * Screenshots of the style pitches (task B4).
 *
 * Usage: npm run build && npm run screenshot:styles
 *   STYLE_ONLY=blueprint,terminal   only these styles ("default" is the unchanged default style)
 *   STYLE_SHOTS_DIR=some/dir        write elsewhere (critique rounds), default docs/style-pitches
 *   STYLE_THEME=light|dark          force a mode (default: each pitch's own preferred mode; dark for the default style)
 *
 * For each style, at 1440×900 and 390×844, captures the two key screens as JPEG:
 *   <style>-<vp>-main.jpg      the main view at the default run's outbreak peak (map, counters, controls)
 *   <style>-<vp>-compare.jpg   the comparison panel after running video DOT + contact investigation
 * and the /styles gallery: gallery-<vp>.jpg.
 */
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { type Browser, chromium } from 'playwright'
import { ST, runAbm } from '../src/model/abm.ts'
import { DEFAULT_SEED } from '../src/sim/simCore.ts'
import { STYLE_NAMES } from '../src/styles/registry.ts'

const PORT = 4177
const BASE = `http://localhost:${PORT}/`
const OUT = process.env.STYLE_SHOTS_DIR ?? 'docs/style-pitches'
// Each pitch opens in its own preferred mode unless STYLE_THEME forces one
const THEME = process.env.STYLE_THEME === 'light' || process.env.STYLE_THEME === 'dark' ? process.env.STYLE_THEME : null
const ONLY = process.env.STYLE_ONLY?.split(',').filter(Boolean)
const NAMES = ONLY ?? ['default', ...STYLE_NAMES]
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]
const QUALITY = 82

async function waitForServer(url: string, timeoutMs = 20_000): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      if ((await fetch(url)).ok) return
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server did not start at ${url}`)
}

function outbreakPeakDay(): number {
  const r = runAbm({ seed: DEFAULT_SEED })
  let best = 0
  let bestDay = 0
  for (let d = 0; d < r.days; d++) {
    const ill = r.counts[ST.I][d] + r.counts[ST.T][d]
    if (ill > best) {
      best = ill
      bestDay = d
    }
  }
  const dow = bestDay % 7
  return dow >= 5 ? bestDay - (dow - 4) : bestDay
}

async function shootStyle(browser: Browser, name: string, peak: number, errors: string[]) {
  const query = name === 'default' ? '' : `?style=${name}`
  for (const vp of VIEWPORTS) {
    const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 })
    const page = await context.newPage()
    page.on('pageerror', (e) => errors.push(`${name}/${vp.name}: ${e}`))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(`${name}/${vp.name}: ${m.text()}`)
    })
    if (THEME) {
      const key = name === 'default' ? 'br-theme' : `br-theme-${name}`
      await page.addInitScript(([k, t]) => localStorage.setItem(k, t), [key, THEME])
    }
    await page.goto(`${BASE}${query}`, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas.hood-canvas')
    const t = page.locator('input[aria-label="Timeline"]')
    await t.fill(String(peak))
    await t.blur()
    await page.waitForTimeout(800)
    await page.evaluate('window.scrollTo(0, 0)')
    await page.screenshot({ path: `${OUT}/${name}-${vp.name}-main.jpg`, type: 'jpeg', quality: QUALITY })

    await page.getByRole('switch', { name: /Video directly observed therapy/ }).click()
    await page.getByRole('switch', { name: /^Contact investigation/ }).click()
    const run = page.getByRole('button', { name: /Run 100/ })
    await run.scrollIntoViewIfNeeded()
    await run.click()
    await page.getByText('Cases averted per outbreak').waitFor({ timeout: 240_000 })
    await page.waitForTimeout(400)
    await page.locator('#compare').screenshot({ path: `${OUT}/${name}-${vp.name}-compare.jpg`, type: 'jpeg', quality: QUALITY })
    if (!new URL(page.url()).search.includes(query.slice(1))) errors.push(`${name}/${vp.name}: style dropped from the URL`)
    await context.close()
    console.log(`saved ${name} ${vp.name}`)
  }
}

async function main() {
  await mkdir(OUT, { recursive: true })
  const peak = outbreakPeakDay()
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
  const errors: string[] = []
  try {
    await waitForServer(BASE)
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
    try {
      if (!ONLY) {
        for (const vp of VIEWPORTS) {
          const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 })
          const page = await context.newPage()
          await page.goto(`${BASE}styles/`, { waitUntil: 'networkidle' })
          await page.waitForTimeout(400)
          await page.screenshot({ path: `${OUT}/gallery-${vp.name}.jpg`, type: 'jpeg', quality: QUALITY })
          await context.close()
        }
      }
      // Two styles at a time: each comparison keeps a worker busy
      const queue = [...NAMES]
      const lanes = Array.from({ length: 2 }, async () => {
        for (let n = queue.shift(); n; n = queue.shift()) await shootStyle(browser, n, peak, errors)
      })
      await Promise.all(lanes)
    } finally {
      await browser.close()
    }
  } finally {
    server.kill()
  }
  console.log(`console errors: ${errors.length ? errors.join(' | ') : 'none'}`)
  if (errors.length) process.exitCode = 1
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
