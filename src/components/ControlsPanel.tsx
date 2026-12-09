import {
  CONTROL_BOUNDS,
  type Controls,
  DEFAULT_CONTROLS,
  REGIMENS,
  type Regimen,
  regimenCompletion,
  treatmentOutcomeShares,
} from '../model/controls.ts'
import { accessByArea } from '../model/access.ts'
import { defaultParamValues, PARAMS } from '../model/params.ts'
import { CLOSURE_EXTRA_MINUTES } from '../model/setting.ts'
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
const P = PARAMS

/** Share who finish the chosen preventive regimen, with video observation for 3HP when VDOT is on. */
function tptFinish(c: Controls): number {
  return c.regimen === '3HP' && c.vdot ? P.tptCompletion3HPVideo.value : regimenCompletion(defaultParamValues() as unknown as Record<string, number>, c.regimen)
}

export function ControlsPanel({ controls: c, onChange }: Props) {
  const set = <K extends keyof Controls>(k: K, v: Controls[K]) => onChange({ ...c, [k]: v })
  const outcome = treatmentOutcomeShares(c.adherence)
  const changed = JSON.stringify(c) !== JSON.stringify(DEFAULT_CONTROLS)
  const B = CONTROL_BOUNDS
  const access = useMemo(() => accessByArea(defaultParamValues(), c), [c])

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
        <legend>Travel to care</legend>
        <Toggle
          label="Neighborhood chest center open"
          checked={c.chestCenterOpen}
          onChange={(v) => set('chestCenterOpen', v)}
          description={`NYC Health runs TB clinics called chest centers, free to patients; there were nine at the start of 2009 and three in 2025. Closed here means everyone travels about ${CLOSURE_EXTRA_MINUTES} minutes further, by subway, to the next one.`}
        />
        <table className="access-table">
          <caption>With this plan, for someone with TB</caption>
          <thead>
            <tr>
              <th scope="col">Lives</th>
              <th scope="col">Travel, one way</th>
              <th scope="col">Waits for diagnosis</th>
              <th scope="col">Stops treatment early</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Chest center side of the expressway</th>
              <td>{Math.round(access.near.minutes)} min</td>
              <td>{Math.round(access.near.delayDays)} days</td>
              <td>{pctOne(access.near.incomplete)}</td>
            </tr>
            <tr>
              <th scope="row">Across the expressway</th>
              <td>{Math.round(access.far.minutes)} min</td>
              <td>{Math.round(access.far.delayDays)} days</td>
              <td>{pctOne(access.far.incomplete)}</td>
            </tr>
          </tbody>
        </table>
        <p className="control-hint">
          Travel of more than {P.travelFarMinutes.value} minutes raised the odds of a long delay before seeking care by {P.travelDelayOR.value} times in a review
          of studies (Liu 2026), and long distances raised the odds of stopping treatment by {P.travelStopOR.value} times in a South African cohort
          treated for drug-resistant TB (McNabb 2024). No New York study measured either; travel times on this map are illustrative.
        </p>
        <Toggle
          label="Video directly observed therapy (VDOT)"
          checked={c.vdot}
          onChange={(v) => set('vdot', v)}
          description="Patients take their medicine on a video call instead of visiting the chest center or waiting for a worker. In New York, completion with VDOT was similar to in-person observation (96% vs 97%, Chuck 2016); here it removes the effect of travel on stopping treatment."
        />
        <Slider
          label="Patients who finish treatment"
          value={c.adherence}
          baseline={DEFAULT_CONTROLS.adherence}
          {...range(B.adherence, 0.01)}
          format={pct}
          onChange={(v) => set('adherence', v)}
          hint={`Neighborhood average with the chest center open and in-person observation. NYC reported ${pct(P.treatmentCompletion.value)} completing treatment in 2024 and ${pct(P.treatmentDeathShare.value)} dying. Stopping early raises relapse risk from ${pct(P.relapseAfterCompletion.value)} to about ${pct(P.relapseAfterIncomplete.value)}. Here ${pct(outcome.incomplete)} stop early on average.`}
        />
      </fieldset>

      <fieldset className="group">
        <legend>Find cases sooner</legend>
        <Slider
          label="Diagnosis delay"
          value={c.diagnosisDelayDays}
          baseline={DEFAULT_CONTROLS.diagnosisDelayDays}
          {...range(B.diagnosisDelayDays, 1)}
          format={days}
          onChange={(v) => set('diagnosisDelayDays', v)}
          hint="Neighborhood average, from first symptoms to starting treatment, with the chest center open. A global review found a mean of 88 days; no New York figure was found. People far from care wait longer."
        />
        <Toggle
          label="Contact investigation"
          checked={c.contactInvestigation}
          onChange={(v) => set('contactInvestigation', v)}
          description="When someone is diagnosed, the health department evaluates the people they live, sleep and work with. Contacts with active TB start treatment; those with TB infection are offered preventive treatment."
        />
        <Slider
          label="Contacts evaluated"
          value={c.contactEvaluated}
          baseline={DEFAULT_CONTROLS.contactEvaluated}
          {...range(B.contactEvaluated, 0.01)}
          format={pct}
          disabled={!c.contactInvestigation}
          onChange={(v) => set('contactEvaluated', v)}
          hint={`NYC evaluated ${pct(P.contactEvaluatedShare.value)} of eligible contacts in 2024 and 79–86% in 2008–2018. Contacts far from care complete evaluation less often.`}
        />
        <Toggle
          label="Shelter screening"
          checked={c.shelterScreening}
          onChange={(v) => set('shelterScreening', v)}
          description={`Chest X-rays for everyone in the shelter at regular intervals. Finds about ${pct(P.screenSensitivityCXR.value)} of people with active TB at each round (Cochrane review, 2022).`}
        />
        <Slider
          label="Every"
          value={c.shelterScreeningIntervalDays}
          {...range(B.shelterScreeningIntervalDays, 5)}
          format={days}
          disabled={!c.shelterScreening}
          onChange={(v) => set('shelterScreeningIntervalDays', v)}
        />
      </fieldset>

      <fieldset className="group">
        <legend>Treat TB infection</legend>
        <Toggle
          label="Test residents for TB infection"
          checked={c.ltbiTesting}
          onChange={(v) => set('ltbiTesting', v)}
          assumption
          description={`A quarter of residents get a blood test each year (an assumption). Positive results are referred for evaluation; in Boston ${pct(P.ltbiReferralCompletion.value)} completed the referral, fewer when the clinic was far (Campbell 2025).`}
        />
        <Segmented
          label="Preventive regimen"
          value={c.regimen}
          options={REGIMENS.map((r) => ({ value: r, label: r }))}
          onChange={(v) => set('regimen', v as Regimen)}
        />
        <p className="control-hint">
          Used for contacts and for people found by testing. With this plan about {pct(tptFinish(c))} finish it (NYC chest centers: 34% for 9 months of
          isoniazid, 65% for 3HP, 88% for 3HP by video; Stennis 2016, Lam 2018). Finishing lowers the chance of developing TB by about {pct(P.tptEfficacy.value)}.
        </p>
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
