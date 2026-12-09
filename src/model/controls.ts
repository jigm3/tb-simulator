import { PARAMS } from './params.ts'

/** The levers a user can pull. Both the ODE and the agent-based model read these. */
export interface Controls {
  /** Periodic door-to-door screening campaign of the whole town. */
  screeningEnabled: boolean
  screeningIntervalDays: number
  screeningMethod: 'symptom' | 'cxr'
  /** Preventive treatment offered to the contacts of each diagnosed case. */
  tptEnabled: boolean
  /** Share of traced contacts who start preventive treatment. */
  tptCoverage: number
  /** Share of starters who complete it. */
  tptCompletion: number
  /**
   * Share of people on TB treatment who complete it (the rest die or stop early), averaged
   * over the town. Households far from the clinic or facing catastrophic costs finish less often.
   */
  adherence: number
  /** Share of nights home windows are open. */
  nightWindowsOpenShare: number
  /**
   * Mean days from becoming infectious to diagnosis through ordinary care-seeking, averaged
   * over the town. Households far from the clinic or facing catastrophic costs wait longer.
   */
  diagnosisDelayDays: number
  /** Cash support for everyone on TB treatment. */
  cashSupport: boolean
  /** Community health workers visit the hamlets 10 km or more from the clinic. */
  outreach: boolean
}

export const DEFAULT_CONTROLS: Controls = {
  screeningEnabled: false,
  screeningIntervalDays: 180,
  screeningMethod: 'symptom',
  tptEnabled: false,
  tptCoverage: 0.8,
  tptCompletion: PARAMS.tptCompletion.value,
  adherence: PARAMS.treatmentSuccess.value,
  nightWindowsOpenShare: PARAMS.nightWindowsOpenShare.value,
  diagnosisDelayDays: PARAMS.diagnosisDelayDays.value,
  cashSupport: false,
  outreach: false,
}

/** Bounds used by the UI sliders and by input validation. */
export const CONTROL_BOUNDS = {
  screeningIntervalDays: [30, 365],
  tptCoverage: [0, 1],
  tptCompletion: [0.3, 1],
  adherence: [0.5, 0.97],
  nightWindowsOpenShare: [0, 1],
  diagnosisDelayDays: [14, 180],
} as const

/** Death share on treatment is fixed by the sourced outcome mix; the rest of the non-completers stop early. */
export function treatmentOutcomeShares(adherence: number): {
  complete: number
  death: number
  incomplete: number
} {
  const death = (1 - PARAMS.treatmentSuccess.value) * PARAMS.deathShareOfUnsuccessful.value
  const complete = Math.min(adherence, 1 - death)
  const incomplete = Math.max(0, 1 - complete - death)
  return { complete, death, incomplete }
}
