/**
 * Disease and control parameters for the Breathing Room TB simulator.
 *
 * Rule: every value below either comes from a source that was actually opened
 * (URL recorded) or is flagged `assumption: true`. Assumptions are shown in the
 * UI with a badge and listed in MORNING.md / docs/PARAMETERS.md.
 *
 * Values are stored in the unit given in `unit`. The model converts with the
 * helpers at the bottom of this file (`perDay`, `days`).
 */

export type ParamCategory =
  | 'transmission'
  | 'natural history'
  | 'diagnosis & treatment'
  | 'prevention & screening'
  | 'access to care'
  | 'setting'

export interface Param {
  /** Short human label */
  label: string
  /** Value used by the model, in `unit` */
  value: number
  unit: string
  /** Plausible range [low, high], same unit, used for sensitivity analysis */
  range: [number, number]
  category: ParamCategory
  /** Short citation */
  source: string
  /** URL of the source that was opened */
  url: string
  /** One-line note: what the number is and how it was derived */
  note: string
  /** True when no source could be found for the value itself */
  assumption?: boolean
}

export const SOURCES = {
  escombe2007: {
    source: 'Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)',
    url: 'https://doi.org/10.1371/journal.pmed.0040068',
  },
  escombe2008: {
    source: 'Escombe et al. 2008, PLoS Med 5(9):e188 (infectiousness of TB patients, guinea-pig air sampling)',
    url: 'https://doi.org/10.1371/journal.pmed.0050188',
  },
  ragonnetRMI: {
    source:
      'Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)',
    url: 'https://doi.org/10.1093/ije/dyac045',
  },
  tiemersma2011: {
    source: 'Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)',
    url: 'https://doi.org/10.1371/journal.pone.0017601',
  },
  bello2019: {
    source: 'Bello et al. 2019, BMC Public Health 19:820 (systematic review of TB diagnostic delays)',
    url: 'https://doi.org/10.1186/s12889-019-7026-4',
  },
  whoFact: {
    source: 'WHO Tuberculosis fact sheet',
    url: 'https://www.who.int/news-room/fact-sheets/detail/tuberculosis',
  },
  whoGTB2025: {
    source: 'WHO Global Tuberculosis Report 2025, section 2.3 (treatment coverage and outcomes)',
    url: 'https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2025/tb-diagnosis-and-treatment/2-3-tb-treatment-coverage-outcomes',
  },
  menzies2009: {
    source: 'Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis)',
    url: 'https://doi.org/10.1371/journal.pmed.1000146',
  },
  iuat1982: {
    source: 'IUAT Committee on Prophylaxis 1982, Bull WHO 60(4):555 (isoniazid preventive therapy trial)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC2536088/',
  },
  smieja2000: {
    source: 'Smieja et al. 2000, Cochrane CD001363 (isoniazid for preventing TB in non-HIV persons)',
    url: 'https://doi.org/10.1002/14651858.CD001363',
  },
  sterling2011: {
    source: 'Sterling et al. 2011, NEJM 365:2155 (3 months rifapentine + isoniazid, PREVENT TB)',
    url: 'https://doi.org/10.1056/NEJMoa1104875',
  },
  vantHoog2022: {
    source: "van't Hoog et al. 2022, Cochrane CD010890 (symptom and chest X-ray screening accuracy)",
    url: 'https://doi.org/10.1002/14651858.CD010890.pub2',
  },
  andrews2012: {
    source: 'Andrews et al. 2012, Clin Infect Dis 54(6):784 (progression after reinfection)',
    url: 'https://doi.org/10.1093/cid/cir951',
  },
  behr2018: {
    source: 'Behr, Edelstein & Ramakrishnan 2018, BMJ 362:k2738 (revisiting the timetable of TB)',
    url: 'https://doi.org/10.1136/bmj.k2738',
  },
  cai2015: {
    source: 'Cai et al. 2015, PLoS One 10(3):e0120088 (factors in TB patient and provider delay in Asia, meta-analysis)',
    url: 'https://doi.org/10.1371/journal.pone.0120088',
  },
  watumo2022: {
    source: 'Watumo et al. 2022, BMC Public Health 22:976 (predictors of loss to follow-up, southern Ethiopia)',
    url: 'https://doi.org/10.1186/s12889-022-13390-8',
  },
  wingfield2014: {
    source: 'Wingfield et al. 2014, PLoS Med 11(7):e1001675 (catastrophic costs and adverse TB outcome, Peru)',
    url: 'https://doi.org/10.1371/journal.pmed.1001675',
  },
  richterman2018: {
    source: 'Richterman et al. 2018, Bull World Health Organ 96:471 (cash interventions and TB outcomes, meta-analysis)',
    url: 'https://doi.org/10.2471/BLT.18.208959',
  },
  law2020: {
    source: 'Law, Floyd et al. 2020, Trop Med Int Health 25(11):1308–1327 (national TB prevalence surveys in Africa, 2008–2016)',
    url: 'https://doi.org/10.1111/tmi.13485',
  },
  none: { source: 'ASSUMPTION (no source found)', url: '' },
} as const
const S = SOURCES

