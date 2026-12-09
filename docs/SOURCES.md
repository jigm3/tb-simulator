# Sources

Every source the app uses. Model parameters, with values and notes, are in [PARAMETERS.md](PARAMETERS.md); the fact-check log is [FACT-CHECK.md](FACT-CHECK.md).

## NYC Health tuberculosis annual reports

Published by the NYC Department of Health and Mental Hygiene, Bureau of Tuberculosis Control. Borough counts and rates are copied into `src/model/nycData.ts`, which names the figure or table and page for every row. The citywide model (`src/model/city.ts`) is fitted to the borough counts for 2011–2019 and compared with 2021–2025.

| Key | Report | Local copy | Used for |
|---|---|---|---|
| R0911 | [Tuberculosis in New York City, 2009–2011 (annual summary)](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb-annualsummary09-11.pdf) | [tb-annualsummary09-11.pdf](nyc-reports/tb-annualsummary09-11.pdf) | borough data 2011: Figure 7, p.17; 9 chest centers in 2009 |
| R2012 | [Tuberculosis in New York City, 2012 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2012.pdf) | [tb2012.pdf](nyc-reports/tb2012.pdf) | borough data 2012: Figure 10, p.19 |
| R2013 | [Tuberculosis in New York City, 2013 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2013.pdf) | [tb2013.pdf](nyc-reports/tb2013.pdf) | borough data 2013: Figure 9, p.19 |
| R2014 | [Tuberculosis in New York City, 2014 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2014.pdf) | [tb2014.pdf](nyc-reports/tb2014.pdf) | borough data 2014: Figure 9, p.21 (rates); borough data 2014: Table 5, p.27, Total column (counts) |
| R2015 | [Tuberculosis in New York City, 2015 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2015.pdf) | [tb2015.pdf](nyc-reports/tb2015.pdf) | borough data 2015: Figure 11, p.19 |
| R2016 | [Tuberculosis in New York City, 2016 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2016.pdf) | [tb2016.pdf](nyc-reports/tb2016.pdf) | borough data 2016: Figure 14, p.20 |
| R2017 | [Tuberculosis in New York City, 2017 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2017.pdf) | [tb2017.pdf](nyc-reports/tb2017.pdf) | borough data 2017: Figure 14, p.21 |
| R2018 | [Tuberculosis in New York City, 2018 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2018.pdf) | [tb2018.pdf](nyc-reports/tb2018.pdf) | borough data 2018: Figure 13, p.23 |
| R2019 | [Tuberculosis in New York City, 2019 annual summary](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb2019.pdf) | [tb2019.pdf](nyc-reports/tb2019.pdf) | borough data 2019: Figure 13, p.23 |
| I2020 | [Tuberculosis in New York City, 2020](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2020.pdf) | [tuberculosis-in-new-york-city-2020.pdf](nyc-reports/tuberculosis-in-new-york-city-2020.pdf) | Opened while collecting data; no borough table used (see DECISIONS.md) |
| I2021 | [Tuberculosis in New York City, 2021](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2021.pdf) | [tuberculosis-in-new-york-city-2021.pdf](nyc-reports/tuberculosis-in-new-york-city-2021.pdf) | Opened while collecting data; no borough table used (see DECISIONS.md) |
| R2022 | [Tuberculosis in New York City, 2022 annual report](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2022-annual-report.pdf) | [tuberculosis-in-new-york-city-2022-annual-report.pdf](nyc-reports/tuberculosis-in-new-york-city-2022-annual-report.pdf) | borough data 2021: Table 7, p.30, Total column; borough data 2022: Figure 12, p.24 |
| R2023 | [Tuberculosis in New York City, 2023 annual report](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2023-annual-report.pdf) | [tuberculosis-in-new-york-city-2023-annual-report.pdf](nyc-reports/tuberculosis-in-new-york-city-2023-annual-report.pdf) | borough data 2023: Figure 12, p.26 |
| I2024 | [Tuberculosis in New York City, 2024 annual report](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2024-annual-report.pdf) | [tuberculosis-in-new-york-city-2024-annual-report.pdf](nyc-reports/tuberculosis-in-new-york-city-2024-annual-report.pdf) | Opened while collecting data; no borough table used (see DECISIONS.md) |
| R2025 | [Tuberculosis in New York City, 2025 annual report](https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf) | [tuberculosis-in-new-york-city-2025-annual-report.pdf](nyc-reports/tuberculosis-in-new-york-city-2025-annual-report.pdf) | borough data 2024: Table 9, p.36, Total column; borough data 2025: Figure 14, p.28; citywide cases 2011–2025 (15 years); neighborhood rates 1.2–32.5 per 100,000 vs 8.4 citywide; 3 chest centers; treatment completion; latent-infection prevalence context |

All fifteen reports are downloaded into [`docs/nyc-reports/`](nyc-reports/), under the file names nyc.gov uses. nyc.gov refuses plain `curl` (HTTP 403) from this environment, so they were downloaded through the web fetch tool, which saves the server's PDF bytes (see BLOCKERS.md). `npm run check:reports` re-reads the local copies with `pdftotext` and checks every borough count and rate, and every citywide count and rate, against the cited page: 160 values, all found. Printed page numbers are used in citations; in the 2009–2011 summary, which is laid out as two-page spreads, printed p.17 is PDF page 9.

