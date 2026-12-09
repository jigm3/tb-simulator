import { type ReactNode, useId } from 'react'
import './ui.css'

/** Small pill shown next to any value that rests on an assumption rather than a source. */
export function AssumptionBadge({ title }: { title?: string }) {
  return (
    <span className="badge badge-assumption" title={title ?? 'This value is an assumption, not taken from a source. See the parameter table.'}>
      assumption
    </span>
  )
}

export function SourceLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="source-link" href={href} target="_blank" rel="noreferrer">
      {children}
    </a>
  )
}

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (v: number) => void
  format: (v: number) => string
  hint?: ReactNode
  disabled?: boolean
  assumption?: boolean
  /** Baseline value, drawn as a small tick so changes are visible at a glance. */
  baseline?: number
}

export function Slider({ label, value, min, max, step, onChange, format, hint, disabled, assumption, baseline }: SliderProps) {
  const id = useId()
  const pct = ((value - min) / (max - min)) * 100
  const basePct = baseline === undefined ? null : ((baseline - min) / (max - min)) * 100
  return (
    <div className={`control slider${disabled ? ' is-disabled' : ''}`}>
      <div className="control-row">
        <label htmlFor={id} className="control-label">
          {label}
          {assumption && <AssumptionBadge />}
        </label>
        <output htmlFor={id} className="control-value">
          {format(value)}
        </output>
      </div>
      <div className="range-wrap" style={{ ['--pct' as string]: `${pct}%` }}>
        {basePct !== null && <span className="range-baseline" style={{ left: `${basePct}%` }} aria-hidden="true" />}
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          aria-valuetext={format(value)}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>
      {hint && <p className="control-hint">{hint}</p>}
    </div>
  )
}

interface ToggleProps {
  label: string
  checked: boolean
  onChange: (v: boolean) => void
  description?: ReactNode
  assumption?: boolean
}

export function Toggle({ label, checked, onChange, description, assumption }: ToggleProps) {
  const id = useId()
  return (
    <div className="control toggle">
      <div className="control-row">
        <label htmlFor={id} className="control-label">
          {label}
          {assumption && <AssumptionBadge />}
        </label>
        <button
          id={id}
          type="button"
          role="switch"
          aria-checked={checked}
          className={`switch${checked ? ' is-on' : ''}`}
          onClick={() => onChange(!checked)}
        >
          <span className="switch-thumb" />
        </button>
      </div>
      {description && <p className="control-hint">{description}</p>}
    </div>
  )
}

interface SegmentedProps<T extends string> {
  label: string
  value: T
  options: { value: T; label: string }[]
  onChange: (v: T) => void
  disabled?: boolean
}

export function Segmented<T extends string>({ label, value, options, onChange, disabled }: SegmentedProps<T>) {
  return (
    <div className={`control segmented-wrap${disabled ? ' is-disabled' : ''}`}>
      <span className="control-label" id={`${label}-seg`}>
        {label}
      </span>
      <div className="segmented" role="radiogroup" aria-labelledby={`${label}-seg`}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={o.value === value}
            disabled={disabled}
            className={o.value === value ? 'is-active' : ''}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}
