import { type InfectiousnessKey, INFECTIOUSNESS, INFECTIOUSNESS_KEYS } from '../model/scenario.ts'
import { Segmented } from './ui.tsx'

interface Props {
  value: InfectiousnessKey
  onChange: (k: InfectiousnessKey) => void
}

/**
 * A scenario setting, not a lever: it describes the disease, so it changes the baseline
 * and the plan alike. Kept apart from “Your plan” for that reason.
 */
export function InfectiousnessPicker({ value, onChange }: Props) {
  const o = INFECTIOUSNESS[value]
  return (
    <fieldset className="group infectiousness">
      <legend>The disease · not part of your plan</legend>
      <Segmented
        label="How infectious TB cases are"
        value={value}
        options={INFECTIOUSNESS_KEYS.map((k) => ({ value: k, label: INFECTIOUSNESS[k].label }))}
        onChange={onChange}
      />
      <p className="control-hint">
        {o.q} infectious doses (quanta) breathed out per hour by each untreated case. {o.basis}{' '}
        <a href={o.url} target="_blank" rel="noreferrer">
          Source
        </a>
        . Changes the baseline and your plan alike.
      </p>
    </fieldset>
  )
}
