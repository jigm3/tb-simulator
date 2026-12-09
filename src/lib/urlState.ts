import { CONTROL_BOUNDS, type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'

/**
 * Shareable scenarios: the plan (and the live run's seed) live in the URL query string.
 * Only values that differ from the baseline are written, with short keys, e.g.
 * `?screen=cxr&every=90&tpt=80,82&seed=7`. Anything malformed or out of range is ignored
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
}

export function encodeScenario(c: Controls, seed: number | null, defaultSeed: number): string {
  const q = new URLSearchParams()
  const d = DEFAULT_CONTROLS
  if (c.diagnosisDelayDays !== d.diagnosisDelayDays) q.set('delay', String(Math.round(c.diagnosisDelayDays)))
  if (c.screeningEnabled) {
    q.set('screen', c.screeningMethod)
    q.set('every', String(Math.round(c.screeningIntervalDays)))
  }
  if (c.tptEnabled) q.set('tpt', `${pct(c.tptCoverage)},${pct(c.tptCompletion)}`)
  if (c.adherence !== d.adherence) q.set('finish', pct(c.adherence))
  if (c.nightWindowsOpenShare !== d.nightWindowsOpenShare) q.set('windows', pct(c.nightWindowsOpenShare))
  if (c.studentsPerBedroom !== d.studentsPerBedroom) q.set('bed', String(Math.round(c.studentsPerBedroom)))
  if (seed !== null && seed !== defaultSeed) q.set('seed', String(seed))
  const s = q.toString()
  return s ? `?${s}` : ''
}

export function decodeScenario(search: string): UrlScenario {
  const q = new URLSearchParams(search)
  const B = CONTROL_BOUNDS
  const c: Controls = { ...DEFAULT_CONTROLS }
  const delay = num(q.get('delay'))
  if (delay !== null) c.diagnosisDelayDays = Math.round(clamp(delay, B.diagnosisDelayDays))
  const screen = q.get('screen')
  if (screen === 'symptom' || screen === 'cxr') {
    c.screeningEnabled = true
    c.screeningMethod = screen
    const every = num(q.get('every'))
    if (every !== null) c.screeningIntervalDays = Math.round(clamp(every, B.screeningIntervalDays))
  }
  const tpt = q.get('tpt')
  if (tpt !== null) {
    const [cov, comp] = tpt.split(',').map((s) => num(s))
    c.tptEnabled = true
    if (cov != null) c.tptCoverage = clamp(cov / 100, B.tptCoverage)
    if (comp != null) c.tptCompletion = clamp(comp / 100, B.tptCompletion)
  }
  const finish = num(q.get('finish'))
  if (finish !== null) c.adherence = clamp(finish / 100, B.adherence)
  const windows = num(q.get('windows'))
  if (windows !== null) c.nightWindowsOpenShare = clamp(windows / 100, B.nightWindowsOpenShare)
  const bed = num(q.get('bed'))
  if (bed !== null) c.studentsPerBedroom = Math.round(clamp(bed, B.studentsPerBedroom))
  const seedRaw = num(q.get('seed'))
  const seed = seedRaw !== null && Number.isInteger(seedRaw) && seedRaw > 0 && seedRaw < 2 ** 31 ? seedRaw : null
  return { controls: c, seed }
}
