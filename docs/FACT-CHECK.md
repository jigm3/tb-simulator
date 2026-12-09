# Fact-check log

Every number and factual claim in the app, checked against its opened source (task B1). Scope: every parameter in `src/model/params.ts` (value, range and note), every borough, citywide and neighborhood figure in `src/model/nycData.ts`, and every sourced statement in the explainer, the plan controls and their hints, the citywide chart notes, the guided tour, the infectiousness setting, the PNG export and the README.

## Method

- Claims were grouped by source and each source was opened: NYC Health PDFs through the web fetch tool and read as text with `pdftotext` (nyc.gov refuses plain `curl`; see BLOCKERS.md), journal articles on the publisher site or, where the publisher refused automated access, the same paper's PubMed Central or Europe PMC full text or abstract. Paywalled papers were checked against their abstracts; this is noted in each section.
- Each claim is marked MATCH (the number or statement was seen in the source), MISMATCH (the source says something different), or NOT FOUND (the cited source does not contain it). Every MISMATCH and NOT FOUND was fixed or removed; the Action column says how.
- Model outputs (fitted latent shares, errors, access-table numbers) are not facts from a source. They are listed at the end with the arithmetic behind any rounded statement.

## Summary of changes

| Change | Before | After |
|---|---|---|
| Windows-shut air changes | 1.6 ACH (derived as 28 ÷ 18) | 1.5 ACH, the value Escombe 2007 measured |
| Explainer, ventilation | "28 vs 1.6", "about 17 times faster" | "28 vs 1.5", "about 18 times faster" |
| Very infectious setting (8.2 quanta/h) | "untreated HIV-positive patients" | "the average HIV-positive TB patient on the ward" (many were on inadequate treatment) |
| Ragonnet 2022 citation | "Table 1" | "Table 2" |
| Chest centers' share of patients | "about half … are treated there" cited to the 2025 report | "In 2009–2011, 40–49% … were last seen at one", cited to the 2009–2011 summary |
| Chest centers | "free TB care"; "nine in 2009" | "at no cost to the patient, regardless of immigration or insurance status"; "nine at the start of 2009 and five by 2011" |
| Contacts evaluated | "68% of named contacts"; "81–86% in 2008–2018" | "68% of eligible contacts of infectious patients"; "79–86% in 2008–2018" |
| Historical NYC ranges | cited to the 2025 report only | cited to the 2012–2025 annual reports that publish them |
| WHO "1 in 4" | "carry TB infection" | "have been infected with TB" |
| WHO 88% | "88% of people treated" | "88% of people treated for drug-susceptible TB in 2023" |
| Menzies 2009 relapse | "after a full course vs a course of only 1–2 months" | "with 6–7 months of rifampin vs rifampin for only the first 1–2 months" |
| Blood test | "picks up about 70% of infections" | "detected about 70% of people with confirmed TB in studies, the usual stand-in for latent infection"; the note names the test (QuantiFERON-TB Gold In-Tube) |
| Preventive treatment | "a full course removes about two-thirds"; "finishing clears about 65% of latent infections" | "six months of isoniazid removed about two-thirds … and 60% across a review"; "finishing lowers the chance of developing TB by about 65%" |
| Travel and delay | "longer delays before diagnosis"; "from becoming infectious" | "longer delays before seeking care"; "from first symptoms" |
| McNabb 2024 | "a rural setting"; "a Kampala cohort found the opposite" | "KwaZulu-Natal and Eastern Cape", "people treated for drug-resistant TB"; "other African findings are mixed" |
| Lam 2018 | comparison group "four NYC clinics" | video group at four clinics in 2015 vs an earlier 2013 cohort |

## NYC borough, citywide and neighborhood data

**Re-check against local copies.** The fifteen NYC Health reports are downloaded into `docs/nyc-reports/`. `npm run check:reports` (`scripts/check-reports.ts`) extracts the cited page (± 2 pages) with `pdftotext` and checks that every borough count and rate (14 years, 130 values) and every citywide count and rate (R2025 Table 10, 30 values) appears there: "160 values checked against docs/nyc-reports/; 0 not found". The neighborhood range (1.2 to 32.5 per 100,000 against 8.4 citywide in 2025) was checked by hand on R2025 pp. 5, 27 and 28. In the 2009–2011 summary, printed p.17 (Figure 7) is PDF page 9 because the file is laid out as two-page spreads; the checker maps it.

