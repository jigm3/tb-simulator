/**
 * Performance check (task 8). Builds nothing: run `npm run build` first.
 * Serves dist with `vite preview`, then in headless Chrome measures:
 *  - frame rate of the town map at every playback speed (600 agents),
 *  - the longest frame gap and long tasks on the main thread while a
 *    100 + 100 run comparison runs in the background worker,
 *  - bytes the browser downloads on first load (gzipped where served gzipped)
 *    and the gzipped size of every file in dist.
 * Usage: npx tsx scripts/perf.ts   (CHROME_PATH may point at a Chrome binary)
 */
import { spawn } from 'node:child_process'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright'

const PORT = 4174
const URL = `http://localhost:${PORT}/`

function gzipReport() {
  const dir = 'dist/assets'
  let js = 0
  let css = 0
  let fonts = 0
  for (const f of readdirSync(dir)) {
    const buf = readFileSync(join(dir, f))
    if (f.endsWith('.js')) js += gzipSync(buf).length
    else if (f.endsWith('.css')) css += gzipSync(buf).length
    else fonts += statSync(join(dir, f)).size
  }
  const html = gzipSync(readFileSync('dist/index.html')).length
  return { js, css, html, fonts }
}

async function waitForServer() {
  for (let i = 0; i < 50; i++) {
    try {
      const r = await fetch(URL)
      if (r.ok) return
    } catch {
      /* not up yet */
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('preview server did not start')
}

async function main() {
  const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort', '--bypass-lock'], { stdio: 'ignore' })
  try {
    await waitForServer()
    const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined })
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(String(e)))
    let transferred = 0
    const client = await page.context().newCDPSession(page)
    await client.send('Network.enable')
    client.on('Network.loadingFinished', (e: { encodedDataLength: number }) => (transferred += e.encodedDataLength))
    await page.goto(URL, { waitUntil: 'networkidle' })
    await page.waitForSelector('canvas.town-canvas')
    const firstLoad = transferred

    // Page-side code is passed as strings: tsx adds a `__name` helper to named
    // functions, which does not exist inside the page.
    const measureFps = (ms: number) =>
      page.evaluate(`new Promise((res) => {
        let n = 0, maxGap = 0
        const t0 = performance.now()
        let last = t0
        function f(t) {
          n++
          maxGap = Math.max(maxGap, t - last)
          last = t
          if (t - t0 < ${ms}) requestAnimationFrame(f)
          else res({ fps: (n / (t - t0)) * 1000, maxGap })
        }
        requestAnimationFrame(f)
      })`) as Promise<{ fps: number; maxGap: number }>

    await page.locator('.play-button').click()
    const speeds: { speed: string; fps: number; maxGap: number }[] = []
    const options = await page.locator('.speed select option').allInnerTexts()
    for (let i = 0; i < options.length; i++) {
      await page.selectOption('.speed select', String(i))
      await page.waitForTimeout(300)
      speeds.push({ speed: options[i], ...(await measureFps(2500)) })
    }

    // Main-thread JavaScript per frame at the fastest speed (CPU profile)
    await page.selectOption('.speed select', String(options.length - 1))
    await client.send('Profiler.enable')
    await client.send('Profiler.start')
    const prof = await measureFps(3000)
    const { profile } = (await client.send('Profiler.stop')) as {
      profile: { nodes: { id: number; callFrame: { functionName: string } }[]; samples: number[]; timeDeltas: number[] }
    }
    const nameOf = new Map(profile.nodes.map((n) => [n.id, n.callFrame.functionName]))
    let scriptUs = 0
    profile.samples.forEach((id, i) => {
      const name = nameOf.get(id)
      if (name !== '(idle)' && name !== '(program)') scriptUs += profile.timeDeltas[i] ?? 0
    })
    const framesProfiled = (prof.fps * 3000) / 1000
    const scriptPerFrame = scriptUs / 1000 / framesProfiled

    // Headroom: the fastest speed again on a CPU slowed down 4x (a modest phone)
    await client.send('Emulation.setCPUThrottlingRate', { rate: 4 })
    await page.waitForTimeout(300)
    const throttled = await measureFps(2500)
    await client.send('Emulation.setCPUThrottlingRate', { rate: 1 })

    // Comparison batch while the town map keeps playing at 1 week/s
    await page.selectOption('.speed select', '2')
    await page.evaluate(`window.__long = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__long.push(e.duration))).observe({ type: 'longtask' })`)
    await page.getByRole('switch', { name: /screening/i }).first().click()
    const t0 = Date.now()
    await page.getByRole('button', { name: /Run 100/ }).click()
    const during = await measureFps(2000)
    await page.getByText('Cases averted over 5 years').waitFor({ timeout: 120000 })
    const batchMs = Date.now() - t0
    const longTasks = (await page.evaluate('window.__long')) as number[]

    const day = await page.locator('.time-labels').innerText()
    await browser.close()

    const gz = gzipReport()
    const kb = (b: number) => `${(b / 1024).toFixed(1)} KB`
    console.log('Town map frame rate by speed (1440×900, DPR 2, 600 agents):')
    for (const s of speeds) console.log(`  ${s.speed.padEnd(12)} ${s.fps.toFixed(1)} fps, longest frame ${s.maxGap.toFixed(1)} ms`)
    console.log(`  JavaScript per frame at 1 month / s (incl. canvas draw calls and GC): ${scriptPerFrame.toFixed(2)} ms of the 16.7 ms budget`)
    console.log(`  1 month / s with the CPU slowed 4x (headless Chrome rasterises the 2x canvas in software, so this is mostly pixel fill): ${throttled.fps.toFixed(1)} fps, longest frame ${throttled.maxGap.toFixed(1)} ms`)
    console.log(`While 200 runs compute in the worker: ${during.fps.toFixed(1)} fps, longest frame ${during.maxGap.toFixed(1)} ms`)
    console.log(`Batch finished in ${(batchMs / 1000).toFixed(1)} s; main-thread long tasks (>50 ms) during it: ${longTasks.length ? longTasks.map((d) => d.toFixed(0) + ' ms').join(', ') : 'none'}`)
    console.log(`Playback still advancing: ${day.replace(/\n/g, ' ')}`)
    console.log(`First load transferred: ${kb(firstLoad)} (includes the fonts actually used)`)
    console.log(`dist gzipped: JS ${kb(gz.js)} (app + worker), CSS ${kb(gz.css)}, HTML ${kb(gz.html)}; all font files ${kb(gz.fonts)} (already compressed, loaded on demand)`)
    console.log(`Total code (JS + CSS + HTML) gzipped: ${kb(gz.js + gz.css + gz.html)}`)
    console.log(`Page errors: ${errors.length ? errors.join('; ') : 'none'}`)
    const worst = Math.min(...speeds.map((s) => s.fps), during.fps)
    if (worst < 55) process.exitCode = 1
  } finally {
    server.kill()
  }
}

main()
