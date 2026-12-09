import { useMemo, useRef, useState } from 'react'
import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'
import type { BatchSummary, Summary } from '../sim/batch.ts'
import { simClient } from '../sim/simClient.ts'
import { useWidth } from '../lib/useWidth.ts'
import { downloadComparisonPng } from '../lib/exportPng.ts'
import { fmt1, headlineStats, negligible, pct0, signed, takeaway } from '../lib/framing.ts'
import { type InfectiousnessKey, DEFAULT_INFECTIOUSNESS, INFECTIOUSNESS } from '../model/scenario.ts'
import './Comparison.css'

const RUNS = 100
const DAYS = 5 * 365

interface Props {
  plan: Controls
  /** How infectious TB cases are; applies to baseline and plan alike */
  infectiousness?: InfectiousnessKey
  /** Runs per scenario (100 in the app; fewer in tests) */
  runs?: number
}

const fmtRange = (s: Summary) => `${signed(Math.round(s.p05))} to ${signed(Math.round(s.p95))}`

/** Human-readable list of what differs between the plan and the baseline. */
export function describeChanges(plan: Controls): { lever: string; baseline: string; plan: string }[] {
  const b = DEFAULT_CONTROLS
  const pct = (v: number) => `${Math.round(v * 100)}%`
  const rows: { lever: string; baseline: string; plan: string }[] = []
  if (plan.diagnosisDelayDays !== b.diagnosisDelayDays)
    rows.push({ lever: 'Diagnosis delay', baseline: `${b.diagnosisDelayDays} days`, plan: `${plan.diagnosisDelayDays} days` })
  if (!plan.chestCenterOpen) rows.push({ lever: 'Neighborhood chest center', baseline: 'Open', plan: 'Closed' })
  if (plan.vdot) rows.push({ lever: 'Treatment observation', baseline: 'In person', plan: 'Video (VDOT)' })
  if (plan.adherence !== b.adherence) rows.push({ lever: 'Patients who finish treatment', baseline: pct(b.adherence), plan: pct(plan.adherence) })
  if (plan.contactInvestigation)
    rows.push({ lever: 'Contact investigation', baseline: 'None', plan: `${pct(plan.contactEvaluated)} of contacts evaluated` })
  if (plan.shelterScreening)
    rows.push({ lever: 'Shelter screening', baseline: 'None', plan: `Chest X-ray every ${plan.shelterScreeningIntervalDays} days` })
  if (plan.ltbiTesting) rows.push({ lever: 'Testing for TB infection', baseline: 'None', plan: 'A quarter of residents a year' })
  if ((plan.ltbiTesting || plan.contactInvestigation) && plan.regimen !== b.regimen)
    rows.push({ lever: 'Preventive regimen', baseline: b.regimen, plan: plan.regimen })
  return rows
}

export { takeaway }

/** Plain description of the scenario's infectiousness, for captions and the PNG. */
export function describeInfectiousness(key: InfectiousnessKey): string {
  const o = INFECTIOUSNESS[key]
  return `How infectious TB cases are: ${o.label.toLowerCase()}, ${o.q} quanta/h per untreated case (Escombe 2008), the same in both scenarios.`
}