Every report cited in `src/model/nycData.ts` was opened through the web fetch tool and read as text with `pdftotext`; figure bar labels and "(n=…)" counts were read off, and rates were cross-checked as cases ÷ population.

| Year | Values checked | Location | Verdict |
|---|---|---|---|
| 2011 | 5 counts, 5 rates | 2009–11 summary, Figure 7, p.17 | MATCH |
| 2012 | 5 counts, 5 rates | 2012 report, Figure 10, p.19 | MATCH |
| 2013 | 5 counts, 5 rates | 2013 report, Figure 9, p.19 | MATCH |
| 2014 | 5 rates; 5 counts | 2014 report, Figure 9, p.21; Table 5, Total column, p.27 | MATCH (page added to the source string) |
| 2015 | 5 counts, 5 rates | 2015 report, Figure 11, p.19 | MATCH |
| 2016 | 5 counts, 5 rates | 2016 report, Figure 14, p.20 | MATCH |
| 2017 | 5 counts, 5 rates | 2017 report, Figure 14, p.21 | MATCH |
| 2018 | 5 counts, 5 rates | 2018 report, Figure 13, p.23 | MATCH |
| 2019 | 5 counts, 5 rates | 2019 report, Figure 13, p.23 | MATCH |
| 2021 | 5 counts | 2022 report, Table 7, Total column, p.30 (total 529) | MATCH |
| 2022 | 5 counts, 5 rates | 2022 report, Figure 12, p.24 | MATCH |
| 2023 | 5 counts, 5 rates | 2023 report, Figure 12, p.26 | MATCH |
| 2024 | 5 counts | 2025 report, Table 9, Total column, p.36 (total 832) | MATCH |
| 2025 | 5 counts, 5 rates | 2025 report, Figure 14, p.28 | MATCH |
| 2011–2025 | citywide cases and rate, 30 values | 2025 report, Table 10, p.38 | MATCH |
| 2025 | neighborhood range 1.2–32.5, citywide 8.4, 15 above citywide | 2025 report, Figures 13–14, pp.27–28; summary p.5 | MATCH |
| 2020 | "the 2020 report has no borough table like the others" | 2020 report (a one-page infographic: citywide numbers and a shaded neighborhood map) | MATCH |

Notes, not errors: the 2025 report's Table 10 revises some earlier citywide figures (for example 2020: 445 cases, 5.4 per 100,000 in the 2020 report vs 444 and 5.0 in Table 10); the app follows Table 10 as stated. Borough rates in each year's figure use the Health Department's intercensal population estimates, while Table 10 uses decennial census data, so the two kinds of rate are on slightly different population bases. The model uses borough counts, not rates, for the fit; rates only set the implied population.

## NYC Health 2025 report and 2009–2011 summary

Read as text (pdftotext) from the PDFs saved by the web fetch tool. Page numbers are PDF pages, printed page in brackets.

