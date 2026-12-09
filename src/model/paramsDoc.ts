import { defaultParamValues, PARAMS, type Param, type ParamCategory, type ParamKey, wellsRiley } from './params.ts'
import { accessByArea, delayRatioFromOR, neighborhoodAccess } from './access.ts'
import { DEFAULT_CONTROLS } from './controls.ts'
import { BUILDINGS } from './setting.ts'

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
  'access to care',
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
    ['Apartment', P.homeVolume.value],
    ['Workplace of 30', P.workplaceVolumePerPerson.value * 30],
    ['Subway car', P.subwayCarVolume.value],
    ['Shelter dormitory room (14 beds)', P.dormVolumePerBed.value * 14],
    ['Shelter day room', P.shelterDayRoomVolume.value],
    ['Chest center examination room', P.clinicVolume.value],
  ]
  for (const [name, v] of rooms) {
    lines.push(
      `| ${name} | ${v} | ${pct(perHourRisk(v, closed))} | ${pct(perHourRisk(v, open))} | ${pct(perHourRisk(v, P.achMechanical.value))} |`,
    )
  }
  lines.push('')
  lines.push(
    'A night (9 h) in a closed-up apartment with an untreated family member therefore carries a risk of about ' +
      pct(wellsRiley(P.quantaPerHour.value, P.breathingRate.value, 9, P.homeVolume.value, closed)) +
      '; with the windows open it is about ' +
      pct(wellsRiley(P.quantaPerHour.value, P.breathingRate.value, 9, P.homeVolume.value, open)) +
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
    '- **Latency by age:** Ragonnet 2017 (via Ragonnet 2022) gives much faster stabilisation and early progression for ages 0–14 than for 15+. The neighborhood models residents aged 15 and over only, with the 15+ values (see DECISIONS.md).',
  )
  lines.push(
    '- **Infectiousness (quanta/h):** Riley’s ward average 1.25, Escombe’s HIV-positive ward 8.2 (6× higher), an office outbreak 13, and single outliers above 200. The default is the conservative Riley average.',
  )
  lines.push(
    '- **Preventive treatment efficacy:** IUAT (24 weeks of isoniazid) about two-thirds; Cochrane pooled RR 0.40 (60% efficacy). 3HP and 4R were non-inferior to 9H in trials (Sterling 2011, Menzies 2018), so all regimens share one efficacy.',
  )
  lines.push(
    '- **Preventive treatment completion:** trials report 69% (9H) and 82.1% (3HP) (Sterling 2011); NYC chest centers reported 34% (9H, historical) and 65% (3HP, clinic-observed) (Stennis 2016), and 88% for video-observed 3HP (Lam 2018). The model uses the NYC values and puts the trial values at the other end of each range.',
  )
  lines.push(
    '- **Video DOT:** in NYC, completion with VDOT was similar to in-person DOT (96% vs 97%, Chuck 2016); NYC telehealth patients completed more often (95% vs 88%, Gao 2025); in England, video observation more than doubled the share with ≥ 80% of doses observed (Story 2019, not used directly). The model gives VDOT no direct effect on completion and lets it remove the travel-time effect.',
  )
  lines.push(
    '- **Travel and dropping out of treatment:** no high-income study was found. McNabb 2024 (South Africa) found adjusted OR 1.91 at more than 60 km; a Kampala cohort (Robsky 2020, not used) found people living 2 km or more away were *less* likely to be lost to follow-up. The model uses McNabb with the range starting at no effect.',
  )
  lines.push('')
  lines.push('## How the access effects are applied')
  lines.push('')
  lines.push(
    '- **Travel time.** Each building has a one-way travel time to the chest center (an ASSUMPTION about the invented map). Closing the chest center adds 40 minutes for everyone (the next one is further by subway). The sourced effects apply at 30 minutes or more (Liu 2026 compared more and less than 30 minutes).',
  )
  lines.push(
    '- **Delay.** Studies report the odds of a long delay. Assuming exponentially distributed delays and a cut-off near the median, an odds ratio OR becomes a ratio of mean delays ln 2 / −ln(OR/(1+OR)): travel OR 1.34 → ×' +
      fmt(delayRatioFromOR(P.travelDelayOR.value)) +
      '.',
  )
  lines.push(
    '- **Stopping treatment early and latent TB referrals.** Being far multiplies the odds of stopping treatment (in-person observation) and the odds of completing a latent TB referral or a contact evaluation. VDOT removes the travel effect on stopping treatment.',
  )
  lines.push(
    '- **Calibration.** The diagnosis delay and completion levers are neighborhood averages with the chest center open. The model finds the values for a resident near care so that the averages match the levers, then applies the ratios above. Closing the chest center or adding VDOT then changes the averages.',
  )
  const base = neighborhoodAccess(defaultParamValues(), DEFAULT_CONTROLS)
  const shut = neighborhoodAccess(defaultParamValues(), { ...DEFAULT_CONTROLS, chestCenterOpen: false })
  const areaOpen = accessByArea(defaultParamValues(), DEFAULT_CONTROLS)
  const areaClosed = accessByArea(defaultParamValues(), { ...DEFAULT_CONTROLS, chestCenterOpen: false })
  const farPeople = BUILDINGS.filter((b) => b.area === 'far').reduce((a, b) => a + b.people, 0)
  lines.push('')
  lines.push('| Residents (baseline levers) | Travel, one way | Mean delay to diagnosis | Finish treatment | Stop early |')
  lines.push('|---|---|---|---|---|')
  for (const [name, g] of [
    ['Chest center side of the expressway, center open', areaOpen.near],
    [`Across the expressway (${farPeople} residents), center open`, areaOpen.far],
    ['Chest center side, center closed', areaClosed.near],
    ['Across the expressway, center closed', areaClosed.far],
  ] as const) {
    lines.push(`| ${name} | ${Math.round(g.minutes)} min | ${Math.round(g.delayDays)} days | ${pct(g.complete)} | ${pct(g.incomplete)} |`)
  }
  lines.push(`| **Neighborhood average, open** | | ${Math.round(base.meanDelay)} days | ${pct(base.complete)} | ${pct(base.incomplete)} |`)
  lines.push(`| **Neighborhood average, closed** | | ${Math.round(shut.meanDelay)} days | ${pct(shut.complete)} | ${pct(shut.incomplete)} |`)
  lines.push('')
  return lines.join('\n')
}
