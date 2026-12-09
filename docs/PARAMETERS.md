# Model parameters

_Generated from `src/model/params.ts` by `npm run docs:params`. Do not edit by hand._

Every value comes from a source that was opened while building the model, or is marked **ASSUMPTION**. Assumptions carry a badge in the app. Rates are per person.

## Transmission

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Infectious quanta emitted per hour by an untreated case | `quantaPerHour` | 1.25 | quanta/h | 0.3–13 | [Escombe et al. 2008, PLoS Med 5(9):e188 (infectiousness of TB patients, guinea-pig air sampling)](https://doi.org/10.1371/journal.pmed.0050188) | Average over all patients in Riley’s 1950s ward studies (q = 1.25), as reported by Escombe 2008. Range: q = 0.3 predicted for smear-negative cases treated promptly (Escombe regression) to q = 13 for an untreated office worker (Nardell 1991, cited by Escombe). |
| Pulmonary ventilation rate of a susceptible person | `breathingRate` | 0.6 | m³/h | 0.5–0.7 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Value used in the Wells-Riley equation by Escombe 2007 (citing Nardell 1991). Range ±0.1 is an ASSUMPTION for sensitivity analysis. |
| Air changes per hour, windows and doors closed | `achWindowsClosed` | 1.6 | ACH | 1–3 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Opening windows gave a median 28 ACH, “18 times that with windows and doors closed” → 28 / 18 ≈ 1.6 ACH. Range is an ASSUMPTION. |
| Air changes per hour, mechanical ventilation (guideline level) | `achMechanical` | 12 | ACH | 6–12 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Guidelines recommend 6–12 ACH for TB control in high-risk health-care settings (cited in Escombe 2007). Used for the clinic isolation room. |
| Air changes per hour, windows and doors fully open | `achWindowsOpen` | 28 | ACH | 17–40 | [Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals)](https://doi.org/10.1371/journal.pmed.0040068) | Median of 70 naturally ventilated rooms with windows/doors open; modern vs pre-1950 buildings gave 17 vs 40 ACH. |
| Between-case variation in infectiousness (gamma shape k) | `infectiousnessShape` | 0.5 | shape (mean 1) | 0.2–2 | **ASSUMPTION** (context: [link](https://doi.org/10.1371/journal.pmed.0050188)) | Each case’s quanta rate is multiplied by a gamma(k, 1/k) draw. Escombe 2008 found marked variability (8.5% of admissions caused 98% of animal infections), but the value of k itself is an ASSUMPTION. |
| Relative risk of progressive TB after reinfection if already latently infected | `reinfectionRRLatent` | 0.21 | relative risk | 0.14–0.3 | [Andrews et al. 2012, Clin Infect Dis 54(6):784 (progression after reinfection)](https://doi.org/10.1093/cid/cir951) | Adjusted incidence rate ratio 0.21 (95% CI 0.14–0.30): latent infection gives 79% protection. Applied to reinfection of late-latent people. |
| Relative risk of reinfection after recovery | `reinfectionRRRecovered` | 0.21 | relative risk | 0.2–1 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | Ragonnet 2022 uses 0.2–1 (prior range). The point value 0.21 reuses Andrews 2012 for latent infection; that choice is logged in DECISIONS.md. |

## Natural history

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Rate of moving from early to late latency (age 15+) | `stabilizationRate` | 2 | per year | 2–4.4 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | κ = 2/yr for age 15+ (4.4/yr for ages 0–14). Students are treated as 15+; see DECISIONS.md. Mean early-latent stay ≈ 1/(κ+ε) ≈ 0.48 yr. |
| Rate of rapid progression from early latency to active TB (age 15+) | `earlyProgressionRate` | 0.1 | per year | 0.05–0.2 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ε = 0.1/yr for 15+. With κ = 2/yr, ε/(ε+κ) ≈ 4.8% of new infections progress early. Range uses the source’s 0.5–2 uncertainty multiplier on progression rates. |
| Rate of reactivation from late latency (age 15+) | `lateReactivationRate` | 1.2e-3 | per year | 6.0e-4–2.4e-3 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ν = 1.2×10⁻³/yr for 15+. Range uses the 0.5–2 multiplier. |
| Rate of natural recovery (self-cure) from untreated active TB | `selfCureRate` | 0.1 | per year | 0.1–0.29 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | Duration ≈ 3 years to cure or death and 10-year case fatality ≈ 70% (smear-positive) → total exit 1/3 per yr, of which 30% cure → 0.1/yr. Ragonnet 2022 uses 0.18–0.29/yr (upper end of range): sources differ. |
| TB death rate in untreated active TB | `untreatedMortalityRate` | 0.23 | per year | 0.23–0.45 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | 70% of a 1/3-per-year exit rate ≈ 0.23/yr. Ragonnet 2022 uses 0.34–0.45/yr for smear-positive TB (upper end of range): sources differ. |
| Share of people already latently infected at day 0 | `initialLatentPrevalence` | 0.25 | proportion | 0.1–0.4 | [WHO Tuberculosis fact sheet](https://www.who.int/news-room/fact-sheets/detail/tuberculosis) | “About a quarter of the global population is estimated to have been infected with TB bacteria.” School populations vary; the range is an ASSUMPTION. All start in late latency. |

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

## Setting

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Dorm bedroom air volume | `bedroomVolume` | 90 | m³ | 60–120 | **ASSUMPTION** | ASSUMPTION: about 6 × 5 × 3 m. The crowding slider changes how many students share this volume. |
| Dorm common room air volume | `commonRoomVolume` | 300 | m³ | 200–450 | **ASSUMPTION** | ASSUMPTION: one shared lounge per dorm, used in the evening. |
| Classroom air volume | `classroomVolume` | 180 | m³ | 140–240 | **ASSUMPTION** | ASSUMPTION: about 8 × 7.5 × 3 m for 25 students and a teacher. |
| Dining hall air volume | `diningVolume` | 1500 | m³ | 1000–2500 | **ASSUMPTION** | ASSUMPTION: one hall, meals in three sittings by year group. |
| Clinic isolation room air volume | `clinicVolume` | 40 | m³ | 30–60 | **ASSUMPTION** | ASSUMPTION. Ventilated at the mechanical guideline rate (achMechanical). |
| Share of daytime hours with windows open (classrooms, dining, common rooms) | `dayWindowsOpenShare` | 0.5 | proportion | 0.2–0.8 | **ASSUMPTION** | ASSUMPTION. Air changes alternate between the sourced closed (1.6 ACH) and open (28 ACH) values in this proportion. |
| Share of nights with dorm windows open (baseline) | `nightWindowsOpenShare` | 0 | proportion | 0–0.5 | **ASSUMPTION** | ASSUMPTION: baseline dorms keep windows shut at night (cold, security). The ventilation slider changes this. |
| Students per dorm bedroom (baseline) | `studentsPerBedroom` | 8 | students | 4–12 | **ASSUMPTION** | ASSUMPTION: illustrative crowding level. The crowding slider changes this. |

## Probability of infection per infectious contact-hour, by setting

Wells-Riley: P = 1 − exp(−q·p·t / Q), with q = 1.25 quanta/h, p = 0.6 m³/h, t = 1 h and Q = ACH × room volume (Escombe 2007). One untreated case of average infectiousness, one susceptible person.

| Setting | Volume (m³) | Windows closed | Windows open | Mechanical (12 ACH) |
|---|---|---|---|---|
| Dorm bedroom | 90 | 0.52% | 0.030% | 0.069% |
| Dorm common room | 300 | 0.16% | 0.0089% | 0.021% |
| Classroom | 180 | 0.26% | 0.015% | 0.035% |
| Dining hall | 1500 | 0.031% | 0.0018% | 0.0042% |
| Clinic isolation room | 40 | 1.2% | 0.067% | 0.16% |

A night (9 h) in a closed dorm bedroom with an untreated roommate therefore carries a risk of about 4.6%; with the windows open it is about 0.27%. Infectiousness varies a lot between people (`infectiousnessShape`), so these are averages.

## Consistency checks against other sources

- **Share of new infections that progress early:** ε/(ε+κ) = 4.8%, reached within a mean of 174 days. This agrees with Behr et al. 2018 ([BMJ](https://doi.org/10.1136/bmj.k2738)): the incubation period of active TB is "typically 3-9 months and almost always under two years", and 97% of contact cases occur within two years.
- **Lifetime risk:** early progression plus 50 years of late reactivation at ν = 0.0012/yr gives about 10%, close to WHO's "5–10% of those who are infected will develop active TB disease over their lifetime" (quoted in Behr 2018).
- **Untreated disease:** self-cure + death = 0.33/yr, i.e. mean duration 3.03 years and 70% eventually dying, matching Tiemersma 2011 (about 3 years; 70% 10-year case fatality for smear-positive TB).

## Where sources differ

- **Self-cure and untreated mortality:** Tiemersma 2011 implies 0.1/yr and 0.23/yr; Ragonnet 2022 uses 0.18–0.29/yr and 0.34–0.45/yr for smear-positive TB (a shorter, more lethal course). The model uses Tiemersma and puts Ragonnet at the top of the range.
- **Latency by age:** Ragonnet 2017 (via Ragonnet 2022) gives much faster stabilisation and early progression for ages 0–14 than for 15+. The school is modelled with the 15+ values (see DECISIONS.md).
- **Infectiousness (quanta/h):** Riley’s ward average 1.25, Escombe’s HIV-positive ward 8.2 (6× higher), an office outbreak 13, and single outliers above 200. The default is the conservative Riley average.
- **Preventive treatment efficacy:** IUAT (24 weeks of isoniazid) about two-thirds; Cochrane pooled RR 0.40 (60% efficacy). Completion ranges from 69% (9 months isoniazid) to 82% (3HP).
- **Treatment success:** 81% (2016) → 88% (2023) in WHO 2025; WHO 2026 reports 90%.