| Claim | Where in app | Source location | Source says | Verdict | Action |
|---|---|---|---|---|---|
| Treatment completion 83%, 2024 cohort (n = 832) | `treatmentCompletion`; ControlsPanel | 2025 p.30, Fig 18 | "Completed treatment 83%" | MATCH | none |
| Completion range 82–86% in earlier years | `treatmentCompletion` range | not in 2025 report | — | NOT FOUND in cited source | see follow-up check |
| Died 6% (any cause) | `treatmentDeathShare`; ControlsPanel | 2025 p.30, Fig 18 | "Died 6%" (death prior to or during treatment, regardless of cause) | MATCH | none |
| Lost to follow-up 7%, other outcomes | `treatmentDeathShare` note | 2025 p.30, Fig 18 | "Lost to follow-up 7%; Moved outside of NYC 2%; …" | MATCH | none |
| 68% of contacts evaluated in 2024 | `contactEvaluatedShare`; Explainer; ControlsPanel | 2025 p.19 [18], Table 2 | "Eligible contacts evaluated 68%" (contacts of smear-positive patients) | MATCH, wording too broad | reworded to "eligible contacts of infectious patients" |
| 81–86% of contacts evaluated, 2008–2018 | `contactEvaluatedShare` note; ControlsPanel hint | not in 2025 report; 0911 p.5 gives 80% pooled for 2009–11 (all contacts) | — | NOT FOUND in cited source | see follow-up check |
| 92% of infected contacts started treatment | `contactTreatmentStart`; Explainer | 2025 p.19 [18], Table 2 | "Eligible contacts who initiated treatment for TB infection 92%" | MATCH | none |
| 74–92% started treatment, 2008–2024 | `contactTreatmentStart` range | not in 2025 report | — | NOT FOUND in cited source | see follow-up check |
| About half of TB patients treated at chest centers (cited to 2025) | Explainer §6 | 2025: not found (chest centers reported 5% of cases first). 0911 Table 5: last provider a chest center 46% (2009), 49% (2010), 40% (2011) | — | MISMATCH (wrong source and year) | re-cited to the 2009–2011 summary and dated |
| Three chest centers in 2025, in the Bronx, Brooklyn and Queens | Explainer §6 | 2025 p.10 [9] | "three Health Department chest centers located in the Bronx, Brooklyn, and Queens" | MATCH | none |
| Nine chest centers in 2009 | Explainer §6 | 0911 p.5 | "closure of four … chest centers between 2009 and 2011, reducing the number … from nine to five" | MATCH | added "five by 2011" |
| 42 neighborhoods | CityModel | 2025 p.27 Fig 13 | "42 United Hospital Fund (UHF) neighborhoods" | MATCH | none |
| Neighborhood rates 1.2–32.5 per 100,000 in 2025 | `NEIGHBORHOOD_RANGE`; CityModel | 2025 p.27 Fig 13, p.28 | lowest 1.2, highest 32.5 | MATCH | none |
| Citywide rate 8.4 | `NEIGHBORHOOD_RANGE` | 2025 p.21, p.38 Table 10 | "The 2025 TB rate was 8.4 per 100,000 people." | MATCH | none |
| 15 neighborhoods above citywide | `NEIGHBORHOOD_RANGE` | 2025 p.27 Fig 13, p.5 | "15 Number of neighborhoods with a TB rate higher than the citywide rate" | MATCH | source string corrected to Fig 13 p.27 and p.5 |
| Queens has the highest borough rate | params note; Explainer; CityModel | 2025 p.28 Fig 14 | Queens 12.5; Bronx 9.5; Brooklyn 8.4; Manhattan 4.8; SI 4.4 | MATCH | none |
| Latent share 8.6% / "1 in 12" | `initialLatentPrevalence`; Explainer; tour | whole report | no latent-prevalence estimate in the report | NOT FOUND (it is a model fit, labeled as such) | wording checked: the cite supports only "Queens, highest rate"; the WHO "about a quarter" is cited to WHO |
| No NYC figure for diagnostic delay | ControlsPanel; Explainer | 2025 p.19 [18], Table 2 | only "initiated TB treatment within 7 days of specimen collection 95%" | MATCH | none |

## Travel to care and VDOT

Opened: Liu 2026 (PMC13407767), McNabb 2024 (PMC10885440 full text), Campbell 2025 (PMC12216903 full text), Chuck 2016 (Europe PMC abstract, PMID 27084810), Gao 2025 (PMC12186896). Citation details (authors, journal, volume) all match.

