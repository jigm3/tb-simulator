import { PARAMS, type Param, type ParamCategory, type ParamKey, wellsRiley } from './params.ts'

/** Per-hour infection probability for one susceptible sharing air with one untreated case. */
export function perHourRisk(volume: number, ach: number): number {
  return wellsRiley(PARAMS.quantaPerHour.value, PARAMS.breathingRate.value, 1, volume, ach)
}

function fmt(n: number): string {
  if (n === 0) return '0'
  if (Math.abs(n) < 0.01) return n.toExponential(1)
  return String(+n.toPrecision(3))
}

function pct(p: number): string {
  return `${(p * 100).toPrecision(2)}%`
}

const ORDER: ParamCategory[] = [
  'transmission',
  'natural history',
  'diagnosis & treatment',
  'prevention & screening',
  'setting',
]

/** Builds docs/PARAMETERS.md from params.ts so the two never drift apart. */
export function buildParametersMarkdown(): string {
  const keys = Object.keys(PARAMS) as ParamKey[]
  const lines: string[] = []
  lines.push('# Model parameters')
  lines.push('')
  lines.push(
    '_Generated from `src/model/params.ts` by `npm run docs:params`. Do not edit by hand._',
  )
  lines.push('')
  lines.push(
    'Every value comes from a source that was opened while building the model, or is marked **ASSUMPTION**. Assumptions carry a badge in the app. Rates are per person.',
  )
  for (const cat of ORDER) {
    const ks = keys.filter((k) => PARAMS[k].category === cat)
    if (!ks.length) continue
    lines.push('')
    lines.push(`## ${cat[0].toUpperCase()}${cat.slice(1)}`)
    lines.push('')
    lines.push('| Parameter | Key | Value | Unit | Range | Source | Notes |')
    lines.push('|---|---|---|---|---|---|---|')
    for (const k of ks) {
      const p = PARAMS[k] as Param
      const src = p.assumption
        ? p.url
          ? `**ASSUMPTION** (context: [link](${p.url}))`
          : '**ASSUMPTION**'
        : `[${p.source}](${p.url})`
      lines.push(
        `| ${p.label} | \`${k}\` | ${fmt(p.value)} | ${p.unit} | ${fmt(p.range[0])}–${fmt(p.range[1])} | ${src} | ${p.note.replace(/\|/g, '/')} |`,
      )
    }
  }

  const P = PARAMS
  const closed = P.achWindowsClosed.value
  const open = P.achWindowsOpen.value
  lines.push('')
  lines.push('## Probability of infection per infectious contact-hour, by setting')
  lines.push('')
  lines.push(
    `Wells-Riley: P = 1 − exp(−q·p·t / Q), with q = ${P.quantaPerHour.value} quanta/h, p = ${P.breathingRate.value} m³/h, t = 1 h and Q = ACH × room volume (Escombe 2007). One untreated case of average infectiousness, one susceptible person.`,
  )
  lines.push('')
  lines.push('| Setting | Volume (m³) | Windows closed | Windows open | Mechanical (12 ACH) |')
  lines.push('|---|---|---|---|---|')
  const rooms: [string, number][] = [
    ['Dorm bedroom', P.bedroomVolume.value],
    ['Dorm common room', P.commonRoomVolume.value],
    ['Classroom', P.classroomVolume.value],
    ['Dining hall', P.diningVolume.value],
    ['Clinic isolation room', P.clinicVolume.value],
  ]
  for (const [name, v] of rooms) {
    lines.push(
      `| ${name} | ${v} | ${pct(perHourRisk(v, closed))} | ${pct(perHourRisk(v, open))} | ${pct(perHourRisk(v, P.achMechanical.value))} |`,
    )
  }
  lines.push('')
  lines.push(
    'A night (9 h) in a closed dorm bedroom with an untreated roommate therefore carries a risk of about ' +
      pct(wellsRiley(P.quantaPerHour.value, P.breathingRate.value, 9, P.bedroomVolume.value, closed)) +
      '; with the windows open it is about ' +
      pct(wellsRiley(P.quantaPerHour.value, P.breathingRate.value, 9, P.bedroomVolume.value, open)) +
      '. Infectiousness varies a lot between people (`infectiousnessShape`), so these are averages.',
  )

  const eps = P.earlyProgressionRate.value
  const kap = P.stabilizationRate.value
  lines.push('')
  lines.push('## Consistency checks against other sources')
  lines.push('')
  lines.push(
    `- **Share of new infections that progress early:** ε/(ε+κ) = ${pct(eps / (eps + kap))}, reached within a mean of ${fmt((1 / (eps + kap)) * 365.25)} days. This agrees with Behr et al. 2018 ([BMJ](${'https://doi.org/10.1136/bmj.k2738'})): the incubation period of active TB is "typically 3-9 months and almost always under two years", and 97% of contact cases occur within two years.`,
  )
  lines.push(
    `- **Lifetime risk:** early progression plus 50 years of late reactivation at ν = ${P.lateReactivationRate.value}/yr gives about ${pct(eps / (eps + kap) + (kap / (eps + kap)) * (1 - Math.exp(-P.lateReactivationRate.value * 50)))}, close to WHO's "5–10% of those who are infected will develop active TB disease over their lifetime" (quoted in Behr 2018).`,
  )
  const exit = P.selfCureRate.value + P.untreatedMortalityRate.value
  lines.push(
    `- **Untreated disease:** self-cure + death = ${fmt(exit)}/yr, i.e. mean duration ${fmt(1 / exit)} years and ${pct(P.untreatedMortalityRate.value / exit)} eventually dying, matching Tiemersma 2011 (about 3 years; 70% 10-year case fatality for smear-positive TB).`,
  )
  lines.push('')
  lines.push('## Where sources differ')
  lines.push('')
  lines.push(
    '- **Self-cure and untreated mortality:** Tiemersma 2011 implies 0.1/yr and 0.23/yr; Ragonnet 2022 uses 0.18–0.29/yr and 0.34–0.45/yr for smear-positive TB (a shorter, more lethal course). The model uses Tiemersma and puts Ragonnet at the top of the range.',
  )
  lines.push(
    '- **Latency by age:** Ragonnet 2017 (via Ragonnet 2022) gives much faster stabilisation and early progression for ages 0–14 than for 15+. The school is modelled with the 15+ values (see DECISIONS.md).',
  )
  lines.push(
    '- **Infectiousness (quanta/h):** Riley’s ward average 1.25, Escombe’s HIV-positive ward 8.2 (6× higher), an office outbreak 13, and single outliers above 200. The default is the conservative Riley average.',
  )
  lines.push(
    '- **Preventive treatment efficacy:** IUAT (24 weeks of isoniazid) about two-thirds; Cochrane pooled RR 0.40 (60% efficacy). Completion ranges from 69% (9 months isoniazid) to 82% (3HP).',
  )
  lines.push(
    '- **Treatment success:** 81% (2016) → 88% (2023) in WHO 2025; WHO 2026 reports 90%.',
  )
  lines.push('')
  return lines.join('\n')
}
