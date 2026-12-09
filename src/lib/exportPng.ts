import type { BatchSummary } from '../sim/batch.ts'
import { PARAMS } from '../model/params.ts'
import { fmt1, headlineStats, negligible, signed } from './framing.ts'

export interface ExportInput {
  summary: BatchSummary
  title: string
  changes: { lever: string; baseline: string; plan: string }[]
  /** One line on the scenario's infectiousness */
  scenario?: string
  /** Quanta per hour used in this comparison (default: the sourced default) */
  q?: number
}

const WIDTH = 1600
const pct = (v: number) => `${Math.round(v * 1000) / 10}%`
const HEIGHT = 1000

/** Colours are read from the page's CSS tokens, so the image matches the current theme. */
function tokens(el: Element) {
  const cs = getComputedStyle(el)
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback
  return {
    bg: v('--bg', '#0b1220'),
    surface: v('--surface', '#0f1724'),
    border: v('--border', '#22314a'),
    text: v('--text', '#e8edf4'),
    text2: v('--text-2', '#a9b6c8'),
    text3: v('--text-3', '#7d8ca3'),
    base: v('--baseline', v('--c-s', '#7a90b8')),
    plan: v('--plan', v('--accent', '#8fb8ff')),
  }
}

const SERIF = "'Source Serif 4', Georgia, serif"
const SANS = "Inter, system-ui, sans-serif"

function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number): number {
  const words = text.split(' ')
  let line = ''
  for (const w of words) {
    const test = line ? `${line} ${w}` : w
    if (g.measureText(test).width > maxW && line) {
      g.fillText(line, x, y)
      line = w
      y += lh
    } else line = test
  }
  if (line) g.fillText(line, x, y)
  return y + lh
}

