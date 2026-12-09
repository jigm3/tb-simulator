import { CONTROL_BOUNDS, type Controls, DEFAULT_CONTROLS, treatmentOutcomeShares } from '../model/controls.ts'
import { PARAMS } from '../model/params.ts'
import { useState } from 'react'
import { Segmented, Slider, Toggle } from './ui.tsx'
import './ControlsPanel.css'

interface Props {
  controls: Controls
  onChange: (c: Controls) => void
}

const pct = (v: number) => `${Math.round(v * 100)}%`
const days = (v: number) => `${Math.round(v)} days`

export function ControlsPanel({ controls: c, onChange }: Props) {
  const set = <K extends keyof Controls>(k: K, v: Controls[K]) => onChange({ ...c, [k]: v })
  const sens = c.screeningMethod === 'cxr' ? PARAMS.screenSensitivityCXR.value : PARAMS.screenSensitivitySymptom.value
  const outcome = treatmentOutcomeShares(c.adherence)
  const changed = JSON.stringify(c) !== JSON.stringify(DEFAULT_CONTROLS)
  const B = CONTROL_BOUNDS

  return (
    <section className="controls-panel" aria-labelledby="controls-title">
      <header className="panel-head">
        <h2 id="controls-title">Your plan</h2>
        <div className="panel-actions">
          <CopyLinkButton />
          <button type="button" className="text-button" onClick={() => onChange(DEFAULT_CONTROLS)} disabled={!changed}>
            Reset to baseline
          </button>
        </div>
      </header>

      <fieldset className="group">
        <legend>Find cases sooner</legend>
        <Slider
          label="Diagnosis delay"
          value={c.diagnosisDelayDays}
          baseline={DEFAULT_CONTROLS.diagnosisDelayDays}
          {...range(B.diagnosisDelayDays, 1)}
          format={days}
          onChange={(v) => set('diagnosisDelayDays', v)}
          hint="Average time from becoming infectious to starting treatment. A review of studies found a mean of 88 days."
        />
        <Toggle
          label="Screening campaigns"
          checked={c.screeningEnabled}
          onChange={(v) => set('screeningEnabled', v)}
          description="Check everyone at school at regular intervals."
        />
        <Slider
          label="Every"
          value={c.screeningIntervalDays}
          {...range(B.screeningIntervalDays, 5)}
          format={days}
          disabled={!c.screeningEnabled}
          onChange={(v) => set('screeningIntervalDays', v)}
        />
        <Segmented
          label="Method"
          value={c.screeningMethod}
          disabled={!c.screeningEnabled}
          options={[
            { value: 'symptom', label: 'Symptom questions' },
            { value: 'cxr', label: 'Chest X-ray' },
          ]}
          onChange={(v) => set('screeningMethod', v)}
        />
        <p className="control-hint">
          Finds about {pct(sens)} of people with active TB at each round (Cochrane review, 2022).
        </p>
      </fieldset>

      <fieldset className="group">
        <legend>Protect contacts</legend>
        <Toggle
          label="Preventive treatment for contacts"
          checked={c.tptEnabled}
          onChange={(v) => set('tptEnabled', v)}
          description="When someone is diagnosed, offer their roommates and classmates a short course of preventive medicine."
        />
        <Slider
          label="Contacts who start it"
          value={c.tptCoverage}
          {...range(B.tptCoverage, 0.05)}
          format={pct}
          disabled={!c.tptEnabled}
          onChange={(v) => set('tptCoverage', v)}
        />
        <Slider
          label="Starters who finish it"
          value={c.tptCompletion}
          baseline={DEFAULT_CONTROLS.tptCompletion}
          {...range(B.tptCompletion, 0.01)}
          format={pct}
          disabled={!c.tptEnabled}
          onChange={(v) => set('tptCompletion', v)}
          hint={`82% finished a 3-month course in a large trial. Finishing clears about ${pct(PARAMS.tptEfficacy.value)} of latent infections.`}
        />
      </fieldset>

      <fieldset className="group">
        <legend>Support treatment</legend>
        <Slider
          label="Patients who finish treatment"
          value={c.adherence}
          baseline={DEFAULT_CONTROLS.adherence}
          {...range(B.adherence, 0.01)}
          format={pct}
          onChange={(v) => set('adherence', v)}
          hint={`Stopping early raises relapse risk from ${pct(PARAMS.relapseAfterCompletion.value)} to about ${pct(PARAMS.relapseAfterIncomplete.value)}. Here, ${pct(outcome.incomplete)} stop early and ${pct(outcome.death)} die during treatment.`}
        />
      </fieldset>

      <fieldset className="group">
        <legend>Air and space in the dorms</legend>
        <Slider
          label="Nights with windows open"
          value={c.nightWindowsOpenShare}
          baseline={DEFAULT_CONTROLS.nightWindowsOpenShare}
          {...range(B.nightWindowsOpenShare, 0.05)}
          format={pct}
          assumption
          onChange={(v) => set('nightWindowsOpenShare', v)}
          hint="Open windows gave about 28 air changes an hour in a study of naturally ventilated rooms, against 1.6 with them shut. Room sizes are illustrative."
        />
        <Slider
          label="Students per bedroom"
          value={c.studentsPerBedroom}
          baseline={DEFAULT_CONTROLS.studentsPerBedroom}
          {...range(B.studentsPerBedroom, 1)}
          format={(v) => `${v}`}
          assumption
          onChange={(v) => set('studentsPerBedroom', v)}
          hint="More students sharing the same air means more people exposed when one becomes sick."
        />
      </fieldset>
    </section>
  )
}

function range(b: readonly [number, number], step: number) {
  return { min: b[0], max: b[1], step }
}

/** Copies the current address, which App keeps in step with the plan. */
function CopyLinkButton() {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setState('copied')
    } catch {
      setState('failed')
    }
    window.setTimeout(() => setState('idle'), 2200)
  }
  return (
    <button type="button" className="text-button" onClick={copy} aria-live="polite">
      {state === 'copied' ? 'Link copied' : state === 'failed' ? 'Copy the address bar' : 'Copy link to this plan'}
    </button>
  )
}
