import { CONTROL_BOUNDS, type Controls, DEFAULT_CONTROLS, REGIMENS, type Regimen } from '../model/controls.ts'
import { type InfectiousnessKey, DEFAULT_INFECTIOUSNESS, isInfectiousnessKey } from '../model/scenario.ts'

/**
 * Shareable scenarios: the plan (and the live run's seed) live in the URL query string.
 * Only values that differ from the baseline are written, with short keys, e.g.
 * `?closed=1&vdot=1&contacts=85&ltbi=3HP&shelter=90&inf=high&seed=7`. Anything malformed or out of range is ignored
 * or clamped, so a hand-edited link can never put the model outside its slider bounds.
 */

const clamp = (v: number, [lo, hi]: readonly [number, number]) => Math.min(hi, Math.max(lo, v))
const pct = (v: number) => String(Math.round(v * 100))
const num = (s: string | null): number | null => {
  if (s === null || s.trim() === '') return null
  const v = Number(s)
  return Number.isFinite(v) ? v : null
}

export interface UrlScenario {
  controls: Controls
  seed: number | null
  /** How infectious TB cases are (scenario setting, shared by baseline and plan) */
  infectiousness: InfectiousnessKey
}

export function encodeScenario(
  c: Controls,
  seed: number | null,
  defaultSeed: number,
  infectiousness: InfectiousnessKey = DEFAULT_INFECTIOUSNESS,
  style: string | null = null,
): string {
  const q = new URLSearchParams()
  const d = DEFAULT_CONTROLS
  if (c.diagnosisDelayDays !== d.diagnosisDelayDays) q.set('delay', String(Math.round(c.diagnosisDelayDays)))
  if (!c.chestCenterOpen) q.set('closed', '1')
  if (c.vdot) q.set('vdot', '1')
  if (c.contactInvestigation) q.set('contacts', pct(c.contactEvaluated))
  if (c.ltbiTesting) q.set('ltbi', c.regimen)
  else if (c.regimen !== d.regimen) q.set('regimen', c.regimen)
  if (c.shelterScreening) q.set('shelter', String(Math.round(c.shelterScreeningIntervalDays)))
  if (c.adherence !== d.adherence) q.set('finish', pct(c.adherence))
  if (infectiousness !== DEFAULT_INFECTIOUSNESS) q.set('inf', infectiousness)
  if (seed !== null && seed !== defaultSeed) q.set('seed', String(seed))
  // A style pitch is not part of the scenario, but it must survive the address-bar rewrite
  if (style) q.set('style', style)
  const s = q.toString()
  return s ? `?${s}` : ''
}

export function decodeScenario(search: string): UrlScenario {
  const q = new URLSearchParams(search)
  const B = CONTROL_BOUNDS
  const c: Controls = { ...DEFAULT_CONTROLS }
  const delay = num(q.get('delay'))
  if (delay !== null) c.diagnosisDelayDays = Math.round(clamp(delay, B.diagnosisDelayDays))
  c.chestCenterOpen = q.get('closed') !== '1'
  c.vdot = q.get('vdot') === '1'
  const contacts = q.get('contacts')
  if (contacts !== null) {
    c.contactInvestigation = true
    const v = num(contacts)
    if (v !== null) c.contactEvaluated = clamp(v / 100, B.contactEvaluated)
  }
  const isRegimen = (v: string | null): v is Regimen => v !== null && (REGIMENS as string[]).includes(v)
  const ltbi = q.get('ltbi')
  if (ltbi !== null) {
    c.ltbiTesting = true
    if (isRegimen(ltbi)) c.regimen = ltbi
  }
  const regimen = q.get('regimen')
  if (isRegimen(regimen)) c.regimen = regimen
  const shelter = q.get('shelter')
  if (shelter !== null) {
    c.shelterScreening = true
    const v = num(shelter)
    if (v !== null) c.shelterScreeningIntervalDays = Math.round(clamp(v, B.shelterScreeningIntervalDays))
  }
  const finish = num(q.get('finish'))
  if (finish !== null) c.adherence = clamp(finish / 100, B.adherence)
  const seedRaw = num(q.get('seed'))
  const seed = seedRaw !== null && Number.isInteger(seedRaw) && seedRaw > 0 && seedRaw < 2 ** 31 ? seedRaw : null
  const inf = q.get('inf')
  return { controls: c, seed, infectiousness: isInfectiousnessKey(inf) ? inf : DEFAULT_INFECTIOUSNESS }
}
