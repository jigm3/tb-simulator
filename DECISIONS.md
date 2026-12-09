# Decisions

- Branch: worked on `overnight` as TASKS.md and the user's request asked, not on the session's default `claude/jolly-hypatia-7tfnd3`; the user asked for this branch outright.
- Scaffolded Vite into the scratchpad and copied in only the needed files (the repo already had files, and `rm -rf` is denied); dropped the template's demo assets, CSS and README (task 10 writes the README).
- Kept the template's current versions: React 19, Vite 8, TypeScript 7, Vitest 5; oxlint stays as the template's linter.
- Fonts: `@fontsource/inter` (UI) and `@fontsource/source-serif-4` (headings/explainer), both free (SIL OFL); loaded weights 400/500/600 for Inter and 400/600 for the serif.
- Playwright: installed the `playwright` npm package with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` and launched with `executablePath: process.env.CHROME_PATH` (here `/usr/bin/google-chrome`, Chrome for Testing 158); no browser was downloaded.
- Tests: Vitest with jsdom and @testing-library/react; test files live in `src/**/*.test.ts(x)`.
- Screenshots run through `tsx scripts/screenshot.ts`: it serves `dist/` with `vite preview` on port 4173, saves PNGs at deviceScaleFactor 2 to `screenshots/`, and those screenshots are committed as evidence.
- Task 1: Ragonnet et al. 2017 (Epidemics, latency rates) is paywalled and ScienceDirect returned 403, so I cite the same values as tabulated by Ragonnet et al. 2022 (IJE, open access, Table 1 citing the 2017 paper).
- Task 1: everyone in the school uses the age-15+ latency rates (κ = 2/yr, ε = 0.1/yr). Secondary-school students are mostly 13–18, and the source's 5–14 early-progression rate (2/yr, i.e. about 31% of infections progressing) contradicts the well-known low risk at school age.
- Task 1: self-cure (0.1/yr) and untreated TB death (0.23/yr) come from Tiemersma 2011's 3-year duration and 70% case fatality. Ragonnet's faster values sit at the top of the range.
- Task 1: default infectiousness is Riley's ward average q = 1.25 quanta/h, the most conservative human-derived value; higher values (8.2, 13) are explored in the sensitivity range.
- Task 1: incomplete treatment is approximated by Menzies 2009's relapse rate for regimens with only 1–2 months of rifampin (16%); no source gives relapse for people who stop treatment early.
- Task 1: reinfection after recovery uses the same relative risk as reinfection of latent infection (0.21, Andrews 2012); Ragonnet 2022's range for this is 0.2–1.
- Task 1: ventilation and crowding work mechanistically through the Wells-Riley equation, with sourced air-change rates (closed 1.6, open 28, mechanical 12 ACH); no free multiplier. Room volumes and window habits are labelled ASSUMPTION (illustrative setting).
- Task 1: preventive treatment is offered to all traced contacts without an infection test; only latently infected people benefit. Screen-positive people are assumed to be confirmed and treated (false positives are not modelled).
- Task 1: the school is a closed population, with no infection from the surrounding community (keeps the outbreak attributable to the school).
- Task 1: docs/PARAMETERS.md is generated from params.ts (npm run docs:params), and a test fails if they drift apart.
