/**
 * Accessibility audit (task B3).
 *
 * Usage: npm run build && npm run axe
 *
 * Serves dist/ with `vite preview` and runs axe-core (WCAG 2.0/2.1/2.2 A and AA rules plus
 * best practices) on every page in every state worth checking, at desktop and phone sizes,
 * in the dark and light themes:
 *   - the main page at load, after a comparison and a sensitivity run, with a person's story
 *     open, with the guided tour open and with the reported-numbers table open;
 *   - the main page in every visual style (?style=<name>);
 *   - the style gallery (/styles/).
 * Writes a JSON report to docs/axe-report.json and prints every violation. Exits 1 if any
 * serious or critical violation remains.
 *
 * Uses the Chrome already installed here (CHROME_PATH) when set.
 */
import { spawn } from 'node:child_process'
import { writeFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import { type Browser, type Page, chromium } from 'playwright'
import { STYLE_NAMES } from '../src/styles/registry.ts'

const PORT = 4176
const BASE = `http://localhost:${PORT}/`
const VIEWPORTS = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'phone', width: 390, height: 844 },
]
const THEMES = ['dark', 'light'] as const

interface Finding {
  page: string
  state: string
  viewport: string
  theme: string
  id: string
  impact: string
  help: string
  nodes: string[]
}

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

async function scan(page: Page): Promise<Awaited<ReturnType<AxeBuilder['analyze']>>> {
  return new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze()
}

type Step = { state: string; run: (page: Page) => Promise<void> }

/** States of the main page, each reached from a fresh load. */
const MAIN_STEPS: Step[] = [
  { state: 'loaded', run: async () => {} },
  {
    state: 'comparison and sensitivity run',
    run: async (page) => {
      await page.getByRole('switch', { name: /Video directly observed therapy/ }).click()
      const run = page.getByRole('button', { name: /Run 100/ })
      await run.scrollIntoViewIfNeeded()
      await run.click()
      await page.getByText('Cases averted per outbreak').waitFor({ timeout: 180_000 })
      const sens = page.getByRole('button', { name: 'Run the sensitivity analysis' })
      await sens.scrollIntoViewIfNeeded()
      await sens.click()
      await page.getByRole('button', { name: 'Run the analysis again' }).waitFor({ timeout: 400_000 })
    },
  },
  {
    state: 'person story open',
    run: async (page) => {
      await page.getByRole('button', { name: /Show a person/ }).click()
      await page.waitForTimeout(300)
    },
  },
  {
    state: 'guided tour open',
    run: async (page) => {
      await page.getByRole('button', { name: 'Take the guided tour' }).click()
      await page.waitForTimeout(300)
    },
  },
  {
    state: 'city table open',
    run: async (page) => {
      await page.locator('#city .city-panel').first().waitFor({ timeout: 30_000 })
      await page.getByText('Show the reported numbers').click()
      await page.waitForTimeout(200)
    },
  },
]

async function audit(browser: Browser, url: string, label: string, steps: Step[], out: Finding[]) {
  for (const vp of VIEWPORTS) {
    for (const theme of THEMES) {
      for (const step of steps) {
        const context = await browser.newContext({ viewport: { width: vp.width, height: vp.height } })
        const page = await context.newPage()
        // The default style and every style pitch remember their theme under their own key
        await page.addInitScript(
          ([t, keys]) => {
            for (const k of keys) localStorage.setItem(k, t)
          },
          [theme, ['br-theme', ...STYLE_NAMES.map((n) => `br-theme-${n}`)]] as [string, string[]],
        )
        await page.goto(url, { waitUntil: 'networkidle' })
        await page.waitForTimeout(400)
        await step.run(page)
        const res = await scan(page)
        for (const v of res.violations) {
          out.push({
            page: label,
            state: step.state,
            viewport: vp.name,
            theme,
            id: v.id,
            impact: v.impact ?? 'unknown',
            help: v.help,
            nodes: v.nodes.slice(0, 5).map((n) => `${n.target.join(' ')}: ${n.failureSummary?.split('\n').slice(1, 2).join(' ').trim() ?? ''}`),
          })
        }
        console.log(`${label} · ${step.state} · ${vp.name} · ${theme}: ${res.violations.length} violation(s), ${res.passes.length} passes`)
        await context.close()
      }
    }
  }
}

async function main(): Promise<void> {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'ignore' })
  const findings: Finding[] = []
  try {
    await waitForServer(BASE)
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
    try {
      const only = process.env.AXE_ONLY
      if (!only || only === 'main') await audit(browser, BASE, 'main', MAIN_STEPS, findings)
      if (!only || only === 'styles') {
        for (const name of STYLE_NAMES) await audit(browser, `${BASE}?style=${name}`, `main ?style=${name}`, MAIN_STEPS.slice(0, 1), findings)
        await audit(browser, `${BASE}styles/`, 'style gallery (/styles/)', [{ state: 'loaded', run: async () => {} }], findings)
      }
    } finally {
      await browser.close()
    }
  } finally {
    server.kill()
  }
  await writeFile('docs/axe-report.json', `${JSON.stringify(findings, null, 2)}\n`)
  const bad = findings.filter((f) => f.impact === 'serious' || f.impact === 'critical')
  const byRule = new Map<string, Finding[]>()
  for (const f of findings) byRule.set(`${f.impact} ${f.id}`, [...(byRule.get(`${f.impact} ${f.id}`) ?? []), f])
  for (const [k, fs] of byRule) {
    console.log(`\n${k} (${fs.length} scan(s)): ${fs[0].help}`)
    for (const n of fs[0].nodes) console.log(`   ${n}`)
    console.log(`   e.g. ${fs[0].page} · ${fs[0].state} · ${fs[0].viewport} · ${fs[0].theme}`)
  }
  console.log(`\nserious or critical: ${bad.length}; all violations: ${findings.length}`)
  if (bad.length) process.exitCode = 1
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
