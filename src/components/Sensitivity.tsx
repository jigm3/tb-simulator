import { useRef, useState } from 'react'
import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'
import type { Tornado } from '../model/sensitivity.ts'
import { simClient } from '../sim/simClient.ts'
import { useWidth } from '../lib/useWidth.ts'
import { AssumptionBadge } from './ui.tsx'
import { type InfectiousnessKey, DEFAULT_INFECTIOUSNESS } from '../model/scenario.ts'
import './Sensitivity.css'

const SEEDS = 30

const fmtVal = (v: number) => {
  if (v === 0) return '0'
  const a = Math.abs(v)
  if (a >= 100) return String(Math.round(v))
  if (a >= 1) return String(+v.toFixed(2))
  if (a >= 0.01) return String(+v.toFixed(3))
  return v.toExponential(1)
}
const fmtCases = (v: number) => (v < 0 ? `−${Math.abs(v).toFixed(1)}` : v.toFixed(1))

export function takeawayTornado(t: Tornado): string {
  if (!t.rows.length) return 'No parameter changed the result.'
  const top = t.rows[0]
  return `Cases averted depend most on ${top.label.charAt(0).toLowerCase()}${top.label.slice(1)}.`
}

export function Sensitivity({
  plan,
  infectiousness = DEFAULT_INFECTIOUSNESS,
  seeds = SEEDS,
}: {
  plan: Controls
  infectiousness?: InfectiousnessKey
  seeds?: number
}) {
  const [result, setResult] = useState<Tornado | null>(null)
  const [ranFor, setRanFor] = useState<{ plan: Controls; infectiousness: InfectiousnessKey } | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const isBaseline = JSON.stringify(plan) === JSON.stringify(DEFAULT_CONTROLS)
  const running = progress !== null
  const stale = ranFor !== null && JSON.stringify(ranFor) !== JSON.stringify({ plan, infectiousness })

  const run = () => {
    const snapshot = { plan, infectiousness }
    setProgress(0)
    simClient
      .tornado(snapshot.plan, seeds, (done, total) => setProgress(done / total), snapshot.infectiousness)
      .then((t) => {
        setResult(t)
        setRanFor(snapshot)
        setProgress(null)
      })
  }

  return (
    <section className="sensitivity" aria-labelledby="sens-title" id="sensitivity">
      <header className="section-head">
        <p className="eyebrow">Sensitivity analysis</p>
        <h2 id="sens-title">Which uncertain numbers matter most?</h2>
        <p className="section-lede">
          Every parameter comes with a plausible range. Here each one is moved to the low and then the high end of its range, one at a time,
          and your plan is re-tested on {seeds} paired runs. Long bars mean the answer leans heavily on that number.
        </p>
      </header>
      <div className="cmp-actions">
        <button type="button" className="primary-button" onClick={run} disabled={running || isBaseline}>
          {running ? 'Running…' : result ? 'Run the analysis again' : 'Run the sensitivity analysis'}
        </button>
        {running && (
          <div className="progress" role="progressbar" aria-label="Sensitivity analysis progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((progress ?? 0) * 100)}>
            <span style={{ width: `${(progress ?? 0) * 100}%` }} />
            <em>{Math.round((progress ?? 0) * 100)}%</em>
          </div>
        )}
        {!running && isBaseline && <p className="stale">Change some levers in “Your plan” first: with no plan there is nothing to avert.</p>}
        {!running && !isBaseline && !result && <p className="stale">Takes about 20–30 seconds, in the background.</p>}
        {!running && stale && <p className="stale">Your plan or the infectiousness setting has changed since this analysis was run.</p>}
      </div>
      {result && <TornadoChart t={result} />}
    </section>
  )
}

