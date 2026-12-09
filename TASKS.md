# Breathing Room: an interactive TB outbreak simulator

## Mission

Build a beautiful, static web app that simulates how tuberculosis spreads through an illustrative boarding school, and how screening, preventive treatment, treatment adherence and ventilation change the outcome. It's an educational model, not a forecast: it shows how epidemiologists reason about TB control, and it's rigorous enough that a public-health person would respect it.

The audience is a curious non-expert, such as a med school interviewer, plus anyone in global health who wants to play with the levers.

## Overnight rules (read these first, follow them all night)

1. **Nobody is awake to answer you.** Never ask a question or wait for input. When you hit a choice, pick the most reasonable option, write it in `DECISIONS.md` (one line: the choice and why), and keep going.
2. **When something is blocked**, log it in `BLOCKERS.md`, work around it or skip that piece, and move on. Never retry the same blocked action more than twice.
3. **Work through the tasks in order.** After each task: run `npm test` and `npm run build`, fix failures, check the box in this file, add a line to `PROGRESS.md` with evidence (commands run, a short output excerpt, screenshot paths), and commit.
4. **Work on the `overnight` branch and push after every task** (`git push origin overnight`). Never push to `main` or force-push; both are blocked on purpose. Pushing after each task means nothing is lost if this cloud session stops.
5. **No made-up medicine.** Every disease parameter comes from a source you actually opened (peer-reviewed paper, WHO, CDC), recorded in `src/model/params.ts` with value, unit, plausible range, source URL and a one-line note. If you can't find a source for a value, mark it `ASSUMPTION` in the code. The UI shows assumptions with a small badge, and they're listed in `MORNING.md`. Never present an assumption as a fact.
6. **Stay in this folder.** Use free resources only: no paid APIs, no keys, no paid fonts or assets.
7. **When all tasks are done**, work through the stretch list. When everything is done, or you are about to run out, write `MORNING.md` (format at the bottom).

## Stack

- Vite + React + TypeScript, static build, deployable to GitHub Pages
- Canvas 2D (or PixiJS if needed for performance) for the animated campus; D3 or a light custom renderer for charts
- Web Worker for batch simulation runs
- Seeded random number generator (for example a small PCG or Mulberry32 implementation) so every run is reproducible
- Vitest for tests, Playwright for screenshots, fonts self-hosted through `@fontsource`

## Design direction ("make it pretty")

- **Look:** calm, modern and clinical, with warmth. A deep navy or charcoal dark theme by default and a light theme toggle. The campus is drawn as clean, minimal building outlines (dorms, classrooms, dining hall, clinic) from a gentle top-down angle, with people as small soft-glowing dots moving along paths through the day.
- **State colors:** colorblind-safe and consistent everywhere (dots, charts, legend), for example susceptible = soft gray-blue, latent infection = amber, active TB = coral red, on treatment = teal, recovered = green. Add shape or ring cues so color isn't the only signal.
- **Motion:** smooth 60 fps animation, a visible day/night cycle tint, easing on every UI transition, and no jank when sliders move.
- **Layout:** campus view large on the left; controls and live epidemic curve on the right (stacked on phones). Big, clear counters (active cases, people on treatment, cases averted).
- **Typography:** a sans like Inter for UI and a refined serif for headings and the explainer. Every chart gets a one-sentence takeaway title.
- **Tone:** respectful. TB is a real disease that affects real communities. No game-like "score," no skulls, no red-flash alarms.
- **Accessibility:** keyboard controls (space = play/pause, arrows = speed), aria labels, contrast at WCAG AA, and a reduced-motion mode that respects the OS setting.

## Tasks

