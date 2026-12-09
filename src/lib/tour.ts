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

const ALL_PROGRAMS: Controls = {
  ...DEFAULT_CONTROLS,
  vdot: true,
  contactInvestigation: true,
  contactEvaluated: 0.85,
  ltbiTesting: true,
  shelterScreening: true,
  shelterScreeningIntervalDays: 90,
}

/** Preset scenarios, each set on the same run so the differences come from the plan. */
export const TOUR: TourStop[] = [
  {
    title: 'One case, no extra programs',
    body:
      'An illustrative New York neighborhood of about 2,000 adults. One resident has infectious TB that has not been diagnosed. About 1 in 12 residents already carries a dormant infection from long ago, as the citywide model suggests for the boroughs with the highest rates. Watch the apartments at night, the subway at rush hour and the shelter day room: people share the same air for hours.',
    plan: DEFAULT_CONTROLS,
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'The chest center closes',
    body:
      'The neighborhood chest center shuts, so everyone travels about 40 minutes further to the next one. Studies link travel of more than 30 minutes to longer delays before seeking care and to more people stopping treatment. Look at the table under "Travel to care": everyone now counts as far from care.',
    plan: { ...DEFAULT_CONTROLS, chestCenterOpen: false },
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'Video DOT and contact investigation',
    body:
      'Treatment is observed by video instead of in person, which removes the trip to the chest center, and the contacts of every case are evaluated: household or dormitory, workmates and staff. Contacts with active TB start treatment; those with a dormant infection are offered the 3-month weekly regimen (3HP).',
    plan: { ...DEFAULT_CONTROLS, vdot: true, contactInvestigation: true },
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'Test for dormant TB, screen the shelter',
    body:
      'A quarter of residents are tested for TB infection each year (an assumption), and the shelter is screened by chest X-ray every 3 months. Many dormant infections are cleared, but each one had only a small yearly chance of turning into disease, so cases fall slowly. This is why programs that test for TB infection count the infections they treat as well as the cases.',
    plan: { ...DEFAULT_CONTROLS, ltbiTesting: true, shelterScreening: true, shelterScreeningIntervalDays: 90 },
    infectiousness: 'typical',
    day: 0,
  },
  {
    title: 'If the TB is very infectious',
    body:
      'Every program on, but now every case is as infectious as the average HIV-positive TB patient on a hospital ward in Lima (Escombe 2008), about 6 times the typical figure. Without extra programs, the neighborhood now often has a real outbreak. The same plan stops far more cases here, which is why the comparison below reports the share of cases prevented and the chance of a large outbreak, not only a count.',
    plan: ALL_PROGRAMS,
    infectiousness: 'veryHigh',
    day: 0,
  },
]
