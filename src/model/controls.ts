import { PARAMS } from './params.ts'

/** The levers a user can pull. Both the ODE and the agent-based model read these. */
export interface Controls {
  /** Periodic screening campaign of the whole school. */
  screeningEnabled: boolean
  screeningIntervalDays: number
  screeningMethod: 'symptom' | 'cxr'
  /** Preventive treatment offered to the contacts of each diagnosed case. */
  tptEnabled: boolean
  /** Share of traced contacts who start preventive treatment. */
  tptCoverage: number
  /** Share of starters who complete it. */
  tptCompletion: number
  /** Share of people on TB treatment who complete it (the rest die or stop early). */
  adherence: number
  /** Share of nights the dorm windows are open. */
  nightWindowsOpenShare: number
  /** Students per dorm bedroom. */
  studentsPerBedroom: number
  /** Days from becoming infectious to diagnosis through ordinary care-seeking. */
  diagnosisDelayDays: number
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
  studentsPerBedroom: PARAMS.studentsPerBedroom.value,
  diagnosisDelayDays: PARAMS.diagnosisDelayDays.value,
}

/** Bounds used by the UI sliders and by input validation. */
export const CONTROL_BOUNDS = {
  screeningIntervalDays: [30, 365],
  tptCoverage: [0, 1],
  tptCompletion: [0.3, 1],
  adherence: [0.5, 0.97],
  nightWindowsOpenShare: [0, 1],
  studentsPerBedroom: [2, 12],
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
