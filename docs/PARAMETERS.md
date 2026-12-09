# Model parameters

_Generated from `src/model/params.ts` by `npm run docs:params`. Do not edit by hand._

Every value comes from a source that was opened while building the model, or is marked **ASSUMPTION**. Assumptions carry a badge in the app. Rates are per person.

## Transmission

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Infectious quanta emitted per hour by an untreated case | `quantaPerHour` | 1.25 | quanta/h | 0.3–13 | [Escombe et al. 2008, PLoS Med 5(9):e188 (infectiousness of TB patients, guinea-pig air sampling)](https://doi.org/10.1371/journal.pmed.0050188) | Average over all patients in Riley’s 1950s ward studies (q = 1.25), as reported by Escombe 2008. Range: q = 0.3 predicted for smear-negative cases treated promptly (Escombe regression) to q = 13 for an untreated office worker (Nardell 1991, cited by Escombe). |
| Pulmonary ventilation rate of a susceptible person | `breathingRate` | 0.6 | m³/h | 0.5–0.7 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Value used in the Wells-Riley equation by Escombe 2007 (citing Nardell 1991). Range ±0.1 is an ASSUMPTION for sensitivity analysis. |
| Air changes per hour, windows and doors closed | `achWindowsClosed` | 1.6 | ACH | 1–3 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Opening windows gave a median 28 ACH, “18 times that with windows and doors closed” → 28 / 18 ≈ 1.6 ACH. Range is an ASSUMPTION. |
| Air changes per hour, mechanical ventilation (guideline level) | `achMechanical` | 12 | ACH | 6–12 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Guidelines recommend 6–12 ACH for TB control in high-risk health-care settings (cited in Escombe 2007). Used for the clinic consulting room. |
| Air changes per hour, windows and doors fully open | `achWindowsOpen` | 28 | ACH | 17–40 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Median of 70 naturally ventilated rooms with windows/doors open; modern vs pre-1950 buildings gave 17 vs 40 ACH. |
| Between-case variation in infectiousness (gamma shape k) | `infectiousnessShape` | 0.5 | shape (mean 1) | 0.2–2 | **ASSUMPTION** (context: [link](https://doi.org/10.1371/journal.pmed.0050188)) | Each case’s quanta rate is multiplied by a gamma(k, 1/k) draw. Escombe 2008 found marked variability (8.5% of admissions caused 98% of animal infections), but the value of k itself is an ASSUMPTION. |
| Relative risk of progressive TB after reinfection if already latently infected | `reinfectionRRLatent` | 0.21 | relative risk | 0.14–0.3 | [Andrews et al. 2012, Clin Infect Dis 54(6):784 (progression after reinfection)](https://doi.org/10.1093/cid/cir951) | Adjusted incidence rate ratio 0.21 (95% CI 0.14–0.30): latent infection gives 79% protection. Applied to reinfection of late-latent people. |
| Relative risk of reinfection after recovery | `reinfectionRRRecovered` | 0.21 | relative risk | 0.2–1 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | Ragonnet 2022 uses 0.2–1 (prior range). The point value 0.21 reuses Andrews 2012 for latent infection; that choice is logged in DECISIONS.md. |

## Natural history

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Rate of moving from early to late latency (age 15+) | `stabilizationRate` | 2 | per year | 2–4.4 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | κ = 2/yr for age 15+ (4.4/yr for ages 0–14). The town models adults 15+ only; see DECISIONS.md. Mean early-latent stay ≈ 1/(κ+ε) ≈ 0.48 yr. |
| Rate of rapid progression from early latency to active TB (age 15+) | `earlyProgressionRate` | 0.1 | per year | 0.05–0.2 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ε = 0.1/yr for 15+. With κ = 2/yr, ε/(ε+κ) ≈ 4.8% of new infections progress early. Range uses the source’s 0.5–2 uncertainty multiplier on progression rates. |
| Rate of reactivation from late latency (age 15+) | `lateReactivationRate` | 1.2e-3 | per year | 6.0e-4–2.4e-3 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ν = 1.2×10⁻³/yr for 15+. Range uses the 0.5–2 multiplier. |
| Rate of natural recovery (self-cure) from untreated active TB | `selfCureRate` | 0.1 | per year | 0.1–0.29 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | Duration ≈ 3 years to cure or death and 10-year case fatality ≈ 70% (smear-positive) → total exit 1/3 per yr, of which 30% cure → 0.1/yr. Ragonnet 2022 uses 0.18–0.29/yr (upper end of range): sources differ. |
| TB death rate in untreated active TB | `untreatedMortalityRate` | 0.23 | per year | 0.23–0.45 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | 70% of a 1/3-per-year exit rate ≈ 0.23/yr. Ragonnet 2022 uses 0.34–0.45/yr for smear-positive TB (upper end of range): sources differ. |
| Share of people already latently infected at day 0 | `initialLatentPrevalence` | 0.25 | proportion | 0.1–0.4 | [WHO Tuberculosis fact sheet](https://www.who.int/news-room/fact-sheets/detail/tuberculosis) | “About a quarter of the global population is estimated to have been infected with TB bacteria.” Settings vary; the range is an ASSUMPTION. All start in late latency. |
| Share of adults with undiagnosed infectious TB at day 0 | `initialActivePrevalence` | 4.0e-3 | proportion | 1.2e-3–6.4e-3 | [Law, Floyd et al. 2020, Trop Med Int Health 25(11):1308–1327 (national TB prevalence surveys in Africa, 2008–2016)](https://doi.org/10.1111/tmi.13485) | Prevalence of bacteriologically confirmed pulmonary TB in people aged 15 and over “varied from 119 (95% CI 79–160) per 100 000 population in Rwanda and 638 (95% CI 502–774) per 100 000 population in Zambia” across 12 national surveys. 400 per 100 000 is near the middle of that range (the paper gives no pooled value). In 600 adults that is about 2–3 people who already have infectious TB when the run starts, drawn at random; every run starts with at least one. |

## Diagnosis & treatment

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Days from becoming infectious to starting treatment (passive diagnosis) | `diagnosisDelayDays` | 88 | days | 81–94 | [Bello et al. 2019, BMC Public Health 19:820 (systematic review of TB diagnostic delays)](https://doi.org/10.1186/s12889-019-7026-4) | Pooled mean total delay 87.6 days (95% CI 81.4–93.9). Heterogeneity was very large (I² > 95%), so the UI slider spans 14–180 days. |
| Standard treatment duration | `treatmentDurationDays` | 182 | days | 120–182 | [WHO Tuberculosis fact sheet](https://www.who.int/news-room/fact-sheets/detail/tuberculosis) | Drug-susceptible TB medicines “need to be taken daily for 4–6 months”; the model uses the standard 6-month regimen. |
| Days a patient stays infectious after starting effective treatment | `infectiousDaysOnTreatment` | 14 | days | 7–21 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | Relative infectiousness during treatment 0.08, “based on the assumption that patients are infectious for the first 2 weeks of a 6-month regimen”. Range is an ASSUMPTION. |
| Treatment success (cured or completed), drug-susceptible TB | `treatmentSuccess` | 0.88 | proportion | 0.81–0.9 | [WHO Global Tuberculosis Report 2025, section 2.3 (treatment coverage and outcomes)](https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2025/tb-diagnosis-and-treatment/2-3-tb-treatment-coverage-outcomes) | Global success rate 88% in 2023, up from 81% in 2016; the 2026 report gives 90%. This is the default for the adherence slider. |
| Share of unsuccessful treatment outcomes that are deaths | `deathShareOfUnsuccessful` | 0.2 | proportion | 0.1–0.3 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | “Proportion of death among non-successful treatment: 20% (WHO)”. Range is an ASSUMPTION. The rest of the unsuccessful share is treated as incomplete treatment. |
| Relapse risk after completing a 6-month rifampin regimen | `relapseAfterCompletion` | 0.038 | proportion | 0.029–0.047 | [Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis)](https://doi.org/10.1371/journal.pmed.1000146) | Pooled relapse 3.8% (95% CI 2.9–4.7) with 6–7 months of rifampin. |
| Relapse risk after incomplete treatment | `relapseAfterIncomplete` | 0.16 | proportion | 0.111–0.209 | [Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis)](https://doi.org/10.1371/journal.pmed.1000146) | Proxy: pooled relapse 16.0% (95% CI 11.1–20.9) when rifampin was given for only 1–2 months. Using a short regimen as a stand-in for stopping early is a modelling choice (DECISIONS.md). |
| Mean time from end of treatment to relapse (for those who relapse) | `relapseMeanDays` | 365 | days | 180–730 | **ASSUMPTION** | ASSUMPTION: relapse risk is spread over time with a mean of one year. |

## Prevention & screening

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Sensitivity of symptom screening (any TB symptom) | `screenSensitivitySymptom` | 0.706 | proportion | 0.617–0.782 | [van't Hoog et al. 2022, Cochrane CD010890 (symptom and chest X-ray screening accuracy)](https://doi.org/10.1002/14651858.CD010890.pub2) | Summary sensitivity of “any TB symptom” 70.6% (95% CI 61.7–78.2); cough ≥ 2 weeks alone was 42.1%. |
| Sensitivity of chest X-ray screening (abnormality suggestive of TB) | `screenSensitivityCXR` | 0.848 | proportion | 0.767–0.904 | [van't Hoog et al. 2022, Cochrane CD010890 (symptom and chest X-ray screening accuracy)](https://doi.org/10.1002/14651858.CD010890.pub2) | Summary sensitivity 84.8% (95% CI 76.7–90.4); “any CXR abnormality” reached 94.7%. Screen-positives are assumed to be confirmed and treated. |
| Efficacy of preventive treatment in clearing latent infection (completers) | `tptEfficacy` | 0.65 | proportion | 0.48–0.69 | [IUAT Committee on Prophylaxis 1982, Bull WHO 60(4):555 (isoniazid preventive therapy trial)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2536088/) | 24 weeks of isoniazid “eliminated two-thirds of the tuberculosis risk” (IUAT). Range: Cochrane RR 0.40 (95% CI 0.31–0.52) → 48–69% efficacy (Smieja 2000). |
| Share completing preventive treatment | `tptCompletion` | 0.82 | proportion | 0.69–0.82 | [Sterling et al. 2011, NEJM 365:2155 (3 months rifapentine + isoniazid, PREVENT TB)](https://doi.org/10.1056/NEJMoa1104875) | Completion 82.1% with 3 months of weekly rifapentine + isoniazid vs 69.0% with 9 months of isoniazid. |

## Access to care

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Odds of a longer-than-median patient delay when the clinic is far | `distanceDelayOR` | 1.39 | odds ratio | 1.08–1.78 | [Cai et al. 2015, PLoS One 10(3):e0120088 (factors in TB patient and provider delay in Asia, meta-analysis)](https://doi.org/10.1371/journal.pone.0120088) | Pooled OR 1.39 (95% CI 1.08–1.78, 11 studies) for long travel time or distance to the first provider and patient delay, which the studies split at the median. The model turns it into a longer mean delay assuming exponentially distributed delays (see delayRatioFromOR in access.ts). |
| Hazard ratio for stopping treatment early when living 10 km or more from the clinic | `distanceStopHR` | 6.06 | hazard ratio | 2.33–15.8 | [Watumo et al. 2022, BMC Public Health 22:976 (predictors of loss to follow-up, southern Ethiopia)](https://doi.org/10.1186/s12889-022-13390-8) | Adjusted HR 6.06 (95% CI 2.33–15.81) for loss to follow-up at ≥ 10 km vs < 10 km; 20.5% vs 2.4% were lost. One cohort (402 adults); a Kampala study found the opposite direction, so the range is wide. |
| Share of households facing catastrophic costs from TB | `catastrophicCostShare` | 0.5 | proportion | 0.39–0.5 | [WHO Tuberculosis fact sheet](https://www.who.int/news-room/fact-sheets/detail/tuberculosis) | WHO: “about 50% of people treated for TB and their households face total costs … that are catastrophic (>20% of total household income).” Low end: 39% of households in Wingfield 2014 (Lima). |
| Odds of an adverse treatment outcome when costs are catastrophic | `costStopOR` | 1.7 | odds ratio | 1.1–2.6 | [Wingfield et al. 2014, PLoS Med 11(7):e1001675 (catastrophic costs and adverse TB outcome, Peru)](https://doi.org/10.1371/journal.pmed.1001675) | Adjusted OR 1.7 (95% CI 1.1–2.6) for death, abandonment, failure or recurrence when costs reached ≥ 20% of household income. Applied to stopping treatment early. |
| Odds of a longer-than-median patient delay for low-income patients | `costDelayOR` | 1.23 | odds ratio | 1.02–1.49 | [Cai et al. 2015, PLoS One 10(3):e0120088 (factors in TB patient and provider delay in Asia, meta-analysis)](https://doi.org/10.1371/journal.pone.0120088) | Pooled OR 1.23 (95% CI 1.02–1.49, 19 studies) for low income and patient delay. Applied to households facing catastrophic costs, which stand in for low-income households. |
| Odds of treatment success with cash support during treatment | `cashSupportOR` | 1.77 | odds ratio | 1.57–2.01 | [Richterman et al. 2018, Bull World Health Organ 96:471 (cash interventions and TB outcomes, meta-analysis)](https://doi.org/10.2471/BLT.18.208959) | Pooled OR 1.77 (95% CI 1.57–2.01) for a positive outcome with TB-specific cash transfers (studies at high risk of bias excluded). Applied by dividing the odds of stopping treatment early; deaths on treatment are unchanged. |
| Share of the extra risk from distance removed by outreach | `outreachShare` | 0.5 | proportion | 0.25–1 | **ASSUMPTION** | ASSUMPTION: community health workers who visit far hamlets halve the extra delay and the extra drop-out that come from distance. No study measured this directly. |

## Setting

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Home air volume (shared by the household at night) | `homeVolume` | 60 | m³ | 35–100 | **ASSUMPTION** | ASSUMPTION: a small two-room home, about 24 m² × 2.5 m. Everyone in the household shares this air at night and in the evening. |
| Workplace air volume per worker | `workplaceVolumePerPerson` | 12 | m³/person | 8–20 | **ASSUMPTION** | ASSUMPTION: workshops, the sawmill shed, shops and offices. A workplace of 30 has about 360 m³. |
| Covered market air volume | `marketVolume` | 3000 | m³ | 2000–6000 | **ASSUMPTION** | ASSUMPTION: one covered market hall, open twice a week. |
| Clinic consulting room air volume | `clinicVolume` | 40 | m³ | 30–60 | **ASSUMPTION** | ASSUMPTION. Ventilated at the mechanical guideline rate (achMechanical). Clinic staff share it with each patient at diagnosis. |
| Share of daytime hours with windows open (homes, workplaces, market) | `dayWindowsOpenShare` | 0.5 | proportion | 0.2–0.8 | **ASSUMPTION** | ASSUMPTION. Air changes alternate between the sourced closed (1.6 ACH) and open (28 ACH) values in this proportion. |
| Share of nights with home windows open (baseline) | `nightWindowsOpenShare` | 0 | proportion | 0–0.5 | **ASSUMPTION** | ASSUMPTION: homes keep windows shut at night (cold, security). The ventilation slider changes this. |

## Probability of infection per infectious contact-hour, by setting

Wells-Riley: P = 1 − exp(−q·p·t / Q), with q = 1.25 quanta/h, p = 0.6 m³/h, t = 1 h and Q = ACH × room volume (Escombe 2007). One untreated case of average infectiousness, one susceptible person.

| Setting | Volume (m³) | Windows closed | Windows open | Mechanical (12 ACH) |
|---|---|---|---|---|
| Home | 60 | 0.78% | 0.045% | 0.10% |
| Workplace of 30 | 360 | 0.13% | 0.0074% | 0.017% |
| Covered market | 3000 | 0.016% | 0.00089% | 0.0021% |
| Clinic consulting room | 40 | 1.2% | 0.067% | 0.16% |

A night (9 h) in a closed-up home with an untreated family member therefore carries a risk of about 6.8%; with the windows open it is about 0.40%. Infectiousness varies a lot between people (`infectiousnessShape`), so these are averages.

## Consistency checks against other sources

- **Share of new infections that progress early:** ε/(ε+κ) = 4.8%, reached within a mean of 174 days. This agrees with Behr et al. 2018 ([BMJ](https://doi.org/10.1136/bmj.k2738)): the incubation period of active TB is "typically 3-9 months and almost always under two years", and 97% of contact cases occur within two years.
- **Lifetime risk:** early progression plus 50 years of late reactivation at ν = 0.0012/yr gives about 10%, close to WHO's "5–10% of those who are infected will develop active TB disease over their lifetime" (quoted in Behr 2018).
- **Untreated disease:** self-cure + death = 0.33/yr, i.e. mean duration 3.03 years and 70% eventually dying, matching Tiemersma 2011 (about 3 years; 70% 10-year case fatality for smear-positive TB).

## Where sources differ

- **Self-cure and untreated mortality:** Tiemersma 2011 implies 0.1/yr and 0.23/yr; Ragonnet 2022 uses 0.18–0.29/yr and 0.34–0.45/yr for smear-positive TB (a shorter, more lethal course). The model uses Tiemersma and puts Ragonnet at the top of the range.
- **Latency by age:** Ragonnet 2017 (via Ragonnet 2022) gives much faster stabilisation and early progression for ages 0–14 than for 15+. The town models residents aged 15 and over only, with the 15+ values (see DECISIONS.md).
- **Infectiousness (quanta/h):** Riley’s ward average 1.25, Escombe’s HIV-positive ward 8.2 (6× higher), an office outbreak 13, and single outliers above 200. The default is the conservative Riley average.
- **Preventive treatment efficacy:** IUAT (24 weeks of isoniazid) about two-thirds; Cochrane pooled RR 0.40 (60% efficacy). Completion ranges from 69% (9 months isoniazid) to 82% (3HP).
- **Treatment success:** 81% (2016) → 88% (2023) in WHO 2025; WHO 2026 reports 90%.
- **Distance and dropping out of treatment:** Watumo 2022 (southern Ethiopia) found 6 times the hazard at ≥ 10 km; a Kampala cohort (Kim et al. 2020, not used) found people living 2 km or more away were *less* likely to be lost to follow-up but more likely to die. The model uses Watumo, with its wide confidence interval as the range.
- **Catastrophic costs:** WHO reports about 50% of TB-affected households worldwide; Wingfield 2014 found 39% in Lima. The model uses 50% with 39% as the low end.

## How the access effects are applied

- **Delay.** Studies report the odds of a longer-than-median delay. Assuming exponentially distributed delays, an odds ratio OR becomes a ratio of mean delays ln 2 / −ln(OR/(1+OR)): distance OR 1.39 → ×1.28, low income OR 1.23 → ×1.16.
- **Stopping treatment early.** Distance acts as a hazard ratio on the share who stop: P = 1 − (1 − P₀)^HR. Catastrophic costs and cash support multiply or divide the odds.
- **Calibration.** The diagnosis delay and adherence levers are town averages (Bello 2019 pooled a mean over all patients; WHO treatment success is an average over all patients). The model finds the values for a household near the clinic without catastrophic costs so that the town averages match the levers, then applies the ratios above. Cash support and outreach then change the averages.

| Household (baseline levers) | Mean delay to diagnosis | Finish treatment | Stop early | Die on treatment |
|---|---|---|---|---|
| Near the clinic, costs manageable | 74 days | 95% | 2.9% | 2.4% |
| Near the clinic, catastrophic costs | 86 days | 93% | 4.8% | 2.4% |
| 10 km or more away, costs manageable | 95 days | 81% | 16% | 2.4% |
| 10 km or more away, catastrophic costs | 110 days | 73% | 25% | 2.4% |
| **Town average** | 88 days | 88% | 9.6% | 2.4% |

For comparison, Watumo 2022 observed 2.4% lost to follow-up below 10 km and 20.5% at 10 km or more.