export const PARAMS = {
  // ---------------------------------------------------------------- transmission
  quantaPerHour: {
    label: 'Infectious quanta emitted per hour by an untreated case',
    value: 1.25,
    unit: 'quanta/h',
    range: [0.3, 13],
    category: 'transmission',
    ...S.escombe2008,
    note:
      'Average over all patients in Riley’s 1950s ward studies (q = 1.25), as reported by Escombe 2008. Range: q = 0.3 predicted for smear-negative cases treated promptly (Escombe regression) to q = 13 for an untreated office worker (Nardell 1991, cited by Escombe).',
  },
  breathingRate: {
    label: 'Pulmonary ventilation rate of a susceptible person',
    value: 0.6,
    unit: 'm³/h',
    range: [0.5, 0.7],
    category: 'transmission',
    ...S.escombe2007,
    note: 'Value used in the Wells-Riley equation by Escombe 2007 (citing Nardell 1991). Range ±0.1 is an ASSUMPTION for sensitivity analysis.',
  },
  achWindowsClosed: {
    label: 'Air changes per hour, windows and doors closed',
    value: 1.6,
    unit: 'ACH',
    range: [1, 3],
    category: 'transmission',
    ...S.escombe2007,
    note: 'Opening windows gave a median 28 ACH, “18 times that with windows and doors closed” → 28 / 18 ≈ 1.6 ACH. Range is an ASSUMPTION.',
  },
  achMechanical: {
    label: 'Air changes per hour, mechanical ventilation (guideline level)',
    value: 12,
    unit: 'ACH',
    range: [6, 12],
    category: 'transmission',
    ...S.escombe2007,
    note: 'Guidelines recommend 6–12 ACH for TB control in high-risk health-care settings (cited in Escombe 2007). Used for the clinic consulting room.',
  },
  achWindowsOpen: {
    label: 'Air changes per hour, windows and doors fully open',
    value: 28,
    unit: 'ACH',
    range: [17, 40],
    category: 'transmission',
    ...S.escombe2007,
    note: 'Median of 70 naturally ventilated rooms with windows/doors open; modern vs pre-1950 buildings gave 17 vs 40 ACH.',
  },
  infectiousnessShape: {
    label: 'Between-case variation in infectiousness (gamma shape k)',
    value: 0.5,
    unit: 'shape (mean 1)',
    range: [0.2, 2],
    category: 'transmission',
    ...S.none,
    url: S.escombe2008.url,
    note:
      'Each case’s quanta rate is multiplied by a gamma(k, 1/k) draw. Escombe 2008 found marked variability (8.5% of admissions caused 98% of animal infections), but the value of k itself is an ASSUMPTION.',
    assumption: true,
  },
  reinfectionRRLatent: {
    label: 'Relative risk of progressive TB after reinfection if already latently infected',
    value: 0.21,
    unit: 'relative risk',
    range: [0.14, 0.3],
    category: 'transmission',
    ...S.andrews2012,
    note: 'Adjusted incidence rate ratio 0.21 (95% CI 0.14–0.30): latent infection gives 79% protection. Applied to reinfection of late-latent people.',
  },
  reinfectionRRRecovered: {
    label: 'Relative risk of reinfection after recovery',
    value: 0.21,
    unit: 'relative risk',
    range: [0.2, 1],
    category: 'transmission',
    ...S.ragonnetRMI,
    note: 'Ragonnet 2022 uses 0.2–1 (prior range). The point value 0.21 reuses Andrews 2012 for latent infection; that choice is logged in DECISIONS.md.',
  },

  // ------------------------------------------------------------- natural history
  stabilizationRate: {
    label: 'Rate of moving from early to late latency (age 15+)',
    value: 2,
    unit: 'per year',
    range: [2, 4.4],
    category: 'natural history',
    ...S.ragonnetRMI,
    note: 'κ = 2/yr for age 15+ (4.4/yr for ages 0–14). The town models adults 15+ only; see DECISIONS.md. Mean early-latent stay ≈ 1/(κ+ε) ≈ 0.48 yr.',
  },
  earlyProgressionRate: {
    label: 'Rate of rapid progression from early latency to active TB (age 15+)',
    value: 0.1,
    unit: 'per year',
    range: [0.05, 0.2],
    category: 'natural history',
    ...S.ragonnetRMI,
    note: 'ε = 0.1/yr for 15+. With κ = 2/yr, ε/(ε+κ) ≈ 4.8% of new infections progress early. Range uses the source’s 0.5–2 uncertainty multiplier on progression rates.',
  },
  lateReactivationRate: {
    label: 'Rate of reactivation from late latency (age 15+)',
    value: 0.0012,
    unit: 'per year',
    range: [0.0006, 0.0024],
    category: 'natural history',
    ...S.ragonnetRMI,
    note: 'ν = 1.2×10⁻³/yr for 15+. Range uses the 0.5–2 multiplier.',
  },
  selfCureRate: {
    label: 'Rate of natural recovery (self-cure) from untreated active TB',
    value: 0.1,
    unit: 'per year',
    range: [0.1, 0.29],
    category: 'natural history',
    ...S.tiemersma2011,
    note:
      'Duration ≈ 3 years to cure or death and 10-year case fatality ≈ 70% (smear-positive) → total exit 1/3 per yr, of which 30% cure → 0.1/yr. Ragonnet 2022 uses 0.18–0.29/yr (upper end of range): sources differ.',
  },
  untreatedMortalityRate: {
    label: 'TB death rate in untreated active TB',
    value: 0.23,
    unit: 'per year',
    range: [0.23, 0.45],
    category: 'natural history',
    ...S.tiemersma2011,
    note: '70% of a 1/3-per-year exit rate ≈ 0.23/yr. Ragonnet 2022 uses 0.34–0.45/yr for smear-positive TB (upper end of range): sources differ.',
  },
  initialLatentPrevalence: {
    label: 'Share of people already latently infected at day 0',
    value: 0.25,
    unit: 'proportion',
    range: [0.1, 0.4],
    category: 'natural history',
    ...S.whoFact,
    note: '“About a quarter of the global population is estimated to have been infected with TB bacteria.” Settings vary; the range is an ASSUMPTION. All start in late latency.',
  },

  initialActivePrevalence: {
    label: 'Share of adults with undiagnosed infectious TB at day 0',
    value: 0.004,
    unit: 'proportion',
    range: [0.00119, 0.00638],
    category: 'natural history',
    ...S.law2020,
    note: 'Prevalence of bacteriologically confirmed pulmonary TB in people aged 15 and over “varied from 119 (95% CI 79–160) per 100 000 population in Rwanda and 638 (95% CI 502–774) per 100 000 population in Zambia” across 12 national surveys. 400 per 100 000 is near the middle of that range (the paper gives no pooled value). In 600 adults that is about 2–3 people who already have infectious TB when the run starts, drawn at random; every run starts with at least one.',
  },

  // ------------------------------------------------------- diagnosis & treatment
  diagnosisDelayDays: {
    label: 'Days from becoming infectious to starting treatment (passive diagnosis)',
    value: 88,
    unit: 'days',
    range: [81, 94],
    category: 'diagnosis & treatment',
    ...S.bello2019,
    note: 'Pooled mean total delay 87.6 days (95% CI 81.4–93.9). Heterogeneity was very large (I² > 95%), so the UI slider spans 14–180 days.',
  },
  treatmentDurationDays: {
    label: 'Standard treatment duration',
    value: 182,
    unit: 'days',
    range: [120, 182],
    category: 'diagnosis & treatment',
    ...S.whoFact,
    note: 'Drug-susceptible TB medicines “need to be taken daily for 4–6 months”; the model uses the standard 6-month regimen.',
  },
  infectiousDaysOnTreatment: {
    label: 'Days a patient stays infectious after starting effective treatment',
    value: 14,
    unit: 'days',
    range: [7, 21],
    category: 'diagnosis & treatment',
    ...S.ragonnetRMI,
    note: 'Relative infectiousness during treatment 0.08, “based on the assumption that patients are infectious for the first 2 weeks of a 6-month regimen”. Range is an ASSUMPTION.',
  },
  treatmentSuccess: {
    label: 'Treatment success (cured or completed), drug-susceptible TB',
    value: 0.88,
    unit: 'proportion',
    range: [0.81, 0.9],
    category: 'diagnosis & treatment',
    ...S.whoGTB2025,
    note: 'Global success rate 88% in 2023, up from 81% in 2016; the 2026 report gives 90%. This is the default for the adherence slider.',
  },
  deathShareOfUnsuccessful: {
    label: 'Share of unsuccessful treatment outcomes that are deaths',
    value: 0.2,
    unit: 'proportion',
    range: [0.1, 0.3],
    category: 'diagnosis & treatment',
    ...S.ragonnetRMI,
    note: '“Proportion of death among non-successful treatment: 20% (WHO)”. Range is an ASSUMPTION. The rest of the unsuccessful share is treated as incomplete treatment.',
  },
  relapseAfterCompletion: {
    label: 'Relapse risk after completing a 6-month rifampin regimen',
    value: 0.038,
    unit: 'proportion',
    range: [0.029, 0.047],
    category: 'diagnosis & treatment',
    ...S.menzies2009,
    note: 'Pooled relapse 3.8% (95% CI 2.9–4.7) with 6–7 months of rifampin.',
  },
  relapseAfterIncomplete: {
    label: 'Relapse risk after incomplete treatment',
    value: 0.16,
    unit: 'proportion',
    range: [0.111, 0.209],
    category: 'diagnosis & treatment',
    ...S.menzies2009,
    note: 'Proxy: pooled relapse 16.0% (95% CI 11.1–20.9) when rifampin was given for only 1–2 months. Using a short regimen as a stand-in for stopping early is a modelling choice (DECISIONS.md).',
  },
  relapseMeanDays: {
    label: 'Mean time from end of treatment to relapse (for those who relapse)',
    value: 365,
    unit: 'days',
    range: [180, 730],
    category: 'diagnosis & treatment',
    ...S.none,
    note: 'ASSUMPTION: relapse risk is spread over time with a mean of one year.',
    assumption: true,
  },

  // ---------------------------------------------------- prevention & screening
  screenSensitivitySymptom: {
    label: 'Sensitivity of symptom screening (any TB symptom)',
    value: 0.706,
    unit: 'proportion',
    range: [0.617, 0.782],
    category: 'prevention & screening',
    ...S.vantHoog2022,
    note: 'Summary sensitivity of “any TB symptom” 70.6% (95% CI 61.7–78.2); cough ≥ 2 weeks alone was 42.1%.',
  },
  screenSensitivityCXR: {
    label: 'Sensitivity of chest X-ray screening (abnormality suggestive of TB)',
    value: 0.848,
    unit: 'proportion',
    range: [0.767, 0.904],
    category: 'prevention & screening',
    ...S.vantHoog2022,
    note: 'Summary sensitivity 84.8% (95% CI 76.7–90.4); “any CXR abnormality” reached 94.7%. Screen-positives are assumed to be confirmed and treated.',
  },
  tptEfficacy: {
    label: 'Efficacy of preventive treatment in clearing latent infection (completers)',
    value: 0.65,
    unit: 'proportion',
    range: [0.48, 0.69],
    category: 'prevention & screening',
    ...S.iuat1982,
    note: '24 weeks of isoniazid “eliminated two-thirds of the tuberculosis risk” (IUAT). Range: Cochrane RR 0.40 (95% CI 0.31–0.52) → 48–69% efficacy (Smieja 2000).',
  },
  tptCompletion: {
    label: 'Share completing preventive treatment',
    value: 0.82,
    unit: 'proportion',
    range: [0.69, 0.82],
    category: 'prevention & screening',
    ...S.sterling2011,
    note: 'Completion 82.1% with 3 months of weekly rifapentine + isoniazid vs 69.0% with 9 months of isoniazid.',
  },
  // ---------------------------------------------------------- access to care
  distanceDelayOR: {
    label: 'Odds of a longer-than-median patient delay when the clinic is far',
    value: 1.39,
    unit: 'odds ratio',
    range: [1.08, 1.78],
    category: 'access to care',
    ...S.cai2015,
    note: 'Pooled OR 1.39 (95% CI 1.08–1.78, 11 studies) for long travel time or distance to the first provider and patient delay, which the studies split at the median. The model turns it into a longer mean delay assuming exponentially distributed delays (see delayRatioFromOR in access.ts).',
  },
  distanceStopHR: {
    label: 'Hazard ratio for stopping treatment early when living 10 km or more from the clinic',
    value: 6.06,
    unit: 'hazard ratio',
    range: [2.33, 15.81],
    category: 'access to care',
    ...S.watumo2022,
    note: 'Adjusted HR 6.06 (95% CI 2.33–15.81) for loss to follow-up at ≥ 10 km vs < 10 km; 20.5% vs 2.4% were lost. One cohort (402 adults); a Kampala study found the opposite direction, so the range is wide.',
  },
  catastrophicCostShare: {
    label: 'Share of households facing catastrophic costs from TB',
    value: 0.5,
    unit: 'proportion',
    range: [0.39, 0.5],
    category: 'access to care',
    ...S.whoFact,
    note: 'WHO: “about 50% of people treated for TB and their households face total costs … that are catastrophic (>20% of total household income).” Low end: 39% of households in Wingfield 2014 (Lima).',
  },
  costStopOR: {
    label: 'Odds of an adverse treatment outcome when costs are catastrophic',
    value: 1.7,
    unit: 'odds ratio',
    range: [1.1, 2.6],
    category: 'access to care',
    ...S.wingfield2014,
    note: 'Adjusted OR 1.7 (95% CI 1.1–2.6) for death, abandonment, failure or recurrence when costs reached ≥ 20% of household income. Applied to stopping treatment early.',
  },
  costDelayOR: {
    label: 'Odds of a longer-than-median patient delay for low-income patients',
    value: 1.23,
    unit: 'odds ratio',
    range: [1.02, 1.49],
    category: 'access to care',
    ...S.cai2015,
    note: 'Pooled OR 1.23 (95% CI 1.02–1.49, 19 studies) for low income and patient delay. Applied to households facing catastrophic costs, which stand in for low-income households.',
  },
  cashSupportOR: {
    label: 'Odds of treatment success with cash support during treatment',
    value: 1.77,
    unit: 'odds ratio',
    range: [1.57, 2.01],
    category: 'access to care',
    ...S.richterman2018,
    note: 'Pooled OR 1.77 (95% CI 1.57–2.01) for a positive outcome with TB-specific cash transfers (studies at high risk of bias excluded). Applied by dividing the odds of stopping treatment early; deaths on treatment are unchanged.',
  },
  outreachShare: {
    label: 'Share of the extra risk from distance removed by outreach',
    value: 0.5,
    unit: 'proportion',
    range: [0.25, 1],
    category: 'access to care',
    ...S.none,
    note: 'ASSUMPTION: community health workers who visit far hamlets halve the extra delay and the extra drop-out that come from distance. No study measured this directly.',
    assumption: true,
  },
  // ----------------------------------------------- illustrative setting (town)
  homeVolume: {
    label: 'Home air volume (shared by the household at night)',
    value: 60,
    unit: 'm³',
    range: [35, 100],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: a small two-room home, about 24 m² × 2.5 m. Everyone in the household shares this air at night and in the evening.',
    assumption: true,
  },
  workplaceVolumePerPerson: {
    label: 'Workplace air volume per worker',
    value: 12,
    unit: 'm³/person',
    range: [8, 20],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: workshops, the sawmill shed, shops and offices. A workplace of 30 has about 360 m³.',
    assumption: true,
  },
  marketVolume: {
    label: 'Covered market air volume',
    value: 3000,
    unit: 'm³',
    range: [2000, 6000],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: one covered market hall, open twice a week.',
    assumption: true,
  },
  clinicVolume: {
    label: 'Clinic consulting room air volume',
    value: 40,
    unit: 'm³',
    range: [30, 60],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION. Ventilated at the mechanical guideline rate (achMechanical). Clinic staff share it with each patient at diagnosis.',
    assumption: true,
  },
  dayWindowsOpenShare: {
    label: 'Share of daytime hours with windows open (homes, workplaces, market)',
    value: 0.5,
    unit: 'proportion',
    range: [0.2, 0.8],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION. Air changes alternate between the sourced closed (1.6 ACH) and open (28 ACH) values in this proportion.',
    assumption: true,
  },
  nightWindowsOpenShare: {
    label: 'Share of nights with home windows open (baseline)',
    value: 0,
    unit: 'proportion',
    range: [0, 0.5],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: homes keep windows shut at night (cold, security). The ventilation slider changes this.',
    assumption: true,
  },
} satisfies Record<string, Param>

export type ParamKey = keyof typeof PARAMS

/** Plain numeric view of all parameters, the shape the models consume. */
export type ParamValues = Record<ParamKey, number>

export function defaultParamValues(): ParamValues {
  const out = {} as ParamValues
  for (const k of Object.keys(PARAMS) as ParamKey[]) out[k] = PARAMS[k].value
  return out
}

export const ASSUMPTION_KEYS = (Object.keys(PARAMS) as ParamKey[]).filter(
  (k) => (PARAMS[k] as Param).assumption,
)

export const DAYS_PER_YEAR = 365.25

/** Convert a per-year rate to per-day. */
export function perDay(ratePerYear: number): number {
  return ratePerYear / DAYS_PER_YEAR
}

/**
 * Wells-Riley probability of infection for one susceptible person sharing air
 * with infectors that together emit `quanta` quanta/h, for `hours` hours, in a
 * room of `volume` m³ with `ach` air changes per hour.
 */
export function wellsRiley(quanta: number, breathing: number, hours: number, volume: number, ach: number): number {
  const q = ach * volume
  if (q <= 0) return quanta > 0 ? 1 : 0
  return 1 - Math.exp((-quanta * breathing * hours) / q)
}