/** Draws the comparison as a self-contained figure: title, result, chart, what changed, key parameters, sources. */
export function drawComparison(canvas: HTMLCanvasElement, input: ExportInput, themeEl: Element = document.documentElement): boolean {
  const g = canvas.getContext('2d')
  if (!g) return false
  const scale = 1
  canvas.width = WIDTH * scale
  canvas.height = HEIGHT * scale
  const t = tokens(themeEl)
  const { summary: s, title, changes } = input
  g.scale(scale, scale)
  g.fillStyle = t.bg
  g.fillRect(0, 0, WIDTH, HEIGHT)

  const P = 64
  g.textBaseline = 'alphabetic'
  g.fillStyle = t.text3
  g.font = `600 15px ${SANS}`
  g.fillText('BREATHING ROOM · BASELINE VS YOUR PLAN', P, P)
  g.fillStyle = t.text
  g.font = `600 36px ${SERIF}`
  let y = wrap(g, title, P, P + 50, WIDTH - 2 * P, 44)
  g.fillStyle = t.text2
  g.font = `400 18px ${SANS}`
  y = wrap(
    g,
    `${s.runs} simulated runs of each scenario on the same random seeds: an illustrative New York City neighborhood of about 2,000 adults over five years, starting with one resident ill with undiagnosed TB.${input.scenario ? ` ${input.scenario}` : ''}`,
    P,
    y,
    WIDTH - 2 * P,
    26,
  )
  y += 14

  // Headline row: relative change, infections prevented, large-outbreak risk
  const heads = negligible(s) ? [] : headlineStats(s)
  const hw = (WIDTH - 2 * P - 2 * 40) / 3
  heads.forEach((h, i) => {
    const hx = P + i * (hw + 40)
    g.fillStyle = t.text
    g.font = `600 56px ${SANS}`
    g.fillText(h.value, hx, y + 52)
    g.font = `600 19px ${SANS}`
    g.fillText(h.label.charAt(0).toUpperCase() + h.label.slice(1), hx, y + 84)
    g.fillStyle = t.text2
    g.font = `400 15px ${SANS}`
    wrap(g, h.short, hx, y + 108, hw, 21)
  })
  if (!heads.length) {
    g.fillStyle = t.text
    g.font = `600 44px ${SANS}`
    g.fillText('Little difference', P, y + 52)
  }
  y += heads.length ? 160 : 80
  g.strokeStyle = t.border
  g.lineWidth = 1
  g.beginPath()
  g.moveTo(P, y)
  g.lineTo(WIDTH - P, y)
  g.stroke()
  y += 34

  // Left column: absolute numbers
  const colW = 380
  let ly = y
  const facts: [string, string][] = [
    ['Cases averted per outbreak', `${fmt1(s.averted.mean)} avg · 90% of runs: ${signed(Math.round(s.averted.p05))} to ${signed(Math.round(s.averted.p95))}`],
    ['TB cases, baseline → your plan', `${fmt1(s.casesBaseline.mean)} → ${fmt1(s.casesPlan.mean)} avg · medians ${Math.round(s.casesBaseline.p50)} → ${Math.round(s.casesPlan.p50)}`],
    ['TB deaths per outbreak', `${s.deathsBaseline.mean.toFixed(2)} → ${s.deathsPlan.mean.toFixed(2)}`],
  ]
  for (const [k, v] of facts) {
    g.fillStyle = t.text3
    g.font = `400 15px ${SANS}`
    g.fillText(k, P, ly)
    g.fillStyle = t.text
    g.font = `600 19px ${SANS}`
    g.fillText(v, P, ly + 25)
    ly += 58
  }

  // What changed
  ly += 6
  g.fillStyle = t.text
  g.font = `600 20px ${SERIF}`
  g.fillText('What changed', P, ly)
  ly += 28
  g.font = `400 15px ${SANS}`
  if (!changes.length) {
    g.fillStyle = t.text2
    g.fillText('Nothing: plan and baseline are identical.', P, ly)
  }
  // Two lines per lever while they fit above the footer; one line each after that
  const footerTop = HEIGHT - 130
  changes.forEach((c, i) => {
    const roomLeft = footerTop - ly
    const twoLine = roomLeft >= (changes.length - i) * 44
    g.fillStyle = t.text
    g.font = `500 15px ${SANS}`
    g.fillText(twoLine ? c.lever : `${c.lever}:`, P, ly)
    g.fillStyle = t.text2
    g.font = `400 15px ${SANS}`
    if (twoLine) {
      g.fillText(`${c.baseline} → ${c.plan}`, P, ly + 20)
      ly += 44
    } else {
      g.fillText(`${c.baseline} → ${c.plan}`, P + g.measureText(`${c.lever}: `).width + 4, ly)
      ly += 24
    }
  })

  // Chart
  const cx = P + colW + 60
  const cw = WIDTH - P - cx - 90
  const ct = y + 40
  const ch = Math.max(240, HEIGHT - 160 - ct)
  const days = s.days
  const ds = s.baseline.cum.days
  const top = Math.max(...s.baseline.cum.p95, ...s.plan.cum.p95, 2)
  const step = top <= 4 ? 1 : top <= 10 ? 2 : top <= 40 ? 10 : top <= 100 ? 20 : 50
  const yMax = Math.max(4, Math.ceil(top / step) * step)
  const X = (d: number) => cx + (d / days) * cw
  const Y = (v: number) => ct + ch - (v / yMax) * ch

  g.fillStyle = t.text
  g.font = `600 19px ${SERIF}`
  g.fillText('Cumulative TB cases, counting the first case', cx, y + 6)
  g.fillStyle = t.text3
  g.font = `400 14px ${SANS}`
  g.fillText('Thick line = median run · shaded band = middle 90% of runs · thin line = average', cx, y + 28)

  g.strokeStyle = t.border
  g.lineWidth = 1
  g.font = `400 14px ${SANS}`
  g.fillStyle = t.text3
  g.textAlign = 'right'
  for (const v of [0, yMax / 2, yMax]) {
    g.beginPath()
    g.moveTo(cx, Y(v))
    g.lineTo(cx + cw, Y(v))
    g.stroke()
    g.fillText(Number.isInteger(v) ? String(v) : v.toFixed(1), cx - 10, Y(v) + 5)
  }
  g.textAlign = 'center'
  for (let yr = 0; yr <= 5; yr++) g.fillText(yr === 0 ? 'Start' : `Year ${yr}`, X(Math.min(days, yr * 365)), ct + ch + 26)
  g.textAlign = 'left'

  const band = (lo: number[], hi: number[], col: string, a: number) => {
    g.beginPath()
    ds.forEach((d, i) => (i ? g.lineTo(X(d), Y(hi[i])) : g.moveTo(X(d), Y(hi[i]))))
    for (let i = ds.length - 1; i >= 0; i--) g.lineTo(X(ds[i]), Y(lo[i]))
    g.closePath()
    g.globalAlpha = a
    g.fillStyle = col
    g.fill()
    g.globalAlpha = 1
  }
  const line = (vs: number[], col: string, w: number, a = 1) => {
    g.beginPath()
    ds.forEach((d, i) => (i ? g.lineTo(X(d), Y(vs[i])) : g.moveTo(X(d), Y(vs[i]))))
    g.strokeStyle = col
    g.lineWidth = w
    g.globalAlpha = a
    g.lineJoin = 'round'
    g.stroke()
    g.globalAlpha = 1
  }
  band(s.baseline.cum.p05, s.baseline.cum.p95, t.base, 0.14)
  band(s.plan.cum.p05, s.plan.cum.p95, t.plan, 0.16)
  line(s.baseline.cum.mean, t.base, 1.5, 0.8)
  line(s.plan.cum.mean, t.plan, 1.5, 0.8)
  line(s.baseline.cum.p50, t.base, 3)
  line(s.plan.cum.p50, t.plan, 3)

  // Legend with direct labels
  const last = ds.length - 1
  let yb = Y(s.baseline.cum.mean[last])
  let yp = Y(s.plan.cum.mean[last])
  if (Math.abs(yb - yp) < 22) {
    const mid = (yb + yp) / 2
    ;[yb, yp] = yb >= yp ? [mid + 11, mid - 11] : [mid - 11, mid + 11]
  }
  g.font = `500 15px ${SANS}`
  for (const [label, yy, col] of [
    ['Baseline', yb, t.base],
    ['Your plan', yp, t.plan],
  ] as const) {
    g.fillStyle = col
    g.fillRect(cx + cw + 12, yy - 5, 10, 10)
    g.fillStyle = t.text2
    g.fillText(label, cx + cw + 28, yy + 5)
  }

  // Key parameters and sources
  const fy = HEIGHT - 100
  g.strokeStyle = t.border
  g.beginPath()
  g.moveTo(P, fy - 24)
  g.lineTo(WIDTH - P, fy - 24)
  g.stroke()
  g.fillStyle = t.text2
  g.font = `400 13px ${SANS}`
  const pr = PARAMS
  const after = wrap(
    g,
    `Key parameters: ${input.q ?? pr.quantaPerHour.value} quanta/h per untreated case (Escombe 2008); ${pr.achWindowsClosed.value} vs ${pr.achWindowsOpen.value} air changes/h, windows shut vs open (Escombe 2007); early progression ${pr.earlyProgressionRate.value}/yr, late reactivation ${pr.lateReactivationRate.value}/yr (Ragonnet 2022); dormant infection at the start ${pct(pr.initialLatentPrevalence.value)} (fitted to NYC Health borough reports); treatment completion ${pct(pr.treatmentCompletion.value)} (NYC Health 2025); travel over ${pr.travelFarMinutes.value} min: OR ${pr.travelDelayOR.value} for delayed diagnosis (Liu 2026), OR ${pr.travelStopOR.value} for stopping treatment (McNabb 2024), OR ${pr.travelReferralOR.value} for finishing a referral (Campbell 2025); preventive treatment completed ${pct(pr.tptCompletion9H.value)} with 9H, ${pct(pr.tptCompletion3HP.value)} with 3HP (Stennis 2016), ${pct(pr.tptCompletion3HPVideo.value)} with video-observed 3HP (Lam 2018); relapse ${pct(pr.relapseAfterCompletion.value)} vs ${pct(pr.relapseAfterIncomplete.value)} after complete vs incomplete treatment (Menzies 2009). The neighborhood layout, room sizes, the subway, the shelter and the yearly testing uptake are assumptions.`,
    P,
    fy,
    WIDTH - 2 * P,
    18,
  )
  g.fillStyle = t.text3
  g.font = `400 13px ${SANS}`
  g.fillText(
    'Illustrative neighborhood, not calibrated to any real community: not a forecast, not medical advice. All sources: docs/PARAMETERS.md.',
    P,
    Math.max(after + 6, HEIGHT - 22),
  )
  return true
}

/** Renders the figure and downloads it. Returns false where canvas is unavailable (e.g. tests). */
export function downloadComparisonPng(input: ExportInput, filename = 'breathing-room-comparison.png'): boolean {
  const canvas = document.createElement('canvas')
  if (!drawComparison(canvas, input)) return false
  canvas.toBlob((blob) => {
    if (!blob) return
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }, 'image/png')
  return true
}
