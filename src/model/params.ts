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
      'Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 2; latency rates there cite Ragonnet et al. 2017 Epidemics 21:39)',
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
  nycTB2025: {
    source: 'NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)',
    url: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf',
  },
  nycTB0911: {
    source: 'NYC Health, Bureau of Tuberculosis Control Three-Year Summary: 2009, 2010, 2011',
    url: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb-annualsummary09-11.pdf',
  },
  liu2026: {
    source: 'Liu et al. 2026, Front Public Health 14:1832410 (factors in TB patient delay, meta-analysis)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13407767/',
  },
  mcnabb2024: {
    source: 'McNabb et al. 2024, BMC Public Health 24:578 (distance and loss to follow-up, South Africa)',
    url: 'https://doi.org/10.1186/s12889-024-17924-0',
  },
  campbell2025: {
    source: 'Campbell et al. 2025, Open Forum Infect Dis 12(7):ofaf347 (travel time and the latent TB care cascade, Boston)',
    url: 'https://doi.org/10.1093/ofid/ofaf347',
  },
  chuck2016: {
    source: 'Chuck et al. 2016, Int J Tuberc Lung Dis 20(5):588 (video directly observed therapy in New York City)',
    url: 'https://doi.org/10.5588/ijtld.15.0738',
  },
  gao2025: {
    source: 'Gao et al. 2025, PLOS Digit Health 4(6):e0000898 (telehealth TB care in NYC Health Department clinics)',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12186896/',
  },
  stennis2016: {
    source: 'Stennis et al. 2016, Clin Infect Dis 62(1):53 (3HP in New York City Health Department clinics)',
    url: 'https://doi.org/10.1093/cid/civ766',
  },
  lam2018: {
    source: 'Lam et al. 2018, J Med Internet Res 20(11):e287 (video-observed 3HP, NYC Health Department clinics)',
    url: 'https://doi.org/10.2196/jmir.9825',
  },
  menzies2018: {
    source: 'Menzies et al. 2018, NEJM 379:440 (4 months of rifampin vs 9 months of isoniazid)',
    url: 'https://doi.org/10.1056/NEJMoa1714283',
  },
  pai2008: {
    source: 'Pai, Zwerling & Menzies 2008, Ann Intern Med 149(3):177 (T-cell assays for latent TB, systematic review)',
    url: 'https://doi.org/10.7326/0003-4819-149-3-200808050-00241',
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
      'Average over all patients in Riley’s 1950s ward studies (q = 1.25), as reported by Escombe 2008. Range: q = 0.3 predicted for non-MDR, smear-negative cases treated without delay (Escombe regression) to q = 13 for an untreated office worker (Nardell 1991, cited by Escombe).',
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
    value: 1.5,
    unit: 'ACH',
    range: [1, 3],
    category: 'transmission',
    ...S.escombe2007,
    note: 'Measured median with windows and doors closed (Results: “The corresponding ACH were 28 versus 12 versus 1.5”); opening them gave “18 times that with windows and doors closed”. Range is an ASSUMPTION.',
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
      'Each case’s quanta rate is multiplied by a gamma(k, 1/k) draw. Escombe 2008 found marked variability (8.5% of 118 admissions caused 98% of 125 characterised guinea-pig TB cases), but the value of k itself is an ASSUMPTION.',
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
    note: 'κ = 2/yr for age 15+ (4.4/yr for ages 0–14). The neighborhood models adults 15+ only; see DECISIONS.md. Mean early-latent stay ≈ 1/(κ+ε) ≈ 0.48 yr.',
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
    label: 'Share of residents with long-standing latent infection at day 0',
    value: 0.086,
    unit: 'proportion',
    range: [0.027, 0.25],
    category: 'natural history',
    ...S.nycTB2025,
    note: 'Calibrated, not measured: the citywide model (city.ts) fitted to the borough case counts in NYC Health’s annual reports gives a late-latent share of about 3% (Staten Island) to 8.6% (Queens, the borough with the highest reported rate). The neighborhood uses the highest borough value. Upper end of range: WHO’s global “about a quarter”.',
  },
  backgroundMortalityRate: {
    label: 'Deaths from other causes (citywide model)',
    value: 0.0125,
    unit: 'per year',
    range: [0.01, 0.015],
    category: 'natural history',
    ...S.none,
    note: 'ASSUMPTION: one over a life expectancy of about 80 years. Used only in the citywide model, where deaths are replaced by new never-infected residents so each borough’s population stays constant.',
    assumption: true,
  },



  // ------------------------------------------------------- diagnosis & treatment
  diagnosisDelayDays: {
    label: 'Days from becoming infectious to starting treatment (no extra case finding)',
    value: 88,
    unit: 'days',
    range: [81, 94],
    category: 'diagnosis & treatment',
    ...S.bello2019,
    note: 'Pooled mean total delay 87.6 days (95% CI 81.4–93.9), a global review: no New York City figure was found. Heterogeneity was very large (I² > 95%), so the UI slider spans 14–180 days.',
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
  treatmentCompletion: {
    label: 'Share of people on TB treatment who complete it (NYC)',
    value: 0.83,
    unit: 'proportion',
    range: [0.82, 0.86],
    category: 'diagnosis & treatment',
    ...S.nycTB2025,
    note: 'Completed treatment: 83% of the 2024 cohort (n = 832), Figure 18. Earlier cohorts ranged from 82% (2018, 2021) to 86% (2014–2016) in the treatment-outcome figures of the 2015–2023 annual reports (share of all cases completing treatment, not the CDC 365-day measure). This is the default for the completion slider.',
  },
  treatmentDeathShare: {
    label: 'Share of people on TB treatment who die before finishing (NYC)',
    value: 0.06,
    unit: 'proportion',
    range: [0.04, 0.08],
    category: 'diagnosis & treatment',
    ...S.nycTB2025,
    note: '“Died 6%” in the 2024 treatment cohort (Figure 18). Range is an ASSUMPTION. The rest of the non-completers (lost to follow-up 7%, and other outcomes) are treated as stopping early.',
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

  screenSensitivityCXR: {
    label: 'Sensitivity of chest X-ray screening (abnormality suggestive of TB)',
    value: 0.848,
    unit: 'proportion',
    range: [0.767, 0.904],
    category: 'prevention & screening',
    ...S.vantHoog2022,
    note: 'Summary sensitivity 84.8% (95% CI 76.7–90.4); “any CXR abnormality” reached 94.7%. Screen-positives are assumed to be confirmed and treated.',
  },
  igraSensitivity: {
    label: 'Sensitivity of the blood test for TB infection (QuantiFERON-TB Gold In-Tube)',
    value: 0.7,
    unit: 'proportion',
    range: [0.63, 0.78],
    category: 'prevention & screening',
    ...S.pai2008,
    note: 'Pooled sensitivity 70% (95% CI 63–78) for QuantiFERON-TB Gold In-Tube (QuantiFERON-TB Gold 78%, T-SPOT.TB 90%), measured in confirmed active TB because latent infection has no gold standard. Specificity 99% for QuantiFERON without BCG (96% with BCG), so false positives are ignored.',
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
  tptCompletion9H: {
    label: 'Completion of 9 months of daily isoniazid (9H), NYC chest centers',
    value: 0.34,
    unit: 'proportion',
    range: [0.34, 0.69],
    category: 'prevention & screening',
    ...S.stennis2016,
    note: 'Historical completion 34% with self-administered 9H in NYC Health Department clinics (“historically been low (<50%)”). Upper end: 69.0% in the PREVENT TB trial (Sterling 2011).',
  },
  tptCompletion3HP: {
    label: 'Completion of 3 months of weekly isoniazid and rifapentine (3HP), in-person observation, NYC',
    value: 0.65,
    unit: 'proportion',
    range: [0.65, 0.821],
    category: 'prevention & screening',
    ...S.stennis2016,
    note: '“treatment completion increased significantly (65% vs 34%)” with clinic-observed 3HP at two NYC chest clinics in 2013. Upper end: 82.1% in the PREVENT TB trial (Sterling 2011).',
  },
  tptCompletion3HPVideo: {
    label: 'Completion of 3HP observed by video, NYC',
    value: 0.88,
    unit: 'proportion',
    range: [0.75, 0.88],
    category: 'prevention & screening',
    ...S.lam2018,
    note: '88% (44/50) with video-observed 3HP at four NYC Health Department clinics in 2015, vs 64.9% (196/302) with clinic observation in an earlier 2013 cohort. Used for 3HP when the VDOT lever is on. Lower end of range is an ASSUMPTION (small study).',
  },
  tptCompletion4R: {
    label: 'Completion of 4 months of daily rifampin (4R), NYC',
    value: 0.491,
    unit: 'proportion',
    range: [0.467, 0.514],
    category: 'prevention & screening',
    ...S.menzies2018,
    note: 'Derived: the trial found completion 15.1 percentage points higher with 4R than with 9H (95% CI 12.7–17.4), added to the NYC 9H value (34%). Applying a trial difference to NYC is a modelling choice (DECISIONS.md). Efficacy was non-inferior, so all regimens share tptEfficacy.',
  },
  ltbiReferralCompletion: {
    label: 'Share of people with a positive TB infection test who complete the referral for evaluation',
    value: 0.62,
    unit: 'proportion',
    range: [0.5, 0.72],
    category: 'prevention & screening',
    ...S.campbell2025,
    note: 'Boston safety-net system: 72% were referred, of whom 62% completed the referral. Range is an ASSUMPTION.',
  },
  ltbiTreatmentStart: {
    label: 'Share of people evaluated for latent TB who start preventive treatment',
    value: 0.74,
    unit: 'proportion',
    range: [0.6, 0.85],
    category: 'prevention & screening',
    ...S.campbell2025,
    note: '74% of those who completed referral started treatment (Boston). Range is an ASSUMPTION.',
  },
  ltbiTestUptake: {
    label: 'Share of residents tested for TB infection each year when testing is promoted',
    value: 0.25,
    unit: 'proportion per year',
    range: [0.1, 0.5],
    category: 'prevention & screening',
    ...S.none,
    note: 'ASSUMPTION: no source gives the reach of a neighborhood testing campaign in NYC.',
    assumption: true,
  },
  contactEvaluatedShare: {
    label: 'Share of eligible contacts who are evaluated (NYC)',
    value: 0.68,
    unit: 'proportion',
    range: [0.68, 0.86],
    category: 'prevention & screening',
    ...S.nycTB2025,
    note: 'CDC performance measure for NYC, 2024: 68% of eligible contacts (contacts of smear-positive patients) evaluated (Table 2, p.18). It was 79–86% in 2008–2018 (CDC performance-measure tables in the 2012–2019 annual reports). Default for the contact-investigation slider.',
  },
  contactTreatmentStart: {
    label: 'Share of infected contacts who start preventive treatment (NYC)',
    value: 0.92,
    unit: 'proportion',
    range: [0.74, 0.92],
    category: 'prevention & screening',
    ...S.nycTB2025,
    note: 'CDC performance measure for NYC, 2024: 92% of infected contacts started treatment (Table 2); it was 74% in 2008 and rose to 92% in 2024 (CDC performance-measure tables in the 2013–2025 annual reports).',
  },


  // ---------------------------------------------------------- access to care
  travelFarMinutes: {
    label: 'Travel time to care above which the sourced access effects apply',
    value: 30,
    unit: 'minutes, one way',
    range: [30, 30],
    category: 'access to care',
    ...S.liu2026,
    note: 'The meta-analysis compared “time of arrival at health services (>30 min vs <30 min)”. In Campbell 2025 (Boston) a quarter of patients travelled more than 29 minutes (median 21.5, IQR 14.9–29.0).',
  },
  travelDelayOR: {
    label: 'Odds of a long patient delay when care is more than 30 minutes away',
    value: 1.34,
    unit: 'odds ratio',
    range: [1.03, 1.74],
    category: 'access to care',
    ...S.liu2026,
    note: 'Pooled OR 1.34 (95% CI 1.03–1.74; 4 studies, 764 patients) for patient delay (symptoms to first medical visit) over 2 weeks. All 4 studies behind this factor were from Ethiopia or Tanzania; none was from a high-income country. The model turns it into a longer mean delay assuming exponential delays (delayRatioFromOR in access.ts).',
  },
  travelStopOR: {
    label: 'Odds of stopping TB treatment early when care is far (in-person observation)',
    value: 1.91,
    unit: 'odds ratio',
    range: [1, 2.84],
    category: 'access to care',
    ...S.mcnabb2024,
    note: 'Adjusted OR 1.91 (95% CI 1.28–2.84) for loss to follow-up at more than 60 km vs 20 km or less, among 1,436 people treated for rifampicin-resistant TB in KwaZulu-Natal and Eastern Cape, South Africa. Distance there stands in for travel time in NYC (ASSUMPTION about transfer); McNabb calls other African findings on loss to follow-up mixed, so the range starts at no effect.',
  },
  travelReferralOR: {
    label: 'Odds of completing a latent TB referral, furthest vs nearest travel time',
    value: 0.76,
    unit: 'odds ratio',
    range: [0.71, 0.82],
    category: 'access to care',
    ...S.campbell2025,
    note: '“Longer travel times were associated with lower odds of referral completion (furthest vs nearest quartiles: adjusted odds ratio, 0.76 [95% confidence interval, .71–.82])” (Boston). Applied to contact evaluation and latent TB referrals.',
  },
  vdotCompletionOR: {
    label: 'Odds of completing TB treatment with video DOT vs in-person DOT',
    value: 1,
    unit: 'odds ratio',
    range: [1, 2.42],
    category: 'access to care',
    ...S.chuck2016,
    note: 'In NYC, “treatment completion with VDOT was similar to that with in-person DOT (96% vs. 97%, P = 0.63)”, so no direct effect. Upper end: NYC telehealth patients completed 95% (333/352) vs 88% (254/289) in clinic (Gao 2025), OR 2.42 computed from those counts (unadjusted; telehealth vs in-clinic care, not VDOT alone). In the model VDOT helps by removing the travel effect on stopping treatment.',
  },







  // ------------------------------------------ illustrative setting (neighborhood)
  homeVolume: {
    label: 'Home air volume (shared by the household at night)',
    value: 60,
    unit: 'm³',
    range: [35, 100],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: a small apartment, about 24 m² × 2.5 m. Everyone in the household shares this air at night and when at home in the day.',
    assumption: true,
  },
  workplaceVolumePerPerson: {
    label: 'Workplace air volume per worker',
    value: 12,
    unit: 'm³/person',
    range: [8, 20],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: the warehouse, restaurant, supermarket, office and garage. A workplace of 30 has about 360 m³.',
    assumption: true,
  },

  clinicVolume: {
    label: 'Chest center examination room air volume',
    value: 40,
    unit: 'm³',
    range: [30, 60],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION. Ventilated at the mechanical guideline rate (achMechanical). Chest center staff share it with each patient at diagnosis.',
    assumption: true,
  },
  dayWindowsOpenShare: {
    label: 'Share of daytime hours with windows open (apartments and workplaces)',
    value: 0.5,
    unit: 'proportion',
    range: [0.2, 0.8],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION. Air changes alternate between the sourced closed (1.5 ACH) and open (28 ACH) values in this proportion.',
    assumption: true,
  },
  nightWindowsOpenShare: {
    label: 'Share of nights with home windows open (baseline)',
    value: 0,
    unit: 'proportion',
    range: [0, 0.5],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: apartments keep windows shut at night.',
    assumption: true,
  },
  subwayCarVolume: {
    label: 'Air volume of one subway car',
    value: 130,
    unit: 'm³',
    range: [100, 160],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: a car about 18 m long, 3 m wide and 2.4 m high. The neighborhood’s commuters spread over 16 cars at each rush hour.',
    assumption: true,
  },
  achSubway: {
    label: 'Air changes per hour in a subway car',
    value: 18,
    unit: 'ACH',
    range: [6, 30],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: mechanically ventilated, with doors opening at stations. No measured value was opened.',
    assumption: true,
  },
  dormVolumePerBed: {
    label: 'Shelter dormitory air volume per bed',
    value: 15,
    unit: 'm³/bed',
    range: [10, 25],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: about 6 m² of floor per bed and a 2.5 m ceiling; 14 beds per room.',
    assumption: true,
  },
  shelterDayRoomVolume: {
    label: 'Shelter day room air volume',
    value: 600,
    unit: 'm³',
    range: [400, 1000],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: one shared day room of about 240 m² for residents who are not at work, and the shelter staff.',
    assumption: true,
  },
  achShelter: {
    label: 'Air changes per hour in the shelter (dormitories and day room)',
    value: 3,
    unit: 'ACH',
    range: [1.6, 6],
    category: 'setting',
    ...S.none,
    note: 'ASSUMPTION: windows mostly shut with some mechanical ventilation. The low end is the sourced closed-window value.',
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
