import { useMemo, useRef, useState } from 'react'
import { type AbmResult, ST } from '../model/abm.ts'
import { formatDay } from '../lib/playback.ts'
import './EpiCurve.css'

interface Props {
  plan: AbmResult
  baseline: AbmResult
  day: number
  isBaseline: boolean
}

const VW = 360
const VH = 170
const M = { l: 28, r: 10, t: 10, b: 22 }
const STEP = 3 // sample every 3 days

function niceMax(v: number): number {
  if (v <= 4) return 4
  if (v <= 6) return 6
  if (v <= 10) return 10
  return Math.ceil(v / 5) * 5
}

/** Live stacked area of people ill with TB: undiagnosed active (bottom) and on treatment (top). */
export function EpiCurve({ plan, baseline, day, isBaseline }: Props) {
  const [hover, setHover] = useState<number | null>(null)
  const [showTable, setShowTable] = useState(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const days = plan.days
  const I = plan.counts[ST.I]
  const T = plan.counts[ST.T]
  const bI = baseline.counts[ST.I]
  const bT = baseline.counts[ST.T]

  const yMax = useMemo(() => {
    let m = 0
    for (let d = 0; d <= days; d++) m = Math.max(m, I[d] + T[d], bI[d] + bT[d])
    return niceMax(m)
  }, [I, T, bI, bT, days])

  const x = (d: number) => M.l + (d / days) * (VW - M.l - M.r)
  const y = (v: number) => VH - M.b - (v / yMax) * (VH - M.t - M.b)

  const paths = useMemo(() => {
    const pts: number[] = []
    for (let d = 0; d <= days; d += STEP) pts.push(d)
    if (pts[pts.length - 1] !== days) pts.push(days)
    // step-like sampling: max within the window so short spikes are not lost
    const maxIn = (arr: Int16Array, arr2: Int16Array | null, d: number) => {
      let m = 0
      for (let k = d; k < Math.min(days + 1, d + STEP); k++) m = Math.max(m, arr[k] + (arr2 ? arr2[k] : 0))
      return m
    }
    const lowerTop = pts.map((d) => [x(d), y(maxIn(I, null, d))] as const)
    const upperTop = pts.map((d) => [x(d), y(Math.max(maxIn(I, T, d), maxIn(I, null, d)))] as const)
    const base = pts.map((d) => [x(d), y(maxIn(bI, bT, d))] as const)
    const line = (ps: readonly (readonly [number, number])[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')
    const area = (top: readonly (readonly [number, number])[], bottom: readonly (readonly [number, number])[] | null) => {
      const b = bottom ? [...bottom].reverse() : [[top[top.length - 1][0], y(0)] as const, [top[0][0], y(0)] as const]
      return `${line(top)}${b.map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join('')}Z`
    }
    return {
      iArea: area(lowerTop, null),
      tArea: area(upperTop, lowerTop),
      iLine: line(lowerTop),
      tLine: line(upperTop),
      base: line(base),
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [I, T, bI, bT, days, yMax])

  // Takeaway title, using only what has happened so far
  const title = useMemo(() => {
    if (day <= 0)
      return `${I[0] === 1 ? 'One person already has' : `${I[0]} people already have`} undiagnosed TB. Press play to see what follows.`
    let peak = 0
    let peakDay = 0
    let bPeak = 0
    for (let d = 0; d <= day; d++) {
      const v = I[d] + T[d]
      if (v > peak) {
        peak = v
        peakDay = d
      }
      bPeak = Math.max(bPeak, bI[d] + bT[d])
    }
    const now = I[day] + T[day]
    let s: string
    if (peak <= 1 && now === 0) s = 'So far the only case has been treated and no one else has fallen ill.'
    else if (peak <= 1) s = 'So far only one person at a time has been ill with TB.'
    else if (day >= days) s = `Over five years, at most ${peak} people were ill with TB at once, in ${formatDay(peakDay).toLowerCase()}.`
    else s = `At worst so far, ${peak} people were ill with TB at once, in ${formatDay(peakDay).toLowerCase()}.`
    if (!isBaseline) s += ` Baseline, same run: ${bPeak}.`
    return s
  }, [day, days, I, T, bI, bT, isBaseline])

  const yTicks = [0, yMax / 2, yMax].map((v) => Math.round(v))
  const clipW = x(Math.max(0, Math.min(day, days))) - M.l
  const hd = hover !== null ? Math.min(hover, day) : null

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const vx = ((e.clientX - rect.left) / rect.width) * VW
    const d = Math.round(((vx - M.l) / (VW - M.l - M.r)) * days)
    setHover(d >= 0 && d <= day ? d : d > day && day > 0 ? day : null)
  }

  return (
    <figure className="epi">
      <figcaption className="epi-title">{title}</figcaption>
      <div className="epi-legend" aria-hidden="true">
        <span>
          <i style={{ background: 'var(--c-i)' }} /> Active TB, not yet diagnosed
        </span>
        <span>
          <i style={{ background: 'var(--c-t)' }} /> On treatment
        </span>
        {!isBaseline && (
          <span>
            <i className="line" /> Baseline, same run
          </span>
        )}
      </div>
      <div className="epi-plot">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${VW} ${VH}`}
          role="img"
          aria-label={`People ill with TB over five years. ${title}`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          <defs>
            <clipPath id="epi-clip">
              <rect x={M.l} y={0} width={Math.max(0, clipW) + 0.5} height={VH} />
            </clipPath>
          </defs>
          {yTicks.map((v) => (
            <g key={v}>
              <line x1={M.l} x2={VW - M.r} y1={y(v)} y2={y(v)} className="grid" />
              <text x={M.l - 6} y={y(v)} className="tick" textAnchor="end" dominantBaseline="middle">
                {v}
              </text>
            </g>
          ))}
          {[0, 1, 2, 3, 4, 5].map((yr) => (
            <text key={yr} x={x(Math.min(days, yr * 365))} y={VH - 6} className="tick" textAnchor={yr === 0 ? 'start' : yr === 5 ? 'end' : 'middle'}>
              {yr === 0 ? 'Start' : `Yr ${yr}`}
            </text>
          ))}
          <g clipPath="url(#epi-clip)">
            <path d={paths.iArea} fill="var(--c-i)" fillOpacity={0.28} />
            <path d={paths.tArea} fill="var(--c-t)" fillOpacity={0.22} />
            <path d={paths.iLine} className="series-line" stroke="var(--c-i)" />
            <path d={paths.tLine} className="series-line" stroke="var(--c-t)" />
            {!isBaseline && <path d={paths.base} className="baseline-line" />}
          </g>
          <line x1={x(day)} x2={x(day)} y1={M.t} y2={VH - M.b} className="now-line" />
          {hd !== null && <line x1={x(hd)} x2={x(hd)} y1={M.t} y2={VH - M.b} className="crosshair" />}
        </svg>
        {hd !== null && (
          <div className="epi-tip" style={{ left: `${(x(hd) / VW) * 100}%` }} role="status">
            <p className="tip-day">
              Day {hd} · {formatDay(hd)}
            </p>
            <p>
              <b>{I[hd]}</b> <span className="key" style={{ background: 'var(--c-i)' }} /> active, undiagnosed
            </p>
            <p>
              <b>{T[hd]}</b> <span className="key" style={{ background: 'var(--c-t)' }} /> on treatment
            </p>
            {!isBaseline && (
              <p>
                <b>{bI[hd] + bT[hd]}</b> <span className="key base" /> ill in baseline
              </p>
            )}
          </div>
        )}
      </div>
      <button type="button" className="text-button table-toggle" onClick={() => setShowTable((v) => !v)} aria-expanded={showTable}>
        {showTable ? 'Hide table' : 'Show as table'}
      </button>
      {showTable && <YearTable plan={plan} baseline={baseline} upto={day} isBaseline={isBaseline} />}
    </figure>
  )
}

function YearTable({ plan, baseline, upto, isBaseline }: { plan: AbmResult; baseline: AbmResult; upto: number; isBaseline: boolean }) {
  const rows = [1, 2, 3, 4, 5].map((yr) => {
    const from = (yr - 1) * 365 + 1
    const to = Math.min(yr * 365, upto)
    let newCases = 0
    let bNew = 0
    let peak = 0
    for (let d = from; d <= to; d++) {
      newCases += plan.newActive[d]
      bNew += baseline.newActive[d]
      peak = Math.max(peak, plan.counts[ST.I][d] + plan.counts[ST.T][d])
    }
    return { yr, newCases, bNew, peak, reached: upto >= from }
  })
  return (
    <table className="data-table">
      <caption className="visually-hidden">New TB cases by year</caption>
      <thead>
        <tr>
          <th scope="col">Year</th>
          <th scope="col">New cases</th>
          {!isBaseline && <th scope="col">Baseline</th>}
          <th scope="col">Most ill at once</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.yr}>
            <th scope="row">{r.yr}</th>
            <td>{r.reached ? r.newCases : '–'}</td>
            {!isBaseline && <td>{r.reached ? r.bNew : '–'}</td>}
            <td>{r.reached ? r.peak : '–'}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