| Claim | Where in app | Source location | Source says | Verdict | Action |
|---|---|---|---|---|---|
| Liu is a meta-analysis | Explainer §6 | Title, Methods | "a meta-analysis", PRISMA | MATCH | none |
| Travel > 30 min vs < 30 min | `travelFarMinutes` | Results | "time of arrival at health services (>30 min vs <30 min)" | MATCH | none |
| OR 1.34 (1.03–1.74) | `travelDelayOR` | Results | OR 1.34, 95% CI 1.03–1.74, 4 studies, 764 patients | MATCH | none |
| Outcome is patient delay > 2 weeks | `travelDelayOR` note | Methods | symptoms to first medical visit over 2 weeks | MATCH | none |
| "No high-income study was found" | `travelDelayOR` note | studies behind this factor | Ethiopia ×3, Tanzania | MATCH for this factor; the review as a whole has high-income studies | note clarified |
| "longer delays before diagnosis" | tour stop 2 | Methods | outcome is delay before the first medical visit | MISMATCH (wording) | changed to "longer delays before seeking care" |
| South Africa cohort | Explainer §6; ControlsPanel | Methods | 1,436 rifampicin-resistant TB patients, KwaZulu-Natal and Eastern Cape | MATCH | text now says the cohort was treated for drug-resistant TB |
| OR 1.91 (1.28–2.84), > 60 km vs ≤ 20 km | `travelStopOR` | Abstract, Table 2 | "aOR: 1.91, 95% CI 1.28—2.84" | MATCH | none |
| "a Kampala cohort found the opposite direction" | `travelStopOR` note | Discussion | Kampala cited for higher death; African loss-to-follow-up findings "mixed" | NOT FOUND | reworded: "other African findings are mixed" |
| "distance in a rural setting" | `travelStopOR` note | Methods | not described as rural | MISMATCH (wording) | changed to "KwaZulu-Natal and Eastern Cape" |
| Boston safety-net network | Campbell params; Explainer | Methods | safety-net hospital plus 9 community health centers, Boston | MATCH | none |
| 62% completed referral | `ltbiReferralCompletion` | Abstract | "1208 (72%) were referred … of whom 748 (62%) completed referral" | MATCH | none |
| 74% started treatment | `ltbiTreatmentStart` | Results | "551 (74%) started treatment" | MATCH | none |
| aOR 0.76 (0.71–0.82), furthest vs nearest quartile | `travelReferralOR` | Abstract | "adjusted odds ratio, 0.76 [95% confidence interval, .71–.82]" | MATCH | none |
| Median 21.5 min (IQR 14.9–29.0) | `travelFarMinutes` note | Results | "21.5 minutes (IQR, 14.9–29.0 minutes)" | MATCH | note says "upper IQR bound" |
| VDOT completion similar, 96% vs 97%, P = 0.63, NYC | `vdotCompletionOR`; ControlsPanel; Explainer | Abstract | "Treatment completion with VDOT was similar to that with in-person DOT (96% vs. 97%, P = 0.63)" | MATCH | none |
| NYC telehealth during 2020 closures | Explainer §6 | Methods | 3 of 4 clinics suspended most services in March 2020; telehealth Apr 2020–Dec 2022 | MATCH | none |
| 95% (333/352) vs 88% (254/289) completed | `vdotCompletionOR` note | Results | completed within one year, drug-susceptible TB, p = 0.002 | MATCH | none |
| OR 2.42 computed from those counts | `vdotCompletionOR` range | arithmetic | (333×35)/(19×254) = 2.415 | MATCH | note says it is unadjusted telehealth vs in-clinic |

## Testing for TB infection and preventive treatment

Opened: abstracts through Europe PMC for Pai 2008, Stennis 2016, Lam 2018, Menzies 2018, Smieja 2000 and Sterling 2011 (publisher pages refused the fetch); IUAT 1982 on PMC. Citation details all match. Paywalled papers were checked on their abstracts only.

