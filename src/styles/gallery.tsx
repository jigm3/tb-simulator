import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '../index.css'
import '../App.css'
import '../components/ui.css'
import '../components/LiveStats.css'
import '../components/Comparison.css'
import './fonts.css'
import './gallery.css'
import { ST, type StateCode } from '../model/abm.ts'
import { StateGlyph, stateColor } from '../components/StateGlyph.tsx'
import { STYLES, styleCss, type Mode, type StylePitch } from './registry.ts'

// One stylesheet per style, scoped to its specimens. The page itself keeps the default style.
const sheet = document.createElement('style')
sheet.id = 'style-pitch-gallery'
sheet.textContent = STYLES.map((s) => styleCss(s, `[data-style-card='${s.name}']`)).join('\n')
document.head.appendChild(sheet)

const LEGEND: { state: StateCode; label: string }[] = [
  { state: ST.L, label: 'Latent infection' },
  { state: ST.I, label: 'Active TB' },
  { state: ST.T, label: 'On treatment' },
  { state: ST.R, label: 'Recovered' },
]

// Illustrative bar heights only: the specimen shows colour and shape, not model results.
const BARS: { state: StateCode; v: number }[] = [
  { state: ST.L, v: 0.8 },
  { state: ST.I, v: 0.35 },
  { state: ST.T, v: 0.55 },
  { state: ST.R, v: 0.65 },
]

function MiniChart() {
  const w = 220
  const h = 90
  const bw = 34
  const gap = (w - bw * BARS.length) / (BARS.length + 1)
  return (
    <svg viewBox={`0 0 ${w} ${h + 2}`} className="specimen-chart" role="img" aria-label="Sample bars in the four data colours">
      <line x1={0} x2={w} y1={h} y2={h} stroke="var(--border-strong)" strokeWidth={1} />
      {BARS.map((b, i) => {
        const bh = b.v * (h - 6)
        return (
          <rect
            key={b.state}
            x={gap + i * (bw + gap)}
            y={h - bh}
            width={bw}
            height={bh}
            rx={3}
            fill={stateColor(b.state)}
          />
        )
      })}
    </svg>
  )
}

function Specimen({ s, mode }: { s: StylePitch; mode: Mode }) {
  return (
    <div className="specimen" data-style-card={s.name} data-mode={mode}>
      <p className="specimen-mode">{mode === 'dark' ? 'Dark' : 'Light'}</p>
      <div className="brand">
        <h3 className="specimen-title">Breathing Room</h3>
        <p className="tagline">How TB spreads through one illustrative city block</p>
      </div>
      <div className="counters specimen-counters">
        <div className="counter">
          <p className="counter-label">People infected</p>
          <p className="counter-value">14</p>
        </div>
        <div className="counter">
          <p className="counter-label">TB cases</p>
          <p className="counter-value">3</p>
        </div>
      </div>
      <div className="card specimen-card">
        <p className="eyebrow">Compare plans</p>
        <MiniChart />
        <ul className="specimen-legend">
          {LEGEND.map((l) => (
            <li key={l.state}>
              <StateGlyph state={l.state} size={14} />
              {l.label}
            </li>
          ))}
        </ul>
        <p className="specimen-text">
          Body text, <span className="specimen-muted">secondary text</span> and a <a href={`../?style=${s.name}`}>link</a>.
        </p>
        <div className="specimen-buttons">
          <button type="button" className="primary-button">Run simulations</button>
          <button type="button" className="ghost-button">Reset</button>
        </div>
      </div>
    </div>
  )
}

function Gallery() {
  return (
    <main className="gallery">
      <header className="gallery-header">
        <p className="eyebrow">Design pitches</p>
        <h1>Seven ways Breathing Room could look</h1>
        <p>
          Each pitch changes only the look. The model, text and controls stay the same, and the default style is
          unchanged. Open any pitch in the full simulator, or add <code>?style=&lt;name&gt;</code> to the address. Every
          pitch has a dark and a light mode, meets WCAG AA contrast for text, and uses data colours that stay apart
          under red-green colour blindness.
        </p>
        <p>
          <a href="../">Open the simulator in its default style</a>
        </p>
      </header>
      {STYLES.map((s, i) => (
        <section key={s.name} className="pitch" aria-labelledby={`pitch-${s.name}`}>
          <div className="pitch-intro">
            <h2 id={`pitch-${s.name}`}>
              <span className="pitch-num">{i + 1}.</span> {s.title}
            </h2>
            <p>{s.concept}</p>
            <p>
              <a className="pitch-open" href={`../?style=${s.name}`}>
                Open the simulator as “{s.title}”
              </a>{' '}
              <code>?style={s.name}</code>
            </p>
          </div>
          <div className="pitch-specimens">
            <Specimen s={s} mode="dark" />
            <Specimen s={s} mode="light" />
          </div>
        </section>
      ))}
    </main>
  )
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Gallery />
  </StrictMode>,
)