- [x] **0. Pre-flight (the user is watching this one).** This repo already exists on GitHub. Create and switch to a branch named `overnight`, and push it (`git push -u origin overnight`). Scaffold Vite + React + TS with Vitest. Install dependencies and `@fontsource` fonts. For screenshots, use the Chrome already installed in this cloud environment: launch Playwright with `executablePath: process.env.CHROME_PATH` instead of downloading a browser. Set up a `scripts/screenshot.ts` stub. Run `npm test` and `npm run build` once to prove the toolchain works. Stop after this task and report. The user will then start the overnight goal.
- [x] **1. Parameters with sources.** Research TB natural history and control parameters and write `src/model/params.ts` and `docs/PARAMETERS.md` (a table with value, range, unit, source, notes). Cover at least: probability of infection per infectious contact-hour by setting; progression risk from recent (early) latent infection and from late latent infection; time spent in each latent stage; duration of infectiousness before diagnosis; standard treatment duration and how quickly patients stop being infectious on treatment; treatment success rate; preventive-treatment efficacy and completion; screening sensitivity (symptom screening vs chest X-ray); natural recovery or self-cure; and TB mortality. Prefer published TB transmission-modeling papers and WHO guidance. Note where values differ by source.
- [x] **2. Compartmental model.** Write an ODE model in `src/model/ode.ts` with compartments for susceptible, early latent, late latent, active (undiagnosed), on treatment, and recovered, plus deaths. Use a fixed-step RK4 solver. Tests: total population is conserved (births and deaths balanced or tracked), zero transmission means zero new infections, and a reduced SIR special case matches the analytic final-size relation within 1%.
- [x] **3. Agent-based school model.** In `src/model/abm.ts`, model about 400 students and 40 staff with a daily schedule (dorm at night, classrooms by cohort, a shared dining hall, a clinic). Transmission happens per shared room-hour using the parameters plus a room ventilation factor. Use a seeded RNG. Tests: the same seed gives an identical run; with homogeneous mixing enabled, the mean of 200 runs tracks the ODE curve within a documented tolerance; and the per-agent state machine never makes an illegal transition (for example recovered → early latent without reinfection rules).
- [x] **4. Interventions.** Add sliders and toggles, each wired into both models:
  - periodic screening campaign: interval and method (symptom vs chest X-ray), using sensitivity from params
  - preventive treatment for contacts of each diagnosed case: coverage and completion
  - treatment adherence: the share completing treatment, with incomplete treatment leading to relapse risk from params
  - ventilation and crowding in dorms (an explicit `ASSUMPTION`-badged multiplier unless sourced)
  - diagnosis delay: days from symptoms to diagnosis