export function Comparison({ plan, infectiousness = DEFAULT_INFECTIOUSNESS, runs = RUNS }: Props) {
  const [summary, setSummary] = useState<BatchSummary | null>(null)
  const [ranFor, setRanFor] = useState<{ plan: Controls; infectiousness: InfectiousnessKey } | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const running = progress !== null
  const changes = describeChanges(plan)
  const stale = summary && ranFor && JSON.stringify(ranFor) !== JSON.stringify({ plan, infectiousness })

  const run = () => {
    const snapshot = { plan, infectiousness }
    setProgress(0)
    simClient
      .batch(snapshot.plan, runs, DAYS, (done, total) => setProgress(done / total), snapshot.infectiousness)
      .then((s) => {
        setSummary(s)
        setRanFor(snapshot)
        setProgress(null)
      })
  }

  return (
    <section className="comparison" aria-labelledby="cmp-title" id="compare">
      <header className="section-head">
        <p className="eyebrow">Scenario comparison</p>
        <h2 id="cmp-title">Baseline vs your plan</h2>
        <p className="section-lede">
          One run can be lucky or unlucky. Here the neighborhood is simulated {runs} times without any changes and {runs} times with your plan,
          using the same {runs} random seeds, so the difference comes from the plan rather than chance.
        </p>
      </header>

      <div className="cmp-actions">
        <button type="button" className="primary-button" onClick={run} disabled={running}>
          {running ? 'Running…' : summary ? 'Run the comparison again' : `Run ${runs} + ${runs} simulations`}
        </button>
        {running && (
          <div className="progress" role="progressbar" aria-label="Simulations finished" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round((progress ?? 0) * 100)}>
            <span style={{ width: `${(progress ?? 0) * 100}%` }} />
            <em>{Math.round((progress ?? 0) * runs * 2)} of {runs * 2} runs</em>
          </div>
        )}
        {!running && summary && ranFor && (
          <button
            type="button"
            className="ghost-button"
            onClick={() =>
              downloadComparisonPng({
                summary,
                title: takeaway(summary),
                changes: describeChanges(ranFor.plan),
                scenario: describeInfectiousness(ranFor.infectiousness),
                q: INFECTIOUSNESS[ranFor.infectiousness].q,
              })
            }
          >
            Download as PNG
          </button>
        )}
        {!running && stale && <p className="stale">Your plan or the infectiousness setting has changed since this comparison was run.</p>}
        {!running && !summary && changes.length === 0 && <p className="stale">Tip: change some levers in “Your plan” first.</p>}
      </div>

      {summary && ranFor && (
        <div className={`cmp-results${running ? ' is-dim' : ''}`}>
          <div className="cmp-hero">
            <p className="hero-label">Your plan against the baseline, over {summary.runs} paired runs</p>
            {negligible(summary) ? (
              <p className="hero-none">Little difference</p>
            ) : (
              <ul className="headline-stats">
                {headlineStats(summary).map((h, i) => (
                  <li key={h.label} className={i === 0 ? 'is-lead' : undefined}>
                    <p className="hs-value">{h.value}</p>
                    <p className="hs-label">{h.label}</p>
                    <p className="hs-detail">{h.detail}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="cmp-facts">
            <dl className="hero-facts">
              <div>
                <dt>Cases averted per outbreak</dt>
                <dd>
                  {fmt1(summary.averted.mean)}{' '}
                  <span>
                    avg · 90% of runs: {fmtRange(summary.averted)}. A negative number is a run where chance gave the plan more cases.
                  </span>
                </dd>
              </div>
              <div>
                <dt>TB cases, baseline</dt>
                <dd>
                  {fmt1(summary.casesBaseline.mean)} <span>avg · median {Math.round(summary.casesBaseline.p50)} · 90%: {fmtRange(summary.casesBaseline)}</span>
                </dd>
              </div>
              <div>
                <dt>TB cases, your plan</dt>
                <dd>
                  {fmt1(summary.casesPlan.mean)} <span>avg · median {Math.round(summary.casesPlan.p50)} · 90%: {fmtRange(summary.casesPlan)}</span>
                </dd>
              </div>
              <div>
                <dt>Runs where TB spread beyond the first case</dt>
                <dd>
                  {pct0(summary.spreadBaseline)} <span>→ {pct0(summary.spreadPlan)}</span>
                </dd>
              </div>
              <div>
                <dt>Reinfection events (secondary)</dt>
                <dd>
                  {fmt1(summary.reinfectionsBaseline.mean)} <span>→ {fmt1(summary.reinfectionsPlan.mean)} avg. Infections of people who already carried TB infection; not in the people-infected count above.</span>
                </dd>
              </div>
              <div>
                <dt>TB deaths per outbreak</dt>
                <dd>
                  {summary.deathsBaseline.mean.toFixed(2)} <span>→ {summary.deathsPlan.mean.toFixed(2)}</span>
                </dd>
              </div>
            </dl>
          </div>
          <div className="cmp-chart card">
            <BandChart summary={summary} />
          </div>
          <div className="cmp-table card">
            <h3>What changed</h3>
            {describeChanges(ranFor.plan).length ? (
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Lever</th>
                    <th scope="col">Baseline</th>
                    <th scope="col">Your plan</th>
                  </tr>
                </thead>
                <tbody>
                  {describeChanges(ranFor.plan).map((r) => (
                    <tr key={r.lever}>
                      <th scope="row">{r.lever}</th>
                      <td>{r.baseline}</td>
                      <td>{r.plan}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="muted">Nothing: the plan was the same as the baseline, so the two scenarios are identical.</p>
            )}
            <p className="muted small">{describeInfectiousness(ranFor.infectiousness)}</p>
            <p className="muted small">
              {summary.runs * 2} simulations in {(summary.ms / 1000).toFixed(1)} s, in a background worker.
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

const M = { l: 30, r: 78, t: 12, b: 26 }

/** Whole-number y ticks: 0, a middle step and the top. */
function niceMax(m: number): number {
  if (m <= 4) return 4
  const step = m <= 10 ? 2 : m <= 40 ? 10 : m <= 100 ? 20 : 50
  return Math.ceil(m / step) * step
}

function BandChart({ summary }: { summary: BatchSummary }) {
  const [hover, setHover] = useState<number | null>(null)
  const ref = useRef<SVGSVGElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const VW = Math.max(300, useWidth(box, 640))
  const VH = VW < 520 ? 220 : 280
  const { baseline, plan } = summary
  const days = summary.days
  const yMax = useMemo(() => {
    return niceMax(Math.max(...baseline.cum.p95, ...plan.cum.p95, 2))
  }, [baseline, plan])
  const x = (d: number) => M.l + (d / days) * (VW - M.l - M.r)
  const y = (v: number) => VH - M.b - (v / yMax) * (VH - M.t - M.b)
  const line = (ds: number[], vs: number[]) => ds.map((d, i) => `${i ? 'L' : 'M'}${x(d).toFixed(1)},${y(vs[i]).toFixed(1)}`).join('')
  const band = (ds: number[], lo: number[], hi: number[]) =>
    `${line(ds, hi)}${[...ds].reverse().map((d, i) => `L${x(d).toFixed(1)},${y(lo[lo.length - 1 - i]).toFixed(1)}`).join('')}Z`
  const ds = baseline.cum.days
  const last = ds.length - 1
  const ticks = yMax % 2 === 0 ? [0, yMax / 2, yMax] : [0, yMax]
  const k = hover

  const title = takeaway(summary)

  // End labels: keep them apart
  let yb = y(baseline.cum.p50[last])
  let yp = y(plan.cum.p50[last])
  if (Math.abs(yb - yp) < 14) {
    const mid = (yb + yp) / 2
    if (yb >= yp) {
      yb = mid + 7
      yp = mid - 7
    } else {
      yb = mid - 7
      yp = mid + 7
    }
  }

  return (
    <figure className="band-chart">
      <figcaption>
        <span className="chart-title">{title}</span>
        <span className="chart-sub">Cumulative TB cases, counting the first case (line = median run, shaded band = middle 90% of runs)</span>
      </figcaption>
      <div className="epi-legend" aria-hidden="true">
        <span>
          <i style={{ background: 'var(--cmp-base)' }} /> Baseline
        </span>
        <span>
          <i style={{ background: 'var(--cmp-plan)' }} /> Your plan
        </span>
      </div>
      <div className="epi-plot" ref={box}>
        <svg
          ref={ref}
          width={VW}
          height={VH}
          viewBox={`0 0 ${VW} ${VH}`}
          role="img"
          aria-label={`${title} Median cumulative cases after five years: baseline ${baseline.cum.p50[last]}, plan ${plan.cum.p50[last]}.`}
          onPointerMove={(e) => {
            const r = ref.current!.getBoundingClientRect()
            const vx = ((e.clientX - r.left) / r.width) * VW
            const d = ((vx - M.l) / (VW - M.l - M.r)) * days
            const idx = Math.min(last, Math.round(d / (ds[1] - ds[0])))
            setHover(idx >= 0 && idx <= last ? idx : null)
          }}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((v) => (
            <g key={v}>
              <line x1={M.l} x2={VW - M.r} y1={y(v)} y2={y(v)} className="grid" />
              <text x={M.l - 6} y={y(v)} className="tick" textAnchor="end" dominantBaseline="middle">
                {Number.isInteger(v) ? v : v.toFixed(1)}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((yr) => (
            <text key={yr} x={x(Math.min(days, yr * 365))} y={VH - 8} className="tick" textAnchor={yr === 0 ? 'start' : 'middle'}>
              {yr === 0 ? 'Start' : VW < 520 ? `Y${yr}` : `Year ${yr}`}
            </text>
          ))}
          <path d={band(ds, baseline.cum.p05, baseline.cum.p95)} fill="var(--cmp-base)" fillOpacity={0.12} />
          <path d={band(ds, plan.cum.p05, plan.cum.p95)} fill="var(--cmp-plan)" fillOpacity={0.14} />
          <path d={line(ds, baseline.cum.p50)} className="series-line" stroke="var(--cmp-base)" />
          <path d={line(ds, plan.cum.p50)} className="series-line" stroke="var(--cmp-plan)" />
          <path d={line(ds, baseline.cum.mean)} className="mean-line" stroke="var(--cmp-base)" />
          <path d={line(ds, plan.cum.mean)} className="mean-line" stroke="var(--cmp-plan)" />
          <text x={VW - M.r + 8} y={yb} className="end-label" dominantBaseline="middle">
            Baseline
          </text>
          <text x={VW - M.r + 8} y={yp} className="end-label" dominantBaseline="middle">
            Your plan
          </text>
          {k !== null && <line x1={x(ds[k])} x2={x(ds[k])} y1={M.t} y2={VH - M.b} className="crosshair" />}
        </svg>
        {k !== null && (
          <div className="epi-tip" style={{ left: `${(x(ds[k]) / VW) * 100}%` }} role="status">
            <p className="tip-day">Day {ds[k]}</p>
            <p>
              <b>{Math.round(baseline.cum.p50[k])}</b> <span className="key" style={{ background: 'var(--cmp-base)' }} /> baseline median (90%: {Math.round(baseline.cum.p05[k])}–
              {Math.round(baseline.cum.p95[k])}, mean {baseline.cum.mean[k].toFixed(1)})
            </p>
            <p>
              <b>{Math.round(plan.cum.p50[k])}</b> <span className="key" style={{ background: 'var(--cmp-plan)' }} /> plan median (90%: {Math.round(plan.cum.p05[k])}–{Math.round(plan.cum.p95[k])},
              mean {plan.cum.mean[k].toFixed(1)})
            </p>
          </div>
        )}
      </div>
      <p className="chart-note">
        Thin lines show the average, which sits above the median because a few runs grow into large outbreaks while most stay small. Medians move in whole cases, so small effects show up first in the average and the upper band.
      </p>
    </figure>
  )
}
