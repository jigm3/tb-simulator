import { ST, type StateCode } from '../model/abm.ts'

const VAR: Record<number, string> = {
  [ST.S]: 'var(--c-s)',
  [ST.E]: 'var(--c-l)',
  [ST.L]: 'var(--c-l)',
  [ST.I]: 'var(--c-i)',
  [ST.T]: 'var(--c-t)',
  [ST.R]: 'var(--c-r)',
  [ST.D]: 'var(--c-d)',
}

export const stateColor = (s: StateCode) => VAR[s]

/** The same shape cues as the campus dots, so colour is never the only signal. */
export function StateGlyph({ state, size = 12 }: { state: StateCode; size?: number }) {
  const c = VAR[state]
  const h = size / 2
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="state-glyph" aria-hidden="true">
      {state === ST.S && <circle cx={h} cy={h} r={h * 0.55} fill={c} />}
      {state === ST.E && (
        <>
          <circle cx={h} cy={h} r={h * 0.5} fill={c} />
          <circle cx={h} cy={h} r={h * 0.85} fill="none" stroke={c} strokeWidth={1} />
        </>
      )}
      {state === ST.L && <circle cx={h} cy={h} r={h * 0.6} fill={c} />}
      {state === ST.I && (
        <>
          <circle cx={h} cy={h} r={h * 0.58} fill={c} />
          <circle cx={h} cy={h} r={h * 0.92} fill="none" stroke={c} strokeWidth={1} strokeDasharray="1.4 1.4" />
        </>
      )}
      {state === ST.T && <circle cx={h} cy={h} r={h * 0.55} fill="none" stroke={c} strokeWidth={h * 0.5} />}
      {state === ST.R && <circle cx={h} cy={h} r={h * 0.6} fill="none" stroke={c} strokeWidth={1.6} />}
      {state === ST.D && <path d={`M${h * 0.4} ${h}h${h * 1.2}`} stroke={c} strokeWidth={1.5} />}
    </svg>
  )
}
