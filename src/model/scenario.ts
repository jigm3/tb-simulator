import { type ParamValues, SOURCES, defaultParamValues } from './params.ts'

/**
 * How infectious TB cases are in a scenario. This is a property of the disease in the
 * neighborhood, not something the plan can change, so it applies to the baseline and the plan alike.
 * Every value is a quanta-per-hour figure reported by Escombe et al. 2008.
 */
export type InfectiousnessKey = 'typical' | 'high' | 'veryHigh'

export interface InfectiousnessOption {
  key: InfectiousnessKey
  /** Quanta per hour (Wells-Riley q) */
  q: number
  label: string
  /** One line for the UI: where the number comes from */
  basis: string
  source: string
  url: string
}

export const INFECTIOUSNESS: Record<InfectiousnessKey, InfectiousnessOption> = {
  typical: {
    key: 'typical',
    q: 1.25,
    label: 'Typical',
    basis: 'Average of all patients in Riley’s 1950s ward studies, as reported by Escombe 2008.',
    ...SOURCES.escombe2008,
  },
  high: {
    key: 'high',
    q: 3.9,
    label: 'Smear\u2011positive',
    basis: 'Predicted by Escombe 2008’s regression for smear-positive or MDR TB without treatment delay (Table 4).',
    ...SOURCES.escombe2008,
  },
  veryHigh: {
    key: 'veryHigh',
    q: 8.2,
    label: 'Very infectious',
    basis: 'Average for all HIV-positive TB patients on Escombe 2008’s Lima ward, many with inadequately treated drug-resistant TB; about 6 times Riley’s average.',
    ...SOURCES.escombe2008,
  },
}

export const INFECTIOUSNESS_KEYS: InfectiousnessKey[] = ['typical', 'high', 'veryHigh']
export const DEFAULT_INFECTIOUSNESS: InfectiousnessKey = 'typical'

export function isInfectiousnessKey(v: unknown): v is InfectiousnessKey {
  return typeof v === 'string' && (INFECTIOUSNESS_KEYS as string[]).includes(v)
}

/** Model parameters for a scenario: the sourced defaults with this scenario's infectiousness. */
export function scenarioParams(key: InfectiousnessKey = DEFAULT_INFECTIOUSNESS): ParamValues {
  return { ...defaultParamValues(), quantaPerHour: INFECTIOUSNESS[key].q }
}
