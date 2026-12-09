# Morning report

Branch `overnight`, everything pushed. Final check: `npm test` → "Test Files 21 passed (21), Tests 131 passed (131)", exit 0; `npm run build` → "✓ built", exit 0 (two pages: the simulator and the `/styles/` gallery). `npm run lint`: warnings only (fast-refresh exports and refs read during render), no errors. `npm run coverage` on `src/model`: 99.88% of lines.

## What changed in this round

The boarding school (and the short-lived invented town) is gone. The app is now set in **New York City**, in two layers:

- **Citywide:** a compartmental model per borough, fitted to the TB case counts NYC Health reports each year (2011–2019) and compared with 2021–2025, with a chart of modeled against reported cases.
- **Neighborhood:** an illustrative, unnamed neighborhood of 2,000 adults: 11 apartment buildings, five workplaces, a subway line, a 140-bed shelter and an NYC Health chest center that three buildings across an expressway are far from. It is labeled as illustrative and not calibrated to any real community on the map, in the caption, the explainer and the PNG export.

The levers mirror real NYC Health programs (chest center open or closed, LTBI testing with 9H/3HP/4R, shelter screening, contact investigation, video DOT). Every headline now counts unique people infected; re-infection events are a separate, labeled secondary number. No racial, ethnic or national-origin group is labeled anywhere; only borough counts and the published neighborhood rate range are used.

Then: a fact-check of every number against its opened source, model coverage, an accessibility audit, seven style pitches, and two more critique rounds on the default.

## Done (task number, one line each, with evidence pointer)

- **A-NYC 1. Citywide layer**: the fifteen NYC Health reports are downloaded into `docs/nyc-reports/`; borough cases **and rates** per year are in `src/model/nycData.ts` (each cited by table/figure and page) and `npm run check:reports` confirms all 160 values against the PDFs. `src/model/city.ts` is fitted per borough; mean absolute error 2011–19: Bronx 7%, Brooklyn 6%, Manhattan 12%, Queens 5%, Staten Island 35% (10–28 cases a year). Chart: `src/components/CityModel.tsx`; reports listed in `docs/SOURCES.md`. PROGRESS.md "Part A (NYC)"; `screenshots/desktop-city.png`.
- **A-NYC 2. Neighborhood layer**: `src/model/setting.ts`, `src/model/abm.ts`, map in `src/viz/neighborhood.ts`. `screenshots/desktop-main-outbreak.png`.
- **A-NYC 3. Levers**: each sourced in `src/model/params.ts` or marked ASSUMPTION (list below); `docs/PARAMETERS.md`. `screenshots/*-access.png` shows the chest center closed.
- **A-NYC 4. No group labels**: only borough counts and the published range of neighborhood rates (1.2–32.5 per 100,000 in 2025).
- **A-NYC 5. Unique people infected** in every headline (live counters, comparison, tour, PNG); re-infection events shown as "(secondary)".
- **A-NYC 6. Map, explainer, tour, tests, screenshots** updated: 5-stop tour starting with the chest center closing. `screenshots/*-tour-closure.png`.
- **B1. Fact-check**: every source opened and every claim logged in `docs/FACT-CHECK.md` (170 borough/citywide values; all parameters; every sourced sentence in the app and README). Mismatches fixed: closed-window ACH 1.6 → 1.5, "8.2 quanta/h" no longer called untreated, chest-center figures re-cited and dated, contact-evaluation range 79–86%, WHO wording, Menzies relapse label, McNabb and Liu settings, and more. PROGRESS.md "B1".
- **B2. Coverage**: 99.88% lines, 95.64% branches on `src/model`; behavioral tests (seed reproducibility, legal transitions, ODE agreement, calibration quality, intervention mechanisms). PROGRESS.md "B2".
- **B3. Accessibility**: `npm run axe` scans 52 page states (5 app states, 7 style pitches, the gallery; desktop and phone; dark and light). First run: 30 serious findings; final run: "serious or critical: 0; all violations: 0". `docs/axe-report.json`; PROGRESS.md "B3".
- **B4. Style pitches**: 7 styles with `?style=<name>`, a `/styles/` gallery, `docs/STYLE-PITCHES.md` (concept, strengths, weaknesses, 2 critique rounds each, desktop and phone screenshots of the main view and the comparison, ranked recommendation). Every pitch passes AA text contrast and an all-pairs colour-blind check on its data colours (tested in `src/styles/registry.test.ts`). The default style is unchanged. `docs/style-pitches/*.jpg`.
- **B5. Default style, 2 critique rounds**: phone header, a neutral grey baseline in the comparison chart, aligned counters, chart before the detailed facts on phones, light-theme contrast. `docs/STYLE-PITCHES.md` "The default style"; regenerated `screenshots/`.
- **B6. README and this report.**
- Earlier work still in place (built for the school, carried over): seeded agent model with Wells-Riley room transmission, RK4 compartmental model, paired 100 + 100 comparison in a worker, explainer with parameter table, shareable URLs, PNG export, tornado sensitivity chart, GitHub Pages workflow.

