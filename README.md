# Breathing Room

**An interactive simulation of how tuberculosis (TB) moves through a New York City neighborhood, and what NYC Health programs change.**

It has two layers:

- **Citywide.** A compartmental model for each of the five boroughs, fitted to the TB cases NYC Health reported each year from 2011 to 2019 and compared with 2021–2025. A calibration chart shows modeled against reported cases.
- **Neighborhood.** An illustrative, unnamed neighborhood of about 2,000 adults. It has eleven apartment buildings, five local workplaces, a subway line to jobs elsewhere, a shelter for 140 adults and an NYC Health chest center. Three buildings sit across an expressway, about an hour from the chest center. One resident starts with undiagnosed infectious TB. You watch five years, then change the plan: keep the chest center open or close it, video directly observed therapy (VDOT), contact investigation, shelter screening, and testing and preventive treatment for TB infection. A fair test of 100 paired runs shows how much your plan changes, with its range.

The neighborhood is **illustrative and not calibrated to any real community**. The app is a teaching tool, not a forecast and not medical advice. See [Limitations](#limitations).

![The neighborhood map: apartment buildings, the chest center, the subway line, workplaces, the shelter with its dormitories and day room, and buildings across the expressway, each labeled with its travel time to a chest center. People are colored dots; live counters and the epidemic curve sit beside the map.](screenshots/desktop-main-outbreak.png)

![The citywide model: one small chart per borough with NYC Health's reported cases as dots and the fitted model as a line; 2020–2025 are shaded as not used in the fit.](screenshots/desktop-city.png)

Live site (after GitHub Pages is enabled, see below): https://jigm3.github.io/tb-simulator/

## What you can do

- **Watch one run.** Play, pause and scrub five years. Speeds range from 1 day to 1 month per second (space = play/pause, ←/→ = speed). Each dot is a person; color *and* shape show their state. Apartments fill at night, the subway at rush hour, and the shelter day room during the day.
- **Read a person's story.** Click a dot, or use "Show a person's story". For example: *"Infected in a subway car on day 50 → active TB day 77 → diagnosed day 195"*, with what they do, where they live, how many minutes they are from a chest center and their household.
- **Change the plan.**
  - Travel to care: the neighborhood chest center open or closed, VDOT, and the share of patients who finish treatment. A table shows the wait and the stopping rate on each side of the expressway.
  - Find cases sooner: diagnosis delay, contact investigation (share of contacts evaluated), and shelter screening by chest X-ray (how often).
  - Treat TB infection: yearly testing of residents and the preventive regimen (9 months of isoniazid, 3 months of weekly isoniazid–rifapentine, or 4 months of rifampin).
- **Choose how infectious the TB is.** Typical (1.25 quanta/h, Riley's ward average), smear-positive (3.9, Escombe 2008's regression) or very infectious (8.2, the average for HIV-positive TB patients on Escombe's ward). This describes the disease, not your plan, so it changes the baseline too.
- **Compare fairly.** "Baseline vs your plan" runs 100 + 100 simulations on paired random seeds in a background worker. It leads with the share of TB cases prevented, the number of **people** infected (each counted once) and the chance of a large outbreak. Re-infection events are shown separately as a secondary detail.
- **Check the city fit.** Hover a year on any borough chart to read reported and modeled cases; "Show the reported numbers" opens the table of reported cases and rates per 100,000, with links to each report.
- **Learn.** Seven short, cited sections explain latent vs active TB, shared air, treatment, finding TB and treating TB infection, travel to care, and how to read the model.

Dark theme by default with a light toggle, keyboard controls, screen-reader labels and reduced-motion support. An automated axe-core audit of every page state (WCAG 2.2 A and AA rules plus best practices), at desktop and phone size in both themes, reports no violations (`npm run axe`, report in [`docs/axe-report.json`](docs/axe-report.json)).

## Style pitches

Seven alternative looks, each a set of design tokens on top of the same app; the default is unchanged. Add `?style=<name>` to any address, or compare them all at [`/styles/`](https://jigm3.github.io/tb-simulator/styles/):

| `?style=` | Pitch | Idea |
|---|---|---|
| `editorial` | Print edition | A newspaper data page: newsprint, serif type, hairline rules |
| `wayfinding` | Station signage | Bold grotesque type, sign-plate labels, thick frames |
| `blueprint` | Engineer's drawing | Blue drafting paper, monospaced annotation, dashed frames |
| `clinical` | Patient chart | White space, soft teal, rounded cards |
| `terminal` | Surveillance console | Monospace everywhere, hairlines, phosphor figures |
| `risograph` | Community zine | Warm paper, fluorescent ink, offset shadows |
| `highcontrast` | Maximum legibility | Atkinson Hyperlegible, larger text, heavy borders, thick focus ring |

Every pitch has a dark and a light mode, meets WCAG AA text contrast and uses data colours that stay apart under red-green colour blindness (checked in `src/styles/registry.test.ts`). The default style's data colours pass the same check (`src/styles/defaultPalette.test.ts`). Screenshots, two critique rounds per pitch and a ranked recommendation: [`docs/STYLE-PITCHES.md`](docs/STYLE-PITCHES.md).

## How to run

Requires Node 22+.

```bash
npm install
npm run dev          # http://localhost:5173
```

```bash
npm test             # Vitest: model, comparison and UI tests
npm run build        # type-check and production build into dist/
npm run preview      # serve dist/
npm run coverage     # line coverage of src/model
npm run perf         # frame rate, worker responsiveness, bundle size (needs a Chrome; set CHROME_PATH)
npm run screenshot   # visual QA screenshots into screenshots/ (needs a Chrome; set CHROME_PATH)
npm run screenshot:styles  # the style pitches' key screens into docs/style-pitches/ (needs a Chrome)
npm run axe          # axe-core accessibility audit of every page state and style (needs a Chrome)
npm run docs:params  # regenerate docs/PARAMETERS.md from src/model/params.ts
npm run check:reports  # check the borough data against the PDFs in docs/nyc-reports/ (needs pdftotext)
```

## How it is checked

- **Tests:** 131 Vitest tests in 21 files: seed reproducibility, legal state transitions, agreement between the agent and compartmental models, calibration quality, the effect of each program, comparison statistics, URL state and the main UI. Line coverage of `src/model` is above 99% (`npm run coverage`).
- **Data:** `npm run check:reports` reads the NYC Health PDFs in `docs/nyc-reports/` and confirms all 160 borough and citywide counts and rates used in the app (0 not found).
- **Claims:** every number and claim in the app was checked against its opened source; the log is [`docs/FACT-CHECK.md`](docs/FACT-CHECK.md).
- **Accessibility:** `npm run axe` (see above) and colour checks on every palette.

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` tests, builds and deploys on every push to `main` or `overnight`. One-time setup: in the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. To deploy from `overnight`, also allow that branch under **Settings → Environments → github-pages → Deployment branches and tags** (by default only the default branch may deploy). The build uses relative asset paths (`base: './'` in `vite.config.ts`), so it works at `https://<user>.github.io/tb-simulator/` without changes.

## The model in brief

- **Disease stages.** Never infected → early latent → late latent, or → active TB (infectious) → diagnosed and on treatment → recovered. Rates come from Ragonnet et al. 2022 for ages 15+: about 5% of new infections progress early, then about 0.12% a year. Untreated TB self-cures or kills at rates from Tiemersma et al. 2011. Relapse after complete vs incomplete treatment comes from Menzies et al. 2009. Prior infection protects against progression after reinfection (Andrews et al. 2012).
- **Citywide model** (`src/model/city.ts`). Susceptible, early and late latent, active, on treatment, recently treated (relapse window) and recovered, solved with RK4. For each borough two numbers are fitted to the reported counts for 2011–2019: the share of residents with an old latent infection and the transmission rate. Everything else uses the sourced values. The fit says most borough cases come from old infections waking up; the transmission rate is poorly pinned down. Borough counts and rates are copied, with figure and page, into `src/model/nycData.ts` from NYC Health's annual reports, which are kept in [`docs/nyc-reports/`](docs/nyc-reports/).
- **Neighborhood model** (`src/model/abm.ts`). An agent-based model of 2,000 adults. Each day, each shared room's risk follows the Wells-Riley equation, P = 1 − exp(−q·p·t / (ACH·V)), from the hours people share it, its volume and its air changes per hour. The rooms are apartments at night, workplaces, subway cars twice each weekday, 14-bed shelter dormitories and the shelter day room, and the chest center for its staff. It starts with 8.6% of residents carrying an old latent infection, the value fitted for Queens, the borough with the highest reported rate. A compartmental version of the same neighborhood (`src/model/ode.ts`) is the check: with homogeneous mixing, the mean of 200 agent runs matches it.
- **Travel to care.** Travel over 30 minutes is linked to delayed diagnosis (OR 1.34, Liu et al. 2026), stopping treatment (OR 1.91, McNabb et al. 2024) and not completing a referral for TB infection (OR 0.76, Campbell et al. 2025). Closing the chest center adds 40 minutes for everyone (an assumption). Neighborhood averages with the center open are held at an 88-day delay and 83% treatment completion (NYC Health 2025); the ratios decide who waits longer.
- **Programs.**
  - VDOT: completion was similar to in-person DOT in NYC (Chuck et al. 2016), so the model's VDOT removes the trip and with it the travel penalty on stopping treatment.
  - Contact investigation: 68% of contacts evaluated by default (NYC Health), 92% of those with TB infection start treatment.
  - Shelter screening: chest X-ray, 84.8% sensitive (van't Hoog et al. 2022).
  - Testing for TB infection: an IGRA blood test, 70% sensitive (Pai et al. 2008). 25% yearly uptake is an assumption.
  - Preventive regimens: 34% completion for 9H and 65% for 3HP at NYC clinics (Stennis et al. 2016), 88% for video-observed 3HP (Lam et al. 2018), and 4R derived from Menzies et al. 2018.
- **Counting.** "People infected" counts each person once; re-infection events are counted separately and labeled as such.
- **Randomness.** Every run is seeded (Mulberry32), so a run number always replays the same story.

## Sources

[`docs/SOURCES.md`](docs/SOURCES.md) lists every NYC Health report (with the figure and page used) and every paper. Every disease and program parameter is in [`src/model/params.ts`](src/model/params.ts) with its value, unit, plausible range, source URL and a one-line note; the generated table is [`docs/PARAMETERS.md`](docs/PARAMETERS.md). Values with no source are marked **ASSUMPTION** in the code and carry an "assumption" badge in the app. They are mostly properties of the illustrative neighborhood: room volumes, the subway car, the shelter, the layout, travel times and the yearly testing uptake.

The app never labels, ranks or describes any racial, ethnic or national-origin group. Place-based variation is shown only as published borough counts and the published range of neighborhood rates.

## Limitations

- **Illustrative setting.** The neighborhood, its buildings, workplaces, subway line, shelter, chest center and travel times are invented. It is not calibrated to any real community.
- **Borrowed effects.** The effects of travel time come from studies in other places (including outside the US), and are combined as if they applied together.
- **The city fit is simple.** No one moves into or out of the city, and parameters do not change over time, so the model does not explain the rise in cases after 2022.
- **Not a forecast.** Results compare levers under these assumptions; they do not predict any real outbreak.
- **Not medical advice.** If you are worried about TB, talk to a health worker or call 311 to find an NYC Health chest center.
- **Not modeled:** drug resistance, HIV, children under 15, people moving in or out during the five years, and seasons. Diagnosis is a fixed average delay, and screen-positive people are assumed to be confirmed and treated.

## Project files

`TASKS.md` (build checklist), `PROGRESS.md` (evidence per task), `DECISIONS.md` (choices made along the way), `BLOCKERS.md`, `MORNING.md` (summary report), `docs/` (sources, parameters, fact-check, style pitches, accessibility report), `screenshots/` (visual QA).
