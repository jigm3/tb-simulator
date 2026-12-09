import { type AbmResult, ST, type StateCode } from '../model/abm.ts'
import { StateGlyph } from './StateGlyph.tsx'
import './LiveStats.css'

interface Props {
  plan: AbmResult
  baseline: AbmResult
  day: number
  isBaseline: boolean
}

/** People who have developed active TB by `day`, counting anyone who started the run with it. */
export function casesSoFar(r: AbmResult, day: number): number {
  let n = r.counts[ST.I][0]
  for (let d = 1; d <= day; d++) n += r.newActive[d]
  return n
}

export function Counters({ plan, baseline, day, isBaseline }: Props) {
  const active = plan.counts[ST.I][day]
  const treat = plan.counts[ST.T][day]
  const planCases = casesSoFar(plan, day)
  const baseCases = casesSoFar(baseline, day)
  const averted = baseCases - planCases
  return (
    <div className="counters" aria-live="polite">
      <Counter label="Active TB, not yet diagnosed" value={active} state={ST.I} />
      <Counter label="On treatment" value={treat} state={ST.T} />
      <div className="counter counter-averted">
        <p className="counter-label">Cases averted so far</p>
        <p className="counter-value">{isBaseline ? '–' : averted}</p>
        <p className="counter-note">
          {isBaseline
            ? 'Change the plan to compare with the baseline.'
            : `${planCases} ${planCases === 1 ? 'case' : 'cases'} with your plan vs ${baseCases} in the baseline, same run. See the 100-run comparison below for the range.`}
        </p>
      </div>
    </div>
  )
}

function Counter({ label, value, state }: { label: string; value: number; state: StateCode }) {
  return (
    <div className="counter">
      <p className="counter-label">
        <StateGlyph state={state} /> {label}
      </p>
      <p className="counter-value">{value}</p>
    </div>
  )
}

const SEGMENTS: { key: string; label: string; states: StateCode[]; glyph: StateCode }[] = [
  { key: 's', label: 'Never infected', states: [ST.S], glyph: ST.S },
  { key: 'l', label: 'Latent infection', states: [ST.E, ST.L], glyph: ST.L },
  { key: 'i', label: 'Active TB', states: [ST.I], glyph: ST.I },
  { key: 't', label: 'On treatment', states: [ST.T], glyph: ST.T },
  { key: 'r', label: 'Recovered or cleared', states: [ST.R], glyph: ST.R },
  { key: 'd', label: 'Died', states: [ST.D], glyph: ST.D },
]

const COLOR: Record<string, string> = {
  s: 'var(--c-s)',
  l: 'var(--c-l)',
  i: 'var(--c-i)',
  t: 'var(--c-t)',
  r: 'var(--c-r)',
  d: 'var(--c-d)',
}

/** everyone in the neighborhood today, by state. Doubles as the legend for the map's dots. */
export function PopulationBar({ result, day }: { result: AbmResult; day: number }) {
  const total = result.agents.length
  const segs = SEGMENTS.map((s) => ({ ...s, n: s.states.reduce<number>((a, st) => a + result.counts[st][day], 0) }))
  const early = result.counts[ST.E][day]
  return (
    <div className="popbar">
      <div className="popbar-bar" role="img" aria-label={segs.map((s) => `${s.label}: ${s.n}`).join(', ')}>
        {segs
          .filter((s) => s.n > 0)
          .map((s) => (
            <span key={s.key} style={{ flexGrow: s.n, background: COLOR[s.key] }} title={`${s.label}: ${s.n}`} />
          ))}
      </div>
      <ul className="popbar-legend">
        {segs.map((s) => (
          <li key={s.key}>
            <StateGlyph state={s.glyph} />
            <span className="lg-label">{s.label}</span>
            <span className="lg-n">{s.n}</span>
          </li>
        ))}
      </ul>
      <p className="popbar-note">
        <StateGlyph state={ST.E} /> A ring around an amber dot marks a recent infection ({early} now), which carries the highest risk of becoming active.
        Everyone: {total} people.
      </p>
    </div>
  )
}
