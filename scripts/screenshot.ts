/**
 * Screenshot stub (task 0). Task 9 expands this into the full visual-QA capture.
 *
 * Uses the Chrome already installed in this environment (process.env.CHROME_PATH)
 * instead of downloading a Playwright browser.
 *
 * Usage: npm run build && npm run screenshot
 * Serves dist/ with `vite preview`, then captures the main view into screenshots/.
 */
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import { chromium } from 'playwright'

const PORT = 4173
const URL = `http://localhost:${PORT}/`
const OUT_DIR = 'screenshots'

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

async function main(): Promise<void> {
  const executablePath = process.env.CHROME_PATH
  if (!executablePath) {
    throw new Error('CHROME_PATH is not set; it should point at the installed Chrome.')
  }

  await mkdir(OUT_DIR, { recursive: true })
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], {
    stdio: 'ignore',
  })

  try {
    await waitForServer(URL)
    const browser = await chromium.launch({ executablePath })
    try {
      for (const vp of VIEWPORTS) {
        const page = await browser.newPage({
          viewport: { width: vp.width, height: vp.height },
          deviceScaleFactor: 2,
        })
        await page.goto(URL, { waitUntil: 'networkidle' })
        const path = `${OUT_DIR}/main-${vp.name}.png`
        await page.screenshot({ path })
        console.log(`saved ${path}`)
        await page.close()
      }
    } finally {
      await browser.close()
    }
  } finally {
    server.kill()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
