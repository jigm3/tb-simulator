import { PARAMS } from './params.ts'

/** Preventive treatment regimens for latent TB infection that NYC Health chest centers offer. */
export type Regimen = '9H' | '3HP' | '4R'
export const REGIMENS: Regimen[] = ['9H', '3HP', '4R']
export const REGIMEN_LABEL: Record<Regimen, string> = {
  '9H': '9 months of daily isoniazid (9H)',
  '3HP': '3 months of weekly isoniazid and rifapentine (3HP)',
  '4R': '4 months of daily rifampin (4R)',
}

/**
 * The levers a user can pull. Each mirrors a real NYC Health program; the sources for
 * their effects are in params.ts. Both the compartmental model and the agent-based
 * model read these.
 */
export interface Controls {
  /** The neighborhood chest center is open. Closed: residents travel to the next one. */
  chestCenterOpen: boolean
  /** Video directly observed therapy for everyone on TB treatment, instead of in-person visits. */
  vdot: boolean
  /** Contact investigation: the contacts of each diagnosed case are evaluated. */
  contactInvestigation: boolean
  /** Share of named contacts who are fully evaluated. */
  contactEvaluated: number
  /** Latent TB testing offered to every resident once a year. */
  ltbiTesting: boolean
  /** Regimen used for preventive treatment (contacts and testing). */
  regimen: Regimen
  /** Chest X-ray screening of everyone in the shelter. */
  shelterScreening: boolean
  shelterScreeningIntervalDays: number
  /**
   * Mean days from becoming infectious to diagnosis through ordinary care-seeking,
   * averaged over the neighborhood with the chest center open. Residents who live far
   * from care wait longer.
   */
  diagnosisDelayDays: number
  /**
   * Share of people on TB treatment who complete it, averaged over the neighborhood with
   * the chest center open and in-person observation. Residents far from care finish less often.
   */
  adherence: number
}

export const DEFAULT_CONTROLS: Controls = {
  chestCenterOpen: true,
  vdot: false,
  contactInvestigation: false,
  contactEvaluated: PARAMS.contactEvaluatedShare.value,
  ltbiTesting: false,
  regimen: '3HP',
  shelterScreening: false,
  shelterScreeningIntervalDays: 180,
  diagnosisDelayDays: PARAMS.diagnosisDelayDays.value,
  adherence: PARAMS.treatmentCompletion.value,
}

/** Bounds used by the UI sliders and by input validation. */
export const CONTROL_BOUNDS = {
  contactEvaluated: [0.3, 1],
  shelterScreeningIntervalDays: [30, 365],
  diagnosisDelayDays: [14, 180],
  adherence: [0.5, 0.94],
} as const

/** Completion of preventive treatment for a regimen. */
export function regimenCompletion(p: Record<string, number>, r: Regimen): number {
  return r === '9H' ? p.tptCompletion9H : r === '3HP' ? p.tptCompletion3HP : p.tptCompletion4R
}

/** Death share on treatment is fixed by the reported outcome mix; the rest of the non-completers stop early. */
export function treatmentOutcomeShares(adherence: number): {
  complete: number
  death: number
  incomplete: number
} {
  const death = PARAMS.treatmentDeathShare.value
  const complete = Math.min(adherence, 1 - death)
  const incomplete = Math.max(0, 1 - complete - death)
  return { complete, death, incomplete }
}