| Claim | Where in app | Source location | Source says | Verdict | Action |
|---|---|---|---|---|---|
| IGRA sensitivity 0.70 (0.63–0.78) | `igraSensitivity` | Pai 2008 abstract | "70% (CI, 63% to 78%) for QuantiFERON-TB Gold In-Tube"; T-SPOT.TB 90% | MATCH, but test-specific | note now names QFT-GIT and the other tests |
| Specificity 99% without BCG | `igraSensitivity` note | Pai 2008 | 99% for QuantiFERON in non-BCG-vaccinated; 96% with BCG | MATCH | none |
| Blood test "picks up about 70% of infections" | Explainer §5 | Pai 2008 | measured in confirmed active TB, as a stand-in for latent infection | MATCH, overstated | reworded |
| 9H completion 34%; historically < 50% | `tptCompletion9H`; Explainer; ControlsPanel | Stennis 2016 abstract | "historically been low (<50%)"; "65% vs 34%" | MATCH | none |
| 3HP 65%, two NYC clinics, 2013 | `tptCompletion3HP` | Stennis 2016 | "2 NYC Health Department tuberculosis clinics … 2013"; "65% vs 34%" | MATCH | none |
| Upper ends 69.0% (9H), 82.1% (3HP) | ranges | Sterling 2011 | "82.1% … and 69.0%" | MATCH | none |
| Video 3HP 88% (44/50) vs 64.9% (196/302) | `tptCompletion3HPVideo` | Lam 2018 | "88% (44/50) compared with 64.9% (196/302)" | MATCH | none |
| "four NYC Health Department clinics" | `tptCompletion3HPVideo` note | Lam 2018 Methods | video patients from four clinics in 2015; comparison group was the 2013 cohort | imprecise | note corrected |
| 4R − 9H completion 15.1 points (12.7–17.4) | `tptCompletion4R` | Menzies 2018 | "15.1 percentage points (95% CI, 12.7 to 17.4)" | MATCH | none |
| 0.491 = 0.34 + 0.151 | `tptCompletion4R` | arithmetic | correct | MATCH | none |
| 4R non-inferior, same efficacy | `tptCompletion4R` note | Menzies 2018 | "not inferior" | MATCH | none |
| Efficacy 0.65; 24 weeks removed two-thirds | `tptEfficacy` | IUAT 1982 abstract | "24 weeks eliminated two-thirds of the tuberculosis risk" | MATCH | none |
| Range 0.48–0.69 from RR 0.40 (0.31–0.52) | `tptEfficacy` range | Smieja 2000 | "RR … 0.40 (95% CI 0.31 to 0.52)" | MATCH | none |
| "A full course removes about two-thirds of the risk" | Explainer §5 | IUAT; Smieja | two-thirds is for 24 weeks; Cochrane gives 60% | loose | reworded: "6 months of isoniazid removed about two-thirds … (60% in a review)" |
| "Finishing clears about 65% of latent infections" | ControlsPanel | IUAT 1982 | reports less TB disease, not cleared infection | MISMATCH (wording) | changed to "lowers the chance of developing TB by about 65%" |

## Natural history and transmission

Opened: Escombe 2007 and 2008 (journals.plos.org and PMC), Ragonnet 2022 (Europe PMC full text, PMC9557838), Tiemersma 2011 (PLoS ONE), Andrews 2012 (PMC3284215), Behr 2018 (PMC6105930). Citation details match, except the Ragonnet table number.