function TornadoChart({ t }: { t: Tornado }) {
  const box = useRef<HTMLDivElement>(null)
  const W = Math.max(260, useWidth(box, 900))
  const narrow = W < 640
  const labelW = narrow ? 0 : Math.min(340, W * 0.36)
  const rowH = narrow ? 70 : 40
  const top = 34
  const plotL = labelW + (narrow ? 8 : 16)
  const plotR = W - 96
  const all = [t.central, ...t.rows.flatMap((r) => [r.atLow, r.atHigh])]
  let lo = Math.min(0, ...all)
  let hi = Math.max(...all)
  const pad = (hi - lo) * 0.06 || 1
  lo -= lo < 0 ? pad : 0
  hi += pad
  const X = (v: number) => plotL + ((v - lo) / (hi - lo)) * (plotR - plotL)
  const H = top + t.rows.length * rowH + 30
  const title = takeawayTornado(t)

  return (
    <figure className="tornado card">
      <figcaption>
        <span className="chart-title">{title}</span>
        <span className="chart-sub">
          Mean TB cases averted over five years ({t.seeds} paired runs per bar end). Centre line: all parameters at their central values ({fmtCases(t.central)}).
          Differences smaller than about {Math.max(1, Math.round(2 * t.se))} cases are within run-to-run noise.
        </span>
      </figcaption>
      <div className="tornado-legend" aria-hidden="true">
        <span>
          <i className="sw-low" /> Low end of range
        </span>
        <span>
          <i className="sw-high" /> High end of range
        </span>
      </div>
      <div ref={box} className="tornado-plot">
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title} See the table below for every value.`}>
          {!narrow && <line x1={X(t.central)} x2={X(t.central)} y1={top - 10} y2={H - 26} className="tornado-centre" />}
          <text x={X(t.central)} y={top - 16} textAnchor="middle" className="tick">
            {fmtCases(t.central)}
          </text>
          {lo < 0 && <line x1={X(0)} x2={X(0)} y1={top - 6} y2={H - 26} className="tornado-zero" />}
          {t.rows.map((r, i) => {
            const y = top + i * rowH + (narrow ? 40 : 8)
            const bh = 16
            const seg = (v: number, cls: string) => {
              const a = Math.min(X(v), X(t.central))
              const w = Math.max(2, Math.abs(X(v) - X(t.central)))
              return <rect x={a} y={y} width={w} height={bh} rx={3} className={cls} />
            }
            const lowFirst = Math.abs(r.atLow - t.central) >= Math.abs(r.atHigh - t.central)
            return (
              <g key={r.key}>
                <title>{`${r.label}: ${fmtVal(r.lowValue)} → ${fmtCases(r.atLow)} averted; ${fmtVal(r.highValue)} → ${fmtCases(r.atHigh)} averted`}</title>
                {narrow ? (
                  <>
                    <foreignObject x={0} y={y - 38} width={W - 4} height={36}>
                      <div className="row-label-html is-narrow">
                        {r.assumption && <AssumptionBadge />} {r.label}
                      </div>
                    </foreignObject>
                    <line x1={X(t.central)} x2={X(t.central)} y1={y - 3} y2={y + bh + 3} className="tornado-centre" />
                  </>
                ) : (
                  <foreignObject x={0} y={y - 6} width={labelW} height={rowH}>
                    <div className="row-label-html">
                      {r.label} {r.assumption && <AssumptionBadge />}
                    </div>
                  </foreignObject>
                )}
                {lowFirst ? (
                  <>
                    {seg(r.atLow, 'bar-low')}
                    {seg(r.atHigh, 'bar-high')}
                  </>
                ) : (
                  <>
                    {seg(r.atHigh, 'bar-high')}
                    {seg(r.atLow, 'bar-low')}
                  </>
                )}
                <text x={X(Math.max(r.atLow, r.atHigh, t.central)) + 6} y={y + bh / 2} dominantBaseline="middle" className="end-value">
                  {fmtCases(Math.min(r.atLow, r.atHigh))} to {fmtCases(Math.max(r.atLow, r.atHigh))}
                </text>
              </g>
            )
          })}
          <text x={plotL} y={H - 6} className="tick">
            {fmtCases(lo)}
          </text>
          <text x={plotR} y={H - 6} className="tick" textAnchor="end">
            {fmtCases(hi)} cases averted
          </text>
        </svg>
      </div>
      <details className="ex-details">
        <summary>Show as table</summary>
        <div className="table-scroll">
          <table className="param-table">
            <thead>
              <tr>
                <th scope="col">Parameter</th>
                <th scope="col">Low end</th>
                <th scope="col">Cases averted</th>
                <th scope="col">High end</th>
                <th scope="col">Cases averted</th>
              </tr>
            </thead>
            <tbody>
              {t.rows.map((r) => (
                <tr key={r.key}>
                  <th scope="row">
                    {r.label} {r.assumption && <AssumptionBadge />}
                  </th>
                  <td className="num">
                    {fmtVal(r.lowValue)} <span className="unit">{r.unit}</span>
                  </td>
                  <td className="num">{fmtCases(r.atLow)}</td>
                  <td className="num">
                    {fmtVal(r.highValue)} <span className="unit">{r.unit}</span>
                  </td>
                  <td className="num">{fmtCases(r.atHigh)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <p className="chart-note">
        The ten parameters shown were picked by a quick screen of every parameter with the compartmental model; the
        bars themselves come from the agent-based model behind the comparison above. Analysis took {(t.ms / 1000).toFixed(0)} s.
      </p>
    </figure>
  )
}