## Papers and other sources

| Key | Source | Link |
|---|---|---|
| escombe2007 | Escombe et al. 2007, PLoS Med 4(2):e68 (natural ventilation, Lima hospitals) | https://doi.org/10.1371/journal.pmed.0040068 |
| escombe2008 | Escombe et al. 2008, PLoS Med 5(9):e188 (infectiousness of TB patients, guinea-pig air sampling) | https://doi.org/10.1371/journal.pmed.0050188 |
| ragonnetRMI | Ragonnet et al. 2022, Int J Epidemiol 51(5):1433 (Table 1, citing Ragonnet et al. 2017 Epidemics 21:39) | https://doi.org/10.1093/ije/dyac045 |
| tiemersma2011 | Tiemersma et al. 2011, PLoS One 6(4):e17601 (natural history of untreated pulmonary TB) | https://doi.org/10.1371/journal.pone.0017601 |
| bello2019 | Bello et al. 2019, BMC Public Health 19:820 (systematic review of TB diagnostic delays) | https://doi.org/10.1186/s12889-019-7026-4 |
| whoFact | WHO Tuberculosis fact sheet | https://www.who.int/news-room/fact-sheets/detail/tuberculosis |
| whoGTB2025 | WHO Global Tuberculosis Report 2025, section 2.3 (treatment coverage and outcomes) | https://www.who.int/teams/global-programme-on-tuberculosis-and-lung-health/tb-reports/global-tuberculosis-report-2025/tb-diagnosis-and-treatment/2-3-tb-treatment-coverage-outcomes |
| menzies2009 | Menzies et al. 2009, PLoS Med 6(9):e1000146 (rifampin duration and relapse, meta-analysis) | https://doi.org/10.1371/journal.pmed.1000146 |
| iuat1982 | IUAT Committee on Prophylaxis 1982, Bull WHO 60(4):555 (isoniazid preventive therapy trial) | https://pmc.ncbi.nlm.nih.gov/articles/PMC2536088/ |
| smieja2000 | Smieja et al. 2000, Cochrane CD001363 (isoniazid for preventing TB in non-HIV persons) | https://doi.org/10.1002/14651858.CD001363 |
| sterling2011 | Sterling et al. 2011, NEJM 365:2155 (3 months rifapentine + isoniazid, PREVENT TB) | https://doi.org/10.1056/NEJMoa1104875 |
| vantHoog2022 | van't Hoog et al. 2022, Cochrane CD010890 (symptom and chest X-ray screening accuracy) | https://doi.org/10.1002/14651858.CD010890.pub2 |
| andrews2012 | Andrews et al. 2012, Clin Infect Dis 54(6):784 (progression after reinfection) | https://doi.org/10.1093/cid/cir951 |
| behr2018 | Behr, Edelstein & Ramakrishnan 2018, BMJ 362:k2738 (revisiting the timetable of TB) | https://doi.org/10.1136/bmj.k2738 |
| liu2026 | Liu et al. 2026, Front Public Health 14:1832410 (factors in TB patient delay, meta-analysis) | https://pmc.ncbi.nlm.nih.gov/articles/PMC13407767/ |
| mcnabb2024 | McNabb et al. 2024, BMC Public Health 24:578 (distance and loss to follow-up, South Africa) | https://doi.org/10.1186/s12889-024-17924-0 |
| campbell2025 | Campbell et al. 2025, Open Forum Infect Dis 12(7):ofaf347 (travel time and the latent TB care cascade, Boston) | https://doi.org/10.1093/ofid/ofaf347 |
| chuck2016 | Chuck et al. 2016, Int J Tuberc Lung Dis 20(5):588 (video directly observed therapy in New York City) | https://doi.org/10.5588/ijtld.15.0738 |
| gao2025 | Gao et al. 2025, PLOS Digit Health 4(6):e0000898 (telehealth TB care in NYC Health Department clinics) | https://pmc.ncbi.nlm.nih.gov/articles/PMC12186896/ |
| stennis2016 | Stennis et al. 2016, Clin Infect Dis 62(1):53 (3HP in New York City Health Department clinics) | https://doi.org/10.1093/cid/civ766 |
| lam2018 | Lam et al. 2018, J Med Internet Res 20(11):e287 (video-observed 3HP, NYC Health Department clinics) | https://doi.org/10.2196/jmir.9825 |
| menzies2018 | Menzies et al. 2018, NEJM 379:440 (4 months of rifampin vs 9 months of isoniazid) | https://doi.org/10.1056/NEJMoa1714283 |
| pai2008 | Pai, Zwerling & Menzies 2008, Ann Intern Med 149(3):177 (T-cell assays for latent TB, systematic review) | https://doi.org/10.7326/0003-4819-149-3-200808050-00241 |

## Assumptions

Values with no source are marked ASSUMPTION in `src/model/params.ts`, carry a badge in the app, and are listed in PARAMETERS.md and MORNING.md. The neighborhood itself (its buildings, workplaces, subway line, shelter and chest center) is illustrative and not calibrated to any real community.