| Claim | Where in app | Source location | Source says | Verdict | Action |
|---|---|---|---|---|---|
| Breathing rate 0.6 m³/h | `breathingRate` | Escombe 2007 Methods | "pulmonary ventilation rate … (0.6 m3/h" | MATCH | none |
| Windows shut 1.6 ACH (derived 28/18) | `achWindowsClosed`; Explainer §3 fact; PNG | Escombe 2007 Results | "The corresponding ACH were 28 versus 12 versus 1.5" | MISMATCH | value changed to the measured 1.5; tests and docs regenerated |
| "about 17 times faster" | Explainer §3 | Escombe 2007 Abstract | "18 times that with windows and doors closed" | MISMATCH | changed to 18 |
| Mechanical 12 ACH; guideline 6–12 | `achMechanical` | Escombe 2007 | "guidelines recommending 6–12 ACH"; rooms "assumed to deliver the recommended 12 ACH" | MATCH | none |
| Windows open median 28 ACH, 70 rooms | `achWindowsOpen` | Escombe 2007 | "median ventilation of 28 air changes/hour"; "70 naturally ventilated rooms" | MATCH | none |
| q = 1.25, Riley's ward average | `quantaPerHour`; scenario | Escombe 2008 Discussion | "q = 1.25 average for all patients" | MATCH | none |
| q = 0.3 for smear-negative, treated promptly | `quantaPerHour` note | Escombe 2008 Table 4 | "non-MDR TB, smear-negative patients with undelayed treatment … q = 0.3" | MATCH | "non-MDR" added |
| q = 13, untreated office worker (Nardell) | `quantaPerHour` note | Escombe 2008 Discussion | "q = 13 for an untreated office worker" | MATCH | none |
| q = 3.9, smear-positive or MDR without delay | scenario | Escombe 2008 Table 4 | "predicted q = 3.9" | MATCH | none |
| q = 8.2 "for untreated HIV-positive patients" | scenario; tour stop 5; README | Escombe 2008 | "Average patient infectiousness over the entire study was 8.2"; many patients on inadequate MDR treatment | MISMATCH ("untreated") | reworded to "the average HIV-positive TB patient on the ward" |
| 8.5% of admissions caused 98% of animal infections | `infectiousnessShape` note; Explainer §3 | Escombe 2008 Abstract | "8.5% of 118 ward admissions … caused 98% of the 125 characterised cases" | MATCH | counts added |
| Ragonnet parameters in "Table 1" | `ragonnetRMI` source string | Ragonnet 2022 | parameters are in Table 2 (Table 1 lists End TB targets) | MISMATCH | changed to Table 2 |
| κ = 2/yr (15+), 4.4 (0–14) | `stabilizationRate` | Ragonnet 2022 Table 2 | "4.4/4.4/2 per year" | MATCH | none |
| ε = 0.1/yr (15+), multiplier 0.5–2 | `earlyProgressionRate` | Table 2 | "2.4/2/0.1 per year"; "0.5–2" | MATCH | none |
| ν = 1.2×10⁻³/yr (15+) | `lateReactivationRate` | Table 2 | "7e-9/2.3e-3/1.2e-3 per year" | MATCH | none |
| Infectious for the first 2 weeks of treatment | `infectiousDaysOnTreatment`; Explainer §4 | Table 2 | "patients are infectious for the first 2 weeks of a 6-month regimen" | MATCH | none |
| Self-cure 0.18–0.29, mortality 0.34–0.45/yr (smear-positive) | notes | Table 2 | same ranges | MATCH | none |
| "about 5% progress early" | Explainer §2 | derived ε/(ε+κ) | 4.8% | MATCH | none |
| "about 1 in 800" a year later | Explainer §2 | derived 1/ν | about 1 in 830 | MATCH (rounded) | none |
| Untreated TB lasts about 3 years; 70% 10-year fatality (smear-positive) | Explainer §4; notes | Tiemersma 2011 | "approximately 3 years"; "weighted mean of 70%" | MATCH | none |
| 79% protection from latent infection; IRR 0.21 (0.14–0.30) | `reinfectionRRLatent`; Explainer §2 | Andrews 2012 | "79% lower risk"; "0.21 (95% CI: .14–.30)" | MATCH | none |
| Most disease within months, almost always within two years | Explainer §2 | Behr 2018 | "typically 3-9 months and almost always under two years" | MATCH | none |

## WHO, relapse, screening and delay

Opened: WHO TB fact sheet and Global TB Report 2025 §2.3 (direct); Menzies 2009 Table 7 (Europe PMC full text); van't Hoog 2022 (Europe PMC abstract, PMC9109771); Bello 2019 (Europe PMC abstract). Citation details all match.

| Claim | Where in app | Source location | Source says | Verdict | Action |
|---|---|---|---|---|---|
| "1 in 4 … carry TB infection" | Explainer §1 | WHO fact sheet | "About a quarter of the global population is estimated to have been infected with TB bacteria." | MISMATCH (wording) | changed to "have been infected with TB" |
| Spreads through the air when people with TB cough, sneeze or spit | Explainer §1 | WHO fact sheet | same words | MATCH | none |
| Latent infection: not sick, not contagious | Explainer §1 | WHO fact sheet | "In general, people with TB infection don't feel sick and are not contagious." | MATCH | none |
| Mild symptoms for months, spread unknowingly | Explainer §1 | WHO fact sheet | "TB symptoms may be mild for many months…" | MATCH | none |
| 5–10% develop TB disease | Explainer §2 | WHO fact sheet | "About 5–10% of people infected with TB will eventually get symptoms and develop TB disease." | MATCH | none |
| Daily for 4–6 months; curable | Explainer §4; `treatmentDurationDays` | WHO fact sheet | "taken daily for 4–6 months"; "preventable and curable" | MATCH | none |
| Stopping early can cause resistance | Explainer §4 | WHO fact sheet | "It is dangerous to stop the medications early … resistant" | MATCH | none |
| 88% treatment success worldwide | Explainer §4 | WHO GTB 2025 §2.3 | "88% in 2023" for drug-susceptible TB, first-line regimens | MATCH, scope too broad | now "88% of people treated for drug-susceptible TB in 2023" |
| Relapse 3.8% (2.9–4.7) with 6–7 months rifampin | `relapseAfterCompletion` | Menzies 2009 Table 7 | "Rifampin 6–7 mo … 3.8 … 2.9 to 4.7" | MATCH | none |
| Relapse 16.0% (11.1–20.9) with rifampin 1–2 months | `relapseAfterIncomplete` | Menzies 2009 Table 7 | "Rifampin 1–2 mo … 16.0 … 11.1 to 20.9" | MATCH | none |
| "relapse after a full course vs a course of only 1–2 months" | Explainer §4 fact | Menzies 2009 | groups are by duration of rifampin, not total course | MISMATCH | changed to "with 6–7 months of rifampin vs rifampin for only the first 1–2 months" |
| CXR sensitivity 84.8% (76.7–90.4) | `screenSensitivityCXR` | Cochrane 2022 abstract | "84.8% … for CXR abnormalities suggestive of tuberculosis" | MATCH | note names the category |
| X-ray screening finds about 85% | Explainer §5; ControlsPanel | Cochrane 2022 | 84.8% | MATCH | none |
| Delay 88 days (81–94) | `diagnosisDelayDays` | Bello 2019 abstract | "pooled mean total delay was 87.6 (95% CI: 81.4-93.9) days" | MATCH | none |
| "from becoming infectious to starting treatment" | ControlsPanel hint | Bello 2019 | total delay is from symptom onset | imprecise | changed to "from first symptoms to starting treatment" |

