import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'
import type { InfectiousnessKey } from '../model/scenario.ts'

export interface TourStop {
  title: string
  /** What to look at; plain language, no numbers that depend on the run */
  body: string
  /** What the plan is set to at this stop */
  plan: Controls
  /** How infectious TB cases are at this stop (applies to the baseline too) */
  infectiousness: InfectiousnessKey
  /** Where the timeline jumps to (days) */
  day: number
}

const FIND_SOONER: Controls = {
  ...DEFAULT_CONTROLS,
  screeningEnabled: true,
  screeningMethod: 'cxr',
  screeningIntervalDays: 90,
  diagnosisDelayDays: 30,
  tptEnabled: true,
}

/** Preset scenarios, each set on the same run so the differences come from the plan. */
export const TOUR: TourStop[] = [
  {
    title: 'No extra measures',
    body:
      'A small town of 600 adults. A few people already have TB that has not been diagnosed, as national surveys find in many countries. Ordinary care-seeking takes about three months on average, longer for families far from the clinic, and windows stay shut at night. Watch the homes at night: households share the same air for hours.',
    plan: DEFAULT_CONTROLS,
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'Find cases sooner',
    body:
      'Door-to-door chest X-ray screening every 3 months, faster diagnosis (30 days on average), and preventive treatment offered to the household and workmates of each case. Infectious people spend less time sharing air, and the people they did infect are protected before they fall ill.',
    plan: FIND_SOONER,
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'Reach the far hamlets',
    body:
      'Hill Farms and Far Valley are 12 and 19 km from the clinic. People there wait longer to be diagnosed and stop treatment early far more often (about 1 in 5, against 1 in 30 in town, close to what a study in Ethiopia measured). This plan adds cash support for everyone on treatment and community health workers in the hamlets. Look at the table under "Reach and cost of care": it changes who finishes treatment much more than the number of cases.',
    plan: { ...DEFAULT_CONTROLS, cashSupport: true, outreach: true },
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'Fresher air at home',
    body:
      'Nothing about diagnosis changes. Home windows are open on most nights, so a household shares less of the same air. Home sizes and window habits here are assumptions, so treat the size of this effect with care.',
    plan: { ...DEFAULT_CONTROLS, nightWindowsOpenShare: 0.8 },
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'If the TB is very infectious',
    body:
      'Back to finding cases sooner, but now every case is as infectious as untreated HIV-positive patients on a hospital ward in Lima (Escombe 2008), about 6 times the typical figure. Without extra measures, the town now often has a real outbreak. The same plan stops far more cases here, which is why the comparison below reports the share of cases prevented and the chance of a large outbreak, not only a count.',
    plan: FIND_SOONER,
    infectiousness: 'veryHigh',
    day: 0,
  },
]