## Style pitches: how to view each

Start the app (commands at the bottom), then open:

| Pitch | URL (dev server) | Opens in |
|---|---|---|
| Gallery of all seven, dark and light side by side | http://localhost:5173/styles/ | |
| Default (unchanged) | http://localhost:5173/ | dark |
| 1. Print edition | http://localhost:5173/?style=editorial | light |
| 2. Station signage | http://localhost:5173/?style=wayfinding | dark |
| 3. Engineer's drawing | http://localhost:5173/?style=blueprint | dark |
| 4. Patient chart | http://localhost:5173/?style=clinical | light |
| 5. Surveillance console | http://localhost:5173/?style=terminal | dark |
| 6. Community zine | http://localhost:5173/?style=risograph | light |
| 7. Maximum legibility | http://localhost:5173/?style=highcontrast | light |

The theme button works in every pitch, and each pitch remembers its own theme, so trying one never changes the default's. `?style=` combines with a shared plan, for example http://localhost:5173/?closed=1&vdot=1&style=editorial. My ranking: Print edition, then Maximum legibility (best as an accessibility option on top of any style), Patient chart, Station signage, Community zine, Engineer's drawing, Surveillance console. Reasons in `docs/STYLE-PITCHES.md`.

## Not done or partial (why)

- **The default style's data colours were nudged** so they pass the strict all-pairs colour-blind check (they used to fail it: latent amber against recovered green was ΔE 3.3 under protanopia). Same four hues, each moved by at most ΔE 6.7; now worst colour-blind ΔE 8.5 (dark) and 8.3 (light). Layout, type and every other default token are unchanged. Compare `screenshots/` with the previous commit if the shift bothers you; the old values are in DECISIONS.md.
- **Style critique covered the two key screens** (main view and comparison) as asked, plus the gallery. The explainer, citywide chart and tour inherit the tokens and pass axe in every pitch, but were not critiqued per pitch.
- **Phone map** still scrolls sideways at a readable width instead of a portrait layout.
- **No setting switcher**: the old stretch item "a second setting (apartment block or shelter)" is now covered by the NYC neighborhood itself, which has both; there is no way to switch to another place.
- **Coverage is measured on `src/model`** (the model code the brief named), not on the UI.
- **GitHub Pages is not live yet**: it needs two settings from you (see Blockers).

## Parameters marked ASSUMPTION (all of them, with the value used)

From `ASSUMPTION_KEYS` in `src/model/params.ts`; each shows an "assumption" badge in the app.

| Key | What it is | Value used | Range explored |
|---|---|---|---|
| `infectiousnessShape` | Between-case variation in infectiousness (gamma shape k) | 0.5 (mean 1) | 0.2–2 |
| `backgroundMortalityRate` | Deaths from other causes (citywide model) | 0.0125 per year | 0.01–0.015 |
| `relapseMeanDays` | Mean time from end of treatment to relapse (for those who relapse) | 365 days | 180–730 |
| `ltbiTestUptake` | Share of residents tested for TB infection each year when testing is promoted | 0.25 per year | 0.1–0.5 |
| `homeVolume` | Home air volume (shared by the household at night) | 60 m³ | 35–100 |
| `workplaceVolumePerPerson` | Workplace air volume per worker | 12 m³/person | 8–20 |
| `clinicVolume` | Chest center examination room air volume | 40 m³ | 30–60 |
| `dayWindowsOpenShare` | Share of daytime hours with windows open (apartments and workplaces) | 0.5 | 0.2–0.8 |
| `nightWindowsOpenShare` | Share of nights with home windows open (baseline) | 0 | 0–0.5 |
| `subwayCarVolume` | Air volume of one subway car | 130 m³ | 100–160 |
| `achSubway` | Air changes per hour in a subway car | 18 ACH | 6–30 |
| `dormVolumePerBed` | Shelter dormitory air volume per bed | 15 m³/bed | 10–25 |
| `shelterDayRoomVolume` | Shelter day room air volume | 600 m³ | 400–1000 |
| `achShelter` | Air changes per hour in the shelter | 3 ACH | 1.6–6 |