## Historical NYC program measures

The ranges in three parameter notes were checked in the CDC performance-measure tables and treatment-outcome figures of the 2012–2019, 2022, 2023 and 2025 annual reports.

| Claim | Values found | Verdict | Action |
|---|---|---|---|
| Treatment completion 82% (2018, 2021) to 86% (2014–2016) | 2014 86%, 2015 86%, 2016 86%, 2017 85%, 2018 82%, 2021 82%, 2022 84%, 2024 83% (outcome figures, 2015–2025 reports) | MATCH | note now names the reports and says this is completion among all cases, not the CDC 365-day measure |
| Contacts evaluated 81–86%, 2008–2018 | 2008 81, 2009 86, 2010 81, 2011 82, 2012 80–83, 2013 84, 2014 79–81, 2015 80–81, 2016 81–82, 2017 83–85, 2018 83 (values revised between editions) | MISMATCH (minimum is 79%) | changed to 79–86% |
| Infected contacts starting treatment 74–92%, 2008–2024 | 2008 74 … 2018 86, 2021 88, 2022 88, 2024 92 | MATCH | note names the reports |

## Model outputs and arithmetic behind rounded statements

| Statement | Where | Basis | Check |
|---|---|---|---|
| "about 1 in 12 residents" carry an old infection | Explainer §7, tour | `initialLatentPrevalence` 0.086 → 1 in 11.6 | consistent |
| Queens latent share 8.6%, Staten Island about 3% | params note, chart note | citywide fit: Queens 0.0860, Staten Island 0.0287 | consistent |
| Fit errors 7 / 6 / 12 / 5 / 35% | chart panels | citywide fit mean absolute percentage error, 2011–2019: 7.1, 5.9, 11.8, 5.1, 34.9 | consistent |
| Staten Island "10 to 28 a year" | chart note | borough rows: minimum 10 (2014, 2016), maximum 28 (2024) | consistent |
| "about 6 times the typical figure" | tour, infectiousness setting | 8.2 ÷ 1.25 = 6.6; Escombe 2008: "up to six times greater" | consistent |
| "about 18 times faster" | Explainer §3 | Escombe 2007's "18 times"; 28 ÷ 1.5 = 18.7 | consistent |
| "about 5%" progress early | Explainer §2 | ε ÷ (ε + κ) = 0.1 ÷ 2.1 = 4.8% | consistent |
| "about 1 in 800" a year later | Explainer §2 | 1 ÷ 0.0012 = 833 | consistent (rounded) |
| "A quarter of residents" tested each year | plan controls, tour | `ltbiTestUptake` 0.25, an ASSUMPTION, labeled as such | consistent |
| "about 40 minutes further" if the chest center closes | plan controls, tour, map | `CLOSURE_EXTRA_MINUTES` = 40, an ASSUMPTION, labeled as such | consistent |
