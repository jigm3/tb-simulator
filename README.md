# Breathing Room

**An interactive simulation of how tuberculosis (TB) moves through a boarding school, and what slows it down.**

One student arrives with undiagnosed TB. You watch 400 students and 40 staff go about five years of school life (dorms, classes, meals, the clinic), then change the plan: screening, preventive treatment for contacts, treatment support, open windows, fewer students per bedroom. A fair test of 100 paired runs shows how many cases your plan averts, with its range.

It is an illustrative teaching tool, not a forecast and not medical advice. See [Limitations](#limitations).

![The campus at the peak of the default run's outbreak: dorms, classrooms with students as coloured dots, live counters, the epidemic curve and the plan controls](screenshots/desktop-main-outbreak.png)

Live site (after GitHub Pages is enabled, see below): https://jigm3.github.io/tb-simulator/

## What you can do

- **Watch one run.** Play, pause and scrub five years. Speeds range from 1 day to 1 month per second (space = play/pause, ←/→ = speed). Each dot is a person; colour *and* shape show their state.
- **Read a person's story.** Click a dot, or use "Show a person's story": *"Arrived with active TB → diagnosed day 195 → treated → reinfected day 524"*.
- **Change the plan.** Diagnosis delay, screening campaigns (symptoms or chest X-ray), preventive treatment for contacts, treatment completion, windows open at night, students per bedroom. The live run and its baseline twin update at once.
- **Choose how infectious the TB is.** Typical (1.25 quanta/h, Riley's ward average), smear-positive (3.9, Escombe 2008's regression) or very infectious (8.2, untreated HIV-positive patients on Escombe's ward). This describes the disease, not your plan, so it changes the baseline too. The default is the conservative typical value, where most introductions stay small.
- **Compare fairly.** "Baseline vs your plan" runs 100 + 100 simulations on paired random seeds in a background worker. It leads with what a plan changes: the share of TB cases prevented, the infections prevented and the chance of a large outbreak (10+ cases), then the absolute counts with their ranges, cumulative cases (median and 90% band) and what changed.
- **Learn.** Six short, cited sections explain latent vs active TB, shared air, treatment and screening, and how to read the model. All parameters are listed in the app.

Dark theme by default with a light toggle, keyboard controls, screen-reader labels and reduced-motion support.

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
npm run perf         # frame rate, worker responsiveness, bundle size (needs a Chrome; set CHROME_PATH)
npm run screenshot   # visual QA screenshots into screenshots/ (needs a Chrome; set CHROME_PATH)
npm run docs:params  # regenerate docs/PARAMETERS.md from src/model/params.ts
```

## Deploying to GitHub Pages

`.github/workflows/deploy.yml` tests, builds and deploys on every push to `main` or `overnight`. One-time setup: in the repository, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**. To deploy from `overnight`, also allow that branch under **Settings → Environments → github-pages → Deployment branches and tags** (by default only the default branch may deploy). The build uses relative asset paths (`base: './'` in `vite.config.ts`), so it works at `https://<user>.github.io/tb-simulator/` without changes.

## The model in brief

- **Two models of the same disease.** An agent-based model (`src/model/abm.ts`) drives what you see. A compartmental model (`src/model/ode.ts`; S, E, L, I, T, relapse windows, R, deaths; solved with RK4) is the check: with homogeneous mixing, the mean of 200 agent runs matches it within a few percent (`src/model/abm.test.ts`).
- **Disease stages.** Never infected → early latent → late latent, or → active TB (infectious) → diagnosed and on treatment → recovered. Rates come from Ragonnet et al. 2022 for ages 15+: about 5% of new infections progress early, then about 0.12% a year. Untreated TB self-cures or kills at rates from Tiemersma et al. 2011. Relapse after complete vs incomplete treatment comes from Menzies et al. 2009. Prior infection protects against progression after reinfection (Andrews et al. 2012).
- **Transmission through shared air.** Each day, each room's risk follows the Wells-Riley equation, P = 1 − exp(−q·p·t / (ACH·V)), from the hours people share it, its volume and its air changes per hour. Windows open or shut changes the air changes (1.6 vs 28 per hour, Escombe et al. 2007). Infectiousness varies strongly between cases (gamma-distributed; mean q = 1.25 quanta/h by default, or 3.9 or 8.2 from the scenario setting, all from Escombe et al. 2008).
- **The school.** 4 dorms of 100 (bedrooms of 8 by default), 16 classes of 25, year-group meal sittings, 40 staff in 5 roles, weekday and weekend timetables. Diagnosed cases are isolated in the clinic while still infectious; their roommates and classmates are traced.
- **Interventions.** Screening finds active cases with the sensitivities from the Cochrane review (symptoms 70.6%, chest X-ray 84.8%). Preventive treatment clears about two-thirds of latent infection in those who finish (IUAT 1982); 82% finish (Sterling et al. 2011). Treatment completion drives relapse.
- **Randomness.** Every run is seeded (Mulberry32), so a run number always replays the same story.

## Parameter sources

Every disease parameter is in [`src/model/params.ts`](src/model/params.ts) with its value, unit, plausible range, source URL and a one-line note. The full table, with per-room risks and consistency checks, is generated as [`docs/PARAMETERS.md`](docs/PARAMETERS.md). Values with no source are marked **ASSUMPTION** in the code and carry an "assumption" badge in the app. They are mostly properties of the invented school: room volumes, students per bedroom, how often windows are open, the spread of infectiousness between cases and the mean time to relapse.

Main sources: WHO TB fact sheet and Global TB Report 2025; Escombe et al. 2007 and 2008 (PLoS Med); Ragonnet et al. 2022 (Int J Epidemiol); Tiemersma et al. 2011 (PLoS One); Bello et al. 2019 (BMC Public Health); Menzies et al. 2009 (PLoS Med); van't Hoog et al. 2022 (Cochrane); IUAT 1982 (Bull WHO); Smieja et al. 2000 (Cochrane); Sterling et al. 2011 (NEJM); Andrews et al. 2012 (Clin Infect Dis); Behr et al. 2018 (BMJ).

## Limitations

- **Illustrative setting.** The school, its rooms and its timetable are invented.
- **Not calibrated to any real school.** No data from a real school were used, and several setting values are assumptions.
- **Not a forecast.** Results compare levers under these assumptions; they do not predict any real outbreak.
- **Not medical advice.** If you are worried about TB, talk to a health worker or your local TB programme.
- **Not modelled:** drug resistance, HIV, children under 15, people joining or leaving during the five years, and holidays. Diagnosis is a fixed average delay, and screen-positive people are assumed to be confirmed and treated.

## Project files

`TASKS.md` (build checklist), `PROGRESS.md` (evidence per task), `DECISIONS.md` (choices made along the way), `BLOCKERS.md`, `MORNING.md` (summary report), `screenshots/` (visual QA).