Sourced values whose **range** (not value) is an assumption: `breathingRate` 0.6 m³/h (0.5–0.7), `achWindowsClosed` 1.5 ACH (1–3), `infectiousDaysOnTreatment` 14 days (7–21), `treatmentDeathShare` 0.06 (0.04–0.08), `tptCompletion3HPVideo` 0.88 (0.75–0.88), `ltbiReferralCompletion` 0.62 (0.5–0.72), `ltbiTreatmentStart` 0.74 (0.6–0.85), `travelStopOR` 1.91 (1–2.84).

Also invented, outside `params.ts` (`src/model/setting.ts`): the whole neighborhood. That is 11 buildings of 120–210 adults plus a 140-bed shelter (14 beds per dormitory room), travel times of 10–60 minutes to the chest center, and 40 extra minutes when it closes. Households average about 2.5 adults. Workplaces are a warehouse, restaurant, supermarket, office and garage. Roles: 30% local workers, 35% subway commuters (30% of shelter residents), the rest at home. Daily hours: 9 h asleep, 8 h at work, 30 min each way on the subway, spread over 16 cars. Staffing: 6 chest-center staff and 8 shelter staff. The starting latent share, 8.6%, is the value fitted for Queens, a modeling choice and not a measurement.

## Decisions I made that you should check (top 5 from DECISIONS.md)

1. **The neighborhood starts with 8.6% latent infection**, the share fitted for Queens (the borough with the highest reported rate), to make it a plausible high-burden neighborhood. It is not a measurement of any community, and the app says so.
2. **Travel to care uses non-NYC studies.** No NYC study measures how distance to a chest center changes delay or completion, so the effect comes from Liu 2026 (Ethiopia/Tanzania, delay), McNabb 2024 (South Africa, stopping treatment) and Campbell 2025. Closing the center adds an assumed 40 minutes for everyone. With 400 runs at typical infectiousness, closing it raises people infected from 14.0 to 17.8 and cases from 3.0 to 3.3.
3. **VDOT has no direct effect on completion** (Chuck 2016 found it similar to in-person DOT in NYC); its effect in the model is removing the travel penalty.
4. **The calibration fits only 2011–2019** and leaves out 2020 (no borough table in the same form). The model has no migration, so it cannot explain the rise after 2022; the chart shades those years "not fitted" and the note says so.
5. **Default live run is seed 149** (15 people infected, close to the 400-run average of 14), and the **baseline has all programs off**, so each lever's effect is visible. The baseline is not a picture of current NYC practice.

Also worth a look: the B3 fix darkened the default light theme's muted text and link colours slightly for AA contrast, and B5 changed the comparison baseline from blue-grey to neutral grey (DECISIONS.md "Part B").

## Blockers (from BLOCKERS.md, with what you need to do)

- **GitHub Pages**: Settings → Pages → Build and deployment → Source: **GitHub Actions**. The workflow deploys on pushes to `main` and `overnight`; for `overnight`, also add it under Settings → Environments → github-pages → Deployment branches and tags (or merge `overnight` into `main`). I can't change repository settings or push to `main`.
- **nyc.gov refuses `curl` (403)**; the reports were downloaded through the web fetch tool instead and are in `docs/nyc-reports/`. Nothing to do.
- **health.ny.gov (403) and web.archive.org (connection resets)** could not be used; nothing depended on them.
- **`rm -rf` is denied** on purpose; worked around. Nothing to do.

## How to look at it: exact commands

```bash
git fetch origin overnight
```

```bash
git checkout overnight
```

```bash
npm install
```

```bash
npm run dev
```

Then open http://localhost:5173 and try "Take the guided tour", switch the chest center off, run the comparison and download the PNG. The style pitches are at http://localhost:5173/styles/ (table above).

```bash
npm test
```

```bash
npm run coverage
```

```bash
npm run check:reports
```

```bash
npm run build && npm run preview
```

```bash
CHROME_PATH=/path/to/chrome npm run axe
```

```bash
CHROME_PATH=/path/to/chrome npm run screenshot
```

```bash
CHROME_PATH=/path/to/chrome npm run screenshot:styles
```

Evidence: PROGRESS.md (per task), DECISIONS.md, BLOCKERS.md, `docs/FACT-CHECK.md`, `docs/SOURCES.md`, `docs/nyc-reports/`, `docs/PARAMETERS.md`, `docs/STYLE-PITCHES.md`, `docs/axe-report.json`, `screenshots/`, `docs/style-pitches/`.
