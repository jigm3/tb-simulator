import { type BatchSummary, LARGE_OUTBREAK } from '../sim/batch.ts'

/**
 * How results are worded. An outbreak in this town is usually small, so absolute
 * "cases averted" undersells a plan. The headline leads with the relative change, the
 * infections prevented and the chance of a large outbreak; absolute counts sit underneath.
 */

export const fmt1 = (v: number) => (Math.abs(v) < 10 ? v.toFixed(1) : Math.round(v).toString())
export const pct0 = (v: number) => `${Math.round(v * 100)}%`
/** Signed whole number with a true minus sign. */
export const signed = (v: number) => (v < 0 ? `−${Math.abs(v)}` : `${v}`)

/** The word for a relative change, e.g. 0.62 → "62% fewer", −0.1 → "10% more". */
export function relWord(r: number): { value: string; word: 'fewer' | 'more' } {
  return { value: pct0(Math.abs(r)), word: r >= 0 ? 'fewer' : 'more' }
}

/** True when the plan's effect on cases is too small to describe as a change. */
export function negligible(s: BatchSummary): boolean {
  return Math.abs(s.casesReduction) < 0.05 && Math.abs(s.averted.mean) < 0.5
}

export const largeLabel = `Chance of a large outbreak (${LARGE_OUTBREAK}+ cases)`

/** One-sentence takeaway used as the chart title and the PNG title. */
export function takeaway(s: BatchSummary): string {
  if (negligible(s)) return 'Your plan makes little difference to TB in this town.'
  const c = relWord(s.casesReduction)
  if (c.word === 'more') return `Your plan leads to ${c.value} more TB cases than the baseline.`
  const inf = Math.round(s.infectionsAverted.mean)
  const parts = [`${c.value} fewer TB cases`]
  if (inf >= 1) parts.push(`${inf} fewer ${inf === 1 ? 'infection' : 'infections'} per five-year run`)
  let out = `Your plan means ${parts.join(' and ')}`
  if (s.largeBaseline - s.largePlan >= 0.02)
    out += `, and cuts the chance of a large outbreak from ${pct0(s.largeBaseline)} to ${pct0(s.largePlan)}`
  return `${out}.`
}

export interface HeadlineStat {
  label: string
  value: string
  /** Absolute numbers behind the headline */
  detail: string
  /** A shorter detail for the PNG */
  short: string
}

/** The three headline numbers, in order: cases (relative), infections prevented, large-outbreak risk. */
export function headlineStats(s: BatchSummary): HeadlineStat[] {
  const c = relWord(s.casesReduction)
  const inf = s.infectionsAverted.mean
  return [
    {
      label: `${c.word} TB cases over 5 years`,
      value: c.value,
      detail: `${fmt1(s.casesBaseline.mean)} → ${fmt1(s.casesPlan.mean)} people with TB per five-year run, on average (counting those ill at the start): ${fmt1(s.averted.mean)} cases averted.`,
      short: `${fmt1(s.casesBaseline.mean)} → ${fmt1(s.casesPlan.mean)} people with TB per five-year run on average, counting those ill at the start`,
    },
    {
      label: inf >= 0 ? 'fewer TB infections per five-year run' : 'more TB infections per five-year run',
      value: String(Math.round(Math.abs(inf))),
      detail: `${fmt1(s.infectionsBaseline.mean)} → ${fmt1(s.infectionsPlan.mean)} infections on average, including reinfections (${relWord(s.infectionsReduction).value} ${relWord(s.infectionsReduction).word}). Most infections stay latent; some would turn into TB after these 5 years, which the case count does not include.`,
      short: `${fmt1(s.infectionsBaseline.mean)} → ${fmt1(s.infectionsPlan.mean)} infections per five-year run on average, including reinfections`,
    },
    {
      label: largeLabel,
      value: `${pct0(s.largeBaseline)} → ${pct0(s.largePlan)}`,
      detail: `Share of the ${s.runs} runs in which ${LARGE_OUTBREAK} or more people develop TB.`,
      short: `Share of runs in which ${LARGE_OUTBREAK} or more people develop TB, baseline → plan`,
    },
  ]
}
