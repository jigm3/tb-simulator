import { CONTROL_BOUNDS, type Controls, DEFAULT_CONTROLS, treatmentOutcomeShares } from '../model/controls.ts'
import { accessByDistance } from '../model/access.ts'
import { defaultParamValues, PARAMS } from '../model/params.ts'
import { buildTown, FAR_KM } from '../model/setting.ts'
import { useMemo, useState } from 'react'
import { Segmented, Slider, Toggle } from './ui.tsx'
import './ControlsPanel.css'

interface Props {
  controls: Controls
  onChange: (c: Controls) => void
}

const pct = (v: number) => `${Math.round(v * 100)}%`
const days = (v: number) => `${Math.round(v)} days`
const pctOne = (v: number) => `${v < 0.1 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`

export function ControlsPanel({ controls: c, onChange }: Props) {
  const set = <K extends keyof Controls>(k: K, v: Controls[K]) => onChange({ ...c, [k]: v })
  const sens = c.screeningMethod === 'cxr' ? PARAMS.screenSensitivityCXR.value : PARAMS.screenSensitivitySymptom.value
  const outcome = treatmentOutcomeShares(c.adherence)
  const changed = JSON.stringify(c) !== JSON.stringify(DEFAULT_CONTROLS)
  const B = CONTROL_BOUNDS
  const access = useMemo(() => accessByDistance(defaultParamValues(), c, buildTown().households), [c])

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
          hint="Town average, from becoming infectious to starting treatment. A review of studies found a mean of 88 days. People far from the clinic or facing high costs wait longer."
        />
        <Toggle
          label="Screening campaigns"
          checked={c.screeningEnabled}
          onChange={(v) => set('screeningEnabled', v)}
          description="Door-to-door checks of everyone in town, the far hamlets included, at regular intervals."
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
          description="When someone is diagnosed, offer the people they live and work with a short course of preventive medicine."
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
          hint={`Town average. Stopping early raises relapse risk from ${pct(PARAMS.relapseAfterCompletion.value)} to about ${pct(PARAMS.relapseAfterIncomplete.value)}. Across town, ${pct(outcome.incomplete)} stop early and ${pct(outcome.death)} die during treatment.`}
        />
      </fieldset>

      <fieldset className="group">
        <legend>Reach and cost of care</legend>
        <Toggle
          label="Cash support during treatment"
          checked={c.cashSupport}
          onChange={(v) => set('cashSupport', v)}
          description="Regular cash payments to everyone on TB treatment. In a review of trials, cash raised the odds of treatment success by about 1.8 times (Richterman 2018)."
        />
        <Toggle
          label="Outreach to the far hamlets"
          checked={c.outreach}
          onChange={(v) => set('outreach', v)}
          assumption
          description={`Community health workers visit households ${FAR_KM} km or more from the clinic. Assumed to remove half of the extra delay and drop-out that distance causes; no study measured this directly.`}
        />
        <table className="access-table">
          <caption>With this plan, for someone with TB</caption>
          <thead>
            <tr>
              <th scope="col">Lives</th>
              <th scope="col">Waits for diagnosis</th>
              <th scope="col">Stops treatment early</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Under {FAR_KM} km from the clinic</th>
              <td>{Math.round(access.near.delayDays)} days</td>
              <td>{pctOne(access.near.incomplete)}</td>
            </tr>
            <tr>
              <th scope="row">{FAR_KM} km or more away</th>
              <td>{Math.round(access.far.delayDays)} days</td>
              <td>{pctOne(access.far.incomplete)}</td>
            </tr>
          </tbody>
        </table>
        <p className="control-hint">
          Averages over households with and without catastrophic costs. Distance and cost effects come from studies in Asia, Ethiopia and Peru
          (Cai 2015, Watumo 2022, Wingfield 2014). These levers change who finishes treatment more than how many people fall ill: over five years,
          only a few people in a town this size are on treatment.
        </p>
      </fieldset>

      <fieldset className="group">
        <legend>Fresh air at home</legend>
        <Slider
          label="Nights with windows open"
          value={c.nightWindowsOpenShare}
          baseline={DEFAULT_CONTROLS.nightWindowsOpenShare}
          {...range(B.nightWindowsOpenShare, 0.05)}
          format={pct}
          assumption
          onChange={(v) => set('nightWindowsOpenShare', v)}
          hint="Households share the same air all night. Open windows gave about 28 air changes an hour in a study of naturally ventilated rooms, against 1.6 with them shut. Home sizes are illustrative."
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
