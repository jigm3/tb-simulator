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
| Rate of moving from early to late latency (age 15+) | `stabilizationRate` | 2 | per year | 2–4.4 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | κ = 2/yr for age 15+ (4.4/yr for ages 0–14). The neighborhood models adults 15+ only; see DECISIONS.md. Mean early-latent stay ≈ 1/(κ+ε) ≈ 0.48 yr. |
| Rate of rapid progression from early latency to active TB (age 15+) | `earlyProgressionRate` | 0.1 | per year | 0.05–0.2 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ε = 0.1/yr for 15+. With κ = 2/yr, ε/(ε+κ) ≈ 4.8% of new infections progress early. Range uses the source’s 0.5–2 uncertainty multiplier on progression rates. |
| Rate of reactivation from late latency (age 15+) | `lateReactivationRate` | 1.2e-3 | per year | 6.0e-4–2.4e-3 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | ν = 1.2×10⁻³/yr for 15+. Range uses the 0.5–2 multiplier. |
| Rate of natural recovery (self-cure) from untreated active TB | `selfCureRate` | 0.1 | per year | 0.1–0.29 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | Duration ≈ 3 years to cure or death and 10-year case fatality ≈ 70% (smear-positive) → total exit 1/3 per yr, of which 30% cure → 0.1/yr. Ragonnet 2022 uses 0.18–0.29/yr (upper end of range): sources differ. |
| TB death rate in untreated active TB | `untreatedMortalityRate` | 0.23 | per year | 0.23–0.45 | [Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB)](https://doi.org/10.1371/journal.pone.0017601) | 70% of a 1/3-per-year exit rate ≈ 0.23/yr. Ragonnet 2022 uses 0.34–0.45/yr for smear-positive TB (upper end of range): sources differ. |
| Share of residents with long-standing latent infection at day 0 | `initialLatentPrevalence` | 0.086 | proportion | 0.027–0.25 | [NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | Calibrated, not measured: the citywide model (city.ts) fitted to the borough case counts in NYC Health’s annual reports gives a late-latent share of about 3% (Staten Island) to 8.6% (Queens, the borough with the highest reported rate). The neighborhood uses the highest borough value. Upper end of range: WHO’s global “about a quarter”. |
| Deaths from other causes (citywide model) | `backgroundMortalityRate` | 0.0125 | per year | 0.01–0.015 | **ASSUMPTION** | ASSUMPTION: one over a life expectancy of about 80 years. Used only in the citywide model, where deaths are replaced by new never-infected residents so each borough’s population stays constant. |

## Diagnosis & treatment

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Days from becoming infectious to starting treatment (no extra case finding) | `diagnosisDelayDays` | 88 | days | 81–94 | [Bello et al. 2019, BMC Public Health 19:820 (systematic review of TB diagnostic delays)](https://doi.org/10.1186/s12889-019-7026-4) | Pooled mean total delay 87.6 days (95% CI 81.4–93.9), a global review: no New York City figure was found. Heterogeneity was very large (I² > 95%), so the UI slider spans 14–180 days. |
| Standard treatment duration | `treatmentDurationDays` | 182 | days | 120–182 | [WHO Tuberculosis fact sheet](https://www.who.int/news-room/fact-sheets/detail/tuberculosis) | Drug-susceptible TB medicines “need to be taken daily for 4–6 months”; the model uses the standard 6-month regimen. |
| Days a patient stays infectious after starting effective treatment | `infectiousDaysOnTreatment` | 14 | days | 7–21 | [Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39)](https://doi.org/10.1093/ije/dyac045) | Relative infectiousness during treatment 0.08, “based on the assumption that patients are infectious for the first 2 weeks of a 6-month regimen”. Range is an ASSUMPTION. |
| Share of people on TB treatment who complete it (NYC) | `treatmentCompletion` | 0.83 | proportion | 0.82–0.86 | [NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | Completed treatment: 83% of the 2024 cohort (n = 832), Figure 18. Earlier cohorts ranged from 82% (2018, 2021) to 86% (2014–2016). This is the default for the completion slider. |
| Share of people on TB treatment who die before finishing (NYC) | `treatmentDeathShare` | 0.06 | proportion | 0.04–0.08 | [NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | “Died 6%” in the 2024 treatment cohort (Figure 18). Range is an ASSUMPTION. The rest of the non-completers (lost to follow-up 7%, and other outcomes) are treated as stopping early. |
| Relapse risk after completing a 6-month rifampin regimen | `relapseAfterCompletion` | 0.038 | proportion | 0.029–0.047 | [Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis)](https://doi.org/10.1371/journal.pmed.1000146) | Pooled relapse 3.8% (95% CI 2.9–4.7) with 6–7 months of rifampin. |
| Relapse risk after incomplete treatment | `relapseAfterIncomplete` | 0.16 | proportion | 0.111–0.209 | [Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis)](https://doi.org/10.1371/journal.pmed.1000146) | Proxy: pooled relapse 16.0% (95% CI 11.1–20.9) when rifampin was given for only 1–2 months. Using a short regimen as a stand-in for stopping early is a modelling choice (DECISIONS.md). |
| Mean time from end of treatment to relapse (for those who relapse) | `relapseMeanDays` | 365 | days | 180–730 | **ASSUMPTION** | ASSUMPTION: relapse risk is spread over time with a mean of one year. |

## Prevention & screening

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Sensitivity of chest X-ray screening (abnormality suggestive of TB) | `screenSensitivityCXR` | 0.848 | proportion | 0.767–0.904 | [van't Hoog et al. 2022, Cochrane CD010890 (symptom and chest X-ray screening accuracy)](https://doi.org/10.1002/14651858.CD010890.pub2) | Summary sensitivity 84.8% (95% CI 76.7–90.4); “any CXR abnormality” reached 94.7%. Screen-positives are assumed to be confirmed and treated. |
| Sensitivity of the blood test for TB infection (QuantiFERON-TB Gold In-Tube) | `igraSensitivity` | 0.7 | proportion | 0.63–0.78 | [Pai, Zwerling & Menzies 2008, Ann Intern Med 149(3):177 (T-cell assays for latent TB, systematic review)](https://doi.org/10.7326/0003-4819-149-3-200808050-00241) | Pooled sensitivity 70% (95% CI 63–78), measured in confirmed active TB because latent infection has no gold standard. Specificity 99% without BCG, so false positives are ignored. |
| Efficacy of preventive treatment in clearing latent infection (completers) | `tptEfficacy` | 0.65 | proportion | 0.48–0.69 | [IUAT Committee on Prophylaxis 1982, Bull WHO 60(4):555 (isoniazid preventive therapy trial)](https://pmc.ncbi.nlm.nih.gov/articles/PMC2536088/) | 24 weeks of isoniazid “eliminated two-thirds of the tuberculosis risk” (IUAT). Range: Cochrane RR 0.40 (95% CI 0.31–0.52) → 48–69% efficacy (Smieja 2000). |
| Completion of 9 months of daily isoniazid (9H), NYC chest centers | `tptCompletion9H` | 0.34 | proportion | 0.34–0.69 | [Stennis et al. 2016, Clin Infect Dis 62(1):53 (3HP in New York City Health Department clinics)](https://doi.org/10.1093/cid/civ766) | Historical completion 34% with self-administered 9H in NYC Health Department clinics (“historically been low (<50%)”). Upper end: 69.0% in the PREVENT TB trial (Sterling 2011). |
| Completion of 3 months of weekly isoniazid and rifapentine (3HP), in-person observation, NYC | `tptCompletion3HP` | 0.65 | proportion | 0.65–0.821 | [Stennis et al. 2016, Clin Infect Dis 62(1):53 (3HP in New York City Health Department clinics)](https://doi.org/10.1093/cid/civ766) | “treatment completion increased significantly (65% vs 34%)” with clinic-observed 3HP at two NYC chest clinics in 2013. Upper end: 82.1% in the PREVENT TB trial (Sterling 2011). |
| Completion of 3HP observed by video, NYC | `tptCompletion3HPVideo` | 0.88 | proportion | 0.75–0.88 | [Lam et al. 2018, J Med Internet Res 20(11):e287 (video-observed 3HP, NYC Health Department clinics)](https://doi.org/10.2196/jmir.9825) | 88% (44/50) with video-observed 3HP vs 64.9% (196/302) with clinic observation, four NYC Health Department clinics. Used for 3HP when the VDOT lever is on. Lower end of range is an ASSUMPTION (small study). |
| Completion of 4 months of daily rifampin (4R), NYC | `tptCompletion4R` | 0.491 | proportion | 0.467–0.514 | [Menzies et al. 2018, NEJM 379:440 (4 months of rifampin vs 9 months of isoniazid)](https://doi.org/10.1056/NEJMoa1714283) | Derived: the trial found completion 15.1 percentage points higher with 4R than with 9H (95% CI 12.7–17.4), added to the NYC 9H value (34%). Applying a trial difference to NYC is a modelling choice (DECISIONS.md). Efficacy was non-inferior, so all regimens share tptEfficacy. |
| Share of people with a positive TB infection test who complete the referral for evaluation | `ltbiReferralCompletion` | 0.62 | proportion | 0.5–0.72 | [Campbell et al. 2025, Open Forum Infect Dis 12(7):ofaf347 (travel time and the latent TB care cascade, Boston)](https://doi.org/10.1093/ofid/ofaf347) | Boston safety-net system: 72% were referred, of whom 62% completed the referral. Range is an ASSUMPTION. |
| Share of people evaluated for latent TB who start preventive treatment | `ltbiTreatmentStart` | 0.74 | proportion | 0.6–0.85 | [Campbell et al. 2025, Open Forum Infect Dis 12(7):ofaf347 (travel time and the latent TB care cascade, Boston)](https://doi.org/10.1093/ofid/ofaf347) | 74% of those who completed referral started treatment (Boston). Range is an ASSUMPTION. |
| Share of residents tested for TB infection each year when testing is promoted | `ltbiTestUptake` | 0.25 | proportion per year | 0.1–0.5 | **ASSUMPTION** | ASSUMPTION: no source gives the reach of a neighborhood testing campaign in NYC. |
| Share of named contacts who are evaluated (NYC) | `contactEvaluatedShare` | 0.68 | proportion | 0.68–0.86 | [NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | CDC performance measure for NYC, 2024: 68% of contacts evaluated (Table 2). It was 81–86% in 2008–2018 (earlier reports). Default for the contact-investigation slider. |
| Share of infected contacts who start preventive treatment (NYC) | `contactTreatmentStart` | 0.92 | proportion | 0.74–0.92 | [NYC Health, New York City Annual Tuberculosis (TB) Summary 2025 (Bureau of Tuberculosis Control, 2026)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | CDC performance measure for NYC, 2024: 92% of infected contacts started treatment (Table 2); it was 74–92% from 2008 to 2024. |

## Access to care

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Travel time to care above which the sourced access effects apply | `travelFarMinutes` | 30 | minutes, one way | 30–30 | [Liu et al. 2026, Front Public Health 14:1832410 (factors in TB patient delay, meta-analysis)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13407767/) | The meta-analysis compared “time of arrival at health services (>30 min vs <30 min)”. In Campbell 2025 (Boston) the furthest quartile started near 29 minutes (median 21.5, IQR 14.9–29.0). |
| Odds of a long patient delay when care is more than 30 minutes away | `travelDelayOR` | 1.34 | odds ratio | 1.03–1.74 | [Liu et al. 2026, Front Public Health 14:1832410 (factors in TB patient delay, meta-analysis)](https://pmc.ncbi.nlm.nih.gov/articles/PMC13407767/) | Pooled OR 1.34 (95% CI 1.03–1.74; 4 studies, 764 patients) for patient delay over 2 weeks. No high-income study was found. The model turns it into a longer mean delay assuming exponential delays (delayRatioFromOR in access.ts). |
| Odds of stopping TB treatment early when care is far (in-person observation) | `travelStopOR` | 1.91 | odds ratio | 1–2.84 | [McNabb et al. 2024, BMC Public Health 24:578 (distance and loss to follow-up, South Africa)](https://doi.org/10.1186/s12889-024-17924-0) | Adjusted OR 1.91 (95% CI 1.28–2.84) for loss to follow-up at more than 60 km vs 20 km or less, South Africa. Distance in a rural setting stands in for travel time in NYC (ASSUMPTION about transfer); a Kampala cohort found the opposite direction, so the range starts at no effect. |
| Odds of completing a latent TB referral, furthest vs nearest travel time | `travelReferralOR` | 0.76 | odds ratio | 0.71–0.82 | [Campbell et al. 2025, Open Forum Infect Dis 12(7):ofaf347 (travel time and the latent TB care cascade, Boston)](https://doi.org/10.1093/ofid/ofaf347) | “Longer travel times were associated with lower odds of referral completion (furthest vs nearest quartiles: adjusted odds ratio, 0.76 [95% confidence interval, .71–.82])” (Boston). Applied to contact evaluation and latent TB referrals. |
| Odds of completing TB treatment with video DOT vs in-person DOT | `vdotCompletionOR` | 1 | odds ratio | 1–2.42 | [Chuck et al. 2016, Int J Tuberc Lung Dis 20(5):588 (video directly observed therapy in New York City)](https://doi.org/10.5588/ijtld.15.0738) | In NYC, “treatment completion with VDOT was similar to that with in-person DOT (96% vs. 97%, P = 0.63)”, so no direct effect. Upper end: NYC telehealth patients completed 95% (333/352) vs 88% (254/289) in clinic (Gao 2025), OR 2.42 computed from those counts. In the model VDOT helps by removing the travel effect on stopping treatment. |

## Setting

| Parameter | Key | Value | Unit | Range | Source | Notes |
|---|---|---|---|---|---|---|
| Home air volume (shared by the household at night) | `homeVolume` | 60 | m³ | 35–100 | **ASSUMPTION** | ASSUMPTION: a small apartment, about 24 m² × 2.5 m. Everyone in the household shares this air at night and when at home in the day. |
| Workplace air volume per worker | `workplaceVolumePerPerson` | 12 | m³/person | 8–20 | **ASSUMPTION** | ASSUMPTION: the warehouse, restaurant, supermarket, office and garage. A workplace of 30 has about 360 m³. |
| Chest center examination room air volume | `clinicVolume` | 40 | m³ | 30–60 | **ASSUMPTION** | ASSUMPTION. Ventilated at the mechanical guideline rate (achMechanical). Chest center staff share it with each patient at diagnosis. |
| Share of daytime hours with windows open (apartments and workplaces) | `dayWindowsOpenShare` | 0.5 | proportion | 0.2–0.8 | **ASSUMPTION** | ASSUMPTION. Air changes alternate between the sourced closed (1.6 ACH) and open (28 ACH) values in this proportion. |
| Share of nights with home windows open (baseline) | `nightWindowsOpenShare` | 0 | proportion | 0–0.5 | **ASSUMPTION** | ASSUMPTION: apartments keep windows shut at night. |
| Air volume of one subway car | `subwayCarVolume` | 130 | m³ | 100–160 | **ASSUMPTION** | ASSUMPTION: a car about 18 m long, 3 m wide and 2.4 m high. The neighborhood’s commuters spread over 16 cars at each rush hour. |
| Air changes per hour in a subway car | `achSubway` | 18 | ACH | 6–30 | **ASSUMPTION** | ASSUMPTION: mechanically ventilated, with doors opening at stations. No measured value was opened. |
| Shelter dormitory air volume per bed | `dormVolumePerBed` | 15 | m³/bed | 10–25 | **ASSUMPTION** | ASSUMPTION: about 6 m² of floor per bed and a 2.5 m ceiling; 14 beds per room. |
| Shelter day room air volume | `shelterDayRoomVolume` | 600 | m³ | 400–1000 | **ASSUMPTION** | ASSUMPTION: one shared day room of about 240 m² for residents who are not at work, and the shelter staff. |
| Air changes per hour in the shelter (dormitories and day room) | `achShelter` | 3 | ACH | 1.6–6 | **ASSUMPTION** | ASSUMPTION: windows mostly shut with some mechanical ventilation. The low end is the sourced closed-window value. |

## Probability of infection per infectious contact-hour, by setting

Wells-Riley: P = 1 − exp(−q·p·t / Q), with q = 1.25 quanta/h, p = 0.6 m³/h, t = 1 h and Q = ACH × room volume (Escombe 2007). One untreated case of average infectiousness, one susceptible person.

| Setting | Volume (m³) | Windows closed | Windows open | Mechanical (12 ACH) |
|---|---|---|---|---|
| Apartment | 60 | 0.78% | 0.045% | 0.10% |
| Workplace of 30 | 360 | 0.13% | 0.0074% | 0.017% |
| Subway car | 130 | 0.36% | 0.021% | 0.048% |
| Shelter dormitory room (14 beds) | 210 | 0.22% | 0.013% | 0.030% |
| Shelter day room | 600 | 0.078% | 0.0045% | 0.010% |
| Chest center examination room | 40 | 1.2% | 0.067% | 0.16% |

A night (9 h) in a closed-up apartment with an untreated family member therefore carries a risk of about 6.8%; with the windows open it is about 0.40%. Infectiousness varies a lot between people (`infectiousnessShape`), so these are averages.

## Consistency checks against other sources

- **Share of new infections that progress early:** ε/(ε+κ) = 4.8%, reached within a mean of 174 days. This agrees with Behr et al. 2018 ([BMJ](https://doi.org/10.1136/bmj.k2738)): the incubation period of active TB is "typically 3-9 months and almost always under two years", and 97% of contact cases occur within two years.
- **Lifetime risk:** early progression plus 50 years of late reactivation at ν = 0.0012/yr gives about 10%, close to WHO's "5–10% of those who are infected will develop active TB disease over their lifetime" (quoted in Behr 2018).
- **Untreated disease:** self-cure + death = 0.33/yr, i.e. mean duration 3.03 years and 70% eventually dying, matching Tiemersma 2011 (about 3 years; 70% 10-year case fatality for smear-positive TB).

## Where sources differ

- **Self-cure and untreated mortality:** Tiemersma 2011 implies 0.1/yr and 0.23/yr; Ragonnet 2022 uses 0.18–0.29/yr and 0.34–0.45/yr for smear-positive TB (a shorter, more lethal course). The model uses Tiemersma and puts Ragonnet at the top of the range.
- **Latency by age:** Ragonnet 2017 (via Ragonnet 2022) gives much faster stabilisation and early progression for ages 0–14 than for 15+. The neighborhood models residents aged 15 and over only, with the 15+ values (see DECISIONS.md).
- **Infectiousness (quanta/h):** Riley’s ward average 1.25, Escombe’s HIV-positive ward 8.2 (6× higher), an office outbreak 13, and single outliers above 200. The default is the conservative Riley average.
- **Preventive treatment efficacy:** IUAT (24 weeks of isoniazid) about two-thirds; Cochrane pooled RR 0.40 (60% efficacy). 3HP and 4R were non-inferior to 9H in trials (Sterling 2011, Menzies 2018), so all regimens share one efficacy.
- **Preventive treatment completion:** trials report 69% (9H) and 82.1% (3HP) (Sterling 2011); NYC chest centers reported 34% (9H, historical) and 65% (3HP, clinic-observed) (Stennis 2016), and 88% for video-observed 3HP (Lam 2018). The model uses the NYC values and puts the trial values at the other end of each range.
- **Video DOT:** in NYC, completion with VDOT was similar to in-person DOT (96% vs 97%, Chuck 2016); NYC telehealth patients completed more often (95% vs 88%, Gao 2025); in England, video observation more than doubled the share with ≥ 80% of doses observed (Story 2019, not used directly). The model gives VDOT no direct effect on completion and lets it remove the travel-time effect.
- **Travel and dropping out of treatment:** no high-income study was found. McNabb 2024 (South Africa) found adjusted OR 1.91 at more than 60 km; a Kampala cohort (Robsky 2020, not used) found people living 2 km or more away were *less* likely to be lost to follow-up. The model uses McNabb with the range starting at no effect.

## How the access effects are applied

- **Travel time.** Each building has a one-way travel time to the chest center (an ASSUMPTION about the invented map). Closing the chest center adds 40 minutes for everyone (the next one is further by subway). The sourced effects apply at 30 minutes or more (Liu 2026 compared more and less than 30 minutes).
- **Delay.** Studies report the odds of a long delay. Assuming exponentially distributed delays and a cut-off near the median, an odds ratio OR becomes a ratio of mean delays ln 2 / −ln(OR/(1+OR)): travel OR 1.34 → ×1.24.
- **Stopping treatment early and latent TB referrals.** Being far multiplies the odds of stopping treatment (in-person observation) and the odds of completing a latent TB referral or a contact evaluation. VDOT removes the travel effect on stopping treatment.
- **Calibration.** The diagnosis delay and completion levers are neighborhood averages with the chest center open. The model finds the values for a resident near care so that the averages match the levers, then applies the ratios above. Closing the chest center or adding VDOT then changes the averages.

| Residents (baseline levers) | Travel, one way | Mean delay to diagnosis | Finish treatment | Stop early |
|---|---|---|---|---|
| Chest center side of the expressway, center open | 15 min | 84 days | 84% | 9.7% |
| Across the expressway (360 residents), center open | 57 min | 105 days | 77% | 17% |
| Chest center side, center closed | 55 min | 105 days | 77% | 17% |
| Across the expressway, center closed | 97 min | 105 days | 77% | 17% |
| **Neighborhood average, open** | | 88 days | 83% | 11% |
| **Neighborhood average, closed** | | 105 days | 77% | 17% |
