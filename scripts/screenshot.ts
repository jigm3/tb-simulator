/**
 * Visual QA capture (task 9).
 *
 * Usage: npm run build && npm run screenshot
 *        QA_ROUND=2 npm run screenshot   # also keeps a copy in screenshots/qa/round-2/
 *
 * Serves dist/ with `vite preview` and, at 1440×900 and 390×844 (device scale 2),
 * captures into screenshots/:
 *   <vp>-main-day0.png       main view, paused at day 0
 *   <vp>-main-outbreak.png   main view at the peak of the default run's outbreak
 *   <vp>-main-5years.png     main view at the end of five years
 *   <vp>-story.png           an agent story popover
 *   <vp>-comparison.png      the scenario comparison (video DOT + contact investigation), after a run
 *   <vp>-explainer.png       the explainer
 *   <vp>-light.png           main view at the outbreak peak, light theme
 *   <vp>-city.png            the citywide model: modeled vs reported cases by borough
 *   <vp>-access.png          the "Travel to care" controls with the chest center closed
 *   <vp>-tour-closure.png    the guided tour's "The chest center closes" stop
 *   <vp>-tornado.png         the sensitivity analysis for the comparison plan
 *   export-<theme>.png       the comparison PNG export (desktop pass), dark and light
 *
 * Uses the Chrome already installed here (CHROME_PATH) when set.
 */
import { spawn } from 'node:child_process'
import { copyFile, mkdir } from 'node:fs/promises'
import { type Page, chromium } from 'playwright'
import { ST, runAbm } from '../src/model/abm.ts'
import { DEFAULT_SEED } from '../src/sim/simCore.ts'

const PORT = 4175
const URL = `http://localhost:${PORT}/`
const OUT_DIR = 'screenshots'
const ROUND = process.env.QA_ROUND
const ROUND_DIR = ROUND ? `${OUT_DIR}/qa/round-${ROUND}` : null

const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]

async function waitForServer(url: string, timeoutMs = 20_000): Promise<void> {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url)
      if (res.ok) return
    } catch {
      // server not up yet
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error(`Preview server did not start at ${url}`)
}

/**
 * Day on which the default live run has the most people ill with TB, moved back to the
 * Friday if it falls on a weekend, so the map shows a working day.
 */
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

async function save(page: Page, name: string, target?: string, fullPage = false) {
  const path = `${OUT_DIR}/${name}.png`
  if (target) await page.locator(target).first().screenshot({ path })
  else await page.screenshot({ path, fullPage })
  if (ROUND_DIR) await copyFile(path, `${ROUND_DIR}/${name}.png`)
  console.log(`saved ${path}`)
}

async function seek(page: Page, day: number) {
  const t = page.locator('input[aria-label="Timeline"]')
  await t.fill(String(day))
  await t.blur()
  await page.waitForTimeout(500)
}

/** Turns on the comparison plan: video DOT and contact investigation. */
async function setPlan(page: Page) {
  await page.getByRole('switch', { name: /Video directly observed therapy/ }).click()
  await page.getByRole('switch', { name: /^Contact investigation/ }).click()
}

/** Runs the comparison for that plan, then exports it. */
async function compareAndExport(page: Page, theme: string) {
  await setPlan(page)
  const run = page.getByRole('button', { name: /Run 100/ })
  await run.scrollIntoViewIfNeeded()
  await run.click()
  await page.getByText('Cases averted per outbreak').waitFor({ timeout: 120_000 })
  await exportPng(page, theme)
}

async function exportPng(page: Page, theme: string) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Download as PNG' }).click()])
  const path = `${OUT_DIR}/export-${theme}.png`
  await download.saveAs(path)
  console.log(`saved ${path}`)
}

async function main(): Promise<void> {
  await mkdir(OUT_DIR, { recursive: true })
  if (ROUND_DIR) await mkdir(ROUND_DIR, { recursive: true })
  const peak = outbreakPeakDay()
  console.log(`default run peaks on day ${peak}`)

  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], {
    stdio: 'ignore',
  })
  const errors: string[] = []
  try {
    await waitForServer(URL)
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
    try {
      for (const vp of VIEWPORTS) {
        for (const theme of ['dark', 'light'] as const) {
          const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 })
          page.on('pageerror', (e) => errors.push(`${vp.name}: ${e}`))
          page.on('console', (m) => {
            if (m.type() === 'error') errors.push(`${vp.name}: ${m.text()}`)
          })
          await page.addInitScript((t) => localStorage.setItem('br-theme', t), theme)
          await page.goto(URL, { waitUntil: 'networkidle' })
          await page.waitForSelector('canvas.hood-canvas')
          await page.waitForTimeout(600)

          if (theme === 'light') {
            await seek(page, peak)
            await save(page, `${vp.name}-light`)
            if (vp.name === 'desktop') await compareAndExport(page, theme)
            await page.close()
            continue
          }

          await save(page, `${vp.name}-main-day0`)
          await seek(page, peak)
          await save(page, `${vp.name}-main-outbreak`)
          await seek(page, 5 * 365)
          await save(page, `${vp.name}-main-5years`)

          await seek(page, peak)
          await page.getByRole('button', { name: /Show a person/ }).click()
          await page.waitForTimeout(400)
          await save(page, `${vp.name}-story`)
          await page.keyboard.press('Escape')

          // Citywide model
          await page.locator('#city').scrollIntoViewIfNeeded()
          await page.locator('#city .city-panel').first().waitFor({ timeout: 30_000 })
          await page.waitForTimeout(800)
          await save(page, `${vp.name}-city`, '#city')

          // Comparison: video DOT and contact investigation
          await setPlan(page)
          const run = page.getByRole('button', { name: /Run 100/ })
          await run.scrollIntoViewIfNeeded()
          await run.click()
          await page.getByText('Cases averted per outbreak').waitFor({ timeout: 120_000 })
          await page.waitForTimeout(300)
          await save(page, `${vp.name}-comparison`, '#compare')

          await page.locator('#learn').scrollIntoViewIfNeeded()
          await save(page, `${vp.name}-explainer`, '#learn')
          if (vp.name === 'desktop') await exportPng(page, theme)

          // Sensitivity analysis for the same plan
          const sens = page.getByRole('button', { name: 'Run the sensitivity analysis' })
          await sens.scrollIntoViewIfNeeded()
          await sens.click()
          await page.getByRole('button', { name: 'Run the analysis again' }).waitFor({ timeout: 300_000 })
          await page.waitForTimeout(300)
          await save(page, `${vp.name}-tornado`, '#sensitivity')

          // Travel controls with the chest center closed
          await page.getByRole('button', { name: 'Reset to baseline' }).click()
          await page.getByRole('switch', { name: /Neighborhood chest center open/ }).click()
          await page.waitForTimeout(300)
          await save(page, `${vp.name}-access`, 'fieldset:has(legend:text("Travel to care"))')

          // Guided tour, second stop
          await page.evaluate('window.scrollTo(0, 0)')
          await page.getByRole('button', { name: 'Take the guided tour' }).click()
          await page.getByRole('button', { name: 'Next' }).click()
          await page.getByRole('heading', { name: 'The chest center closes' }).waitFor()
          await page.waitForTimeout(2500)
          await save(page, `${vp.name}-tour-closure`)
          await page.close()
        }
      }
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