- [x] **5. Campus visualization.** An animated canvas campus: buildings, paths, dots moving through the daily schedule, colored by state, with a day/night tint. Controls: play, pause, speed (1 day to 1 month per second), and a timeline scrubber. Clicking an agent shows its story ("Infected in Dorm B on day 41 → active TB day 230 → diagnosed day 262 → treated"). Live counters and a live stacked-area epidemic curve beside it.
- [x] **6. Scenario comparison.** "Baseline vs your plan": run 100 seeded runs of each in a Web Worker and show the median with a 90% band for active cases over 5 years. Show a big "cases averted" number with its range and a small table of what changed. The UI stays responsive during runs, with a progress bar.
- [x] **7. Explainer.** A short scrolling explainer of 5–6 sections in plain language: latent vs active TB, why most infected people never get sick, why finishing treatment matters (relapse and drug resistance), what screening can and can't catch, and how to read this model. Every factual claim cites a source from `docs/PARAMETERS.md` or another opened source. End with a clear limitations box: illustrative setting, not calibrated to any real school, not a forecast, not medical advice.
- [x] **8. Performance.** 60 fps animation with 440 agents on a mid-range laptop, worker batch runs that never block the UI, and a production bundle under about 500 KB gzipped (report the actual size).
- [x] **9. Visual QA loop.** Write `scripts/screenshot.ts` to capture the main view (paused at day 0, mid-outbreak and at 5 years), the scenario comparison, the explainer and an agent story popover, at 1440×900 and 390×844, into `screenshots/`. Look at each one and critique it against the design direction: alignment, spacing, overlaps, legibility, color consistency, and whether it looks professional and calm. Fix the problems, re-shoot, and repeat at least 3 rounds. Record what changed each round in `PROGRESS.md`.
- [x] **10. Ready for GitHub Pages.** Set the Vite `base` for a project page, add a GitHub Actions deploy workflow that runs on push to `main` (it won't run until the user merges `overnight` into `main`), and write `README.md` (what it is, a screenshot, how to run, model summary, parameter sources, limitations). Push to `overnight` only.

## Stretch (only after 0–10 are done)

- [x] Sensitivity analysis: a tornado chart showing which parameters change "cases averted" the most across their ranges
- [ ] A second setting: a dense apartment block or a shelter, with its own schedule — **Skipped.** The agent model, its tests and the campus renderer are built around the school's dorms, classes and meal sittings (about 50 school-specific references in `abm.ts`, plus a hand-placed 630-line campus layout). A second setting means generalising both, writing a second layout and schedule, and adding a new batch of unsourced room sizes, occupancies and timetables as ASSUMPTIONs. That is a multi-hour change with real regression risk to finished, verified work, so I left it for a deliberate follow-up. See MORNING.md for the suggested approach.
- [x] Shareable scenarios: encode all slider values in the URL
- [x] Export a scenario comparison as a PNG with title, parameters and source line
- [x] Guided "tour" that walks through 3 preset scenarios with annotations

## Follow-up goal: NYC setting, fact-check, quality and style pitches

The boarding school was replaced first by an invented small town and then by New York City (Part A). Tasks 3, 5 and 7 above describe the original school build; the NYC setting supersedes them (see DECISIONS.md, "Part A (NYC)").

- [x] ~~**A. Town setting.**~~ Superseded by A-NYC.
- [x] **A-NYC 1. Citywide layer.** Compartmental model by borough fitted to NYC Health annual-report counts 2011–2019, compared with 2021–2025; calibration chart; reports cited in docs/SOURCES.md.
- [x] **A-NYC 2. Neighborhood layer.** Illustrative, unnamed neighborhood of 2,000 adults: apartment buildings, workplaces, a subway line, a shelter and a chest center, with buildings across an expressway far from it. Labeled illustrative and not calibrated.
- [x] **A-NYC 3. Levers.** Chest center open/closed and travel time, LTBI testing and regimen (9H/3HP/4R), shelter screening, contact investigation, VDOT; each sourced or ASSUMPTION.
- [x] **A-NYC 4. No group labels.** Only borough and published neighborhood rate ranges; no racial, ethnic or national-origin group is labeled, ranked or described.
- [x] **A-NYC 5. Unique people infected** in every headline; re-infection events a labeled secondary number.
- [x] **A-NYC 6. Visualization, explainer, tour, tests, screenshots** updated for the neighborhood.
- [x] **B1. Fact-check.** Open every source in docs/PARAMETERS.md and docs/SOURCES.md, check every number and claim in the app, fix or remove mismatches, log each check in docs/FACT-CHECK.md.
- [x] **B2. Coverage.** At least 85% line coverage on model code, with meaningful tests; report it.
- [ ] **B3. Accessibility audit.** axe-core through Playwright on every page; fix every serious or critical issue.
- [x] **B4. Style pitches.** 7 distinct themes on shared tokens, selectable with `?style=<name>`, a /styles gallery, docs/STYLE-PITCHES.md with screenshots, 2 critique rounds per style and a ranked recommendation.
- [ ] **B5. Default style.** 2 more critique-and-fix rounds.
- [ ] **B6. MORNING.md.** What changed and how to view each style.

## MORNING.md format

```
# Morning report
## Done (task number, one line each, with evidence pointer)
## Not done or partial (why)
## Parameters marked ASSUMPTION (all of them, with the value used)
## Decisions I made that you should check (top 5 from DECISIONS.md)
## Blockers (from BLOCKERS.md, with what you need to do)
## How to look at it: exact commands
```
