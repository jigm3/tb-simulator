# Decisions

- Branch: worked on `overnight` as TASKS.md and the user's request asked, not on the session's default `claude/jolly-hypatia-7tfnd3`; the user asked for this branch outright.
- Scaffolded Vite into the scratchpad and copied in only the needed files (the repo already had files, and `rm -rf` is denied); dropped the template's demo assets, CSS and README (task 10 writes the README).
- Kept the template's current versions: React 19, Vite 8, TypeScript 7, Vitest 5; oxlint stays as the template's linter.
- Fonts: `@fontsource/inter` (UI) and `@fontsource/source-serif-4` (headings/explainer), both free (SIL OFL); loaded weights 400/500/600 for Inter and 400/600 for the serif.
- Playwright: installed the `playwright` npm package with `PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD=1` and launched with `executablePath: process.env.CHROME_PATH` (here `/usr/bin/google-chrome`, Chrome for Testing 158); no browser was downloaded.
- Tests: Vitest with jsdom and @testing-library/react; test files live in `src/**/*.test.ts(x)`.
- Screenshots run through `tsx scripts/screenshot.ts`: it serves `dist/` with `vite preview` on port 4173, saves PNGs at deviceScaleFactor 2 to `screenshots/`, and those screenshots are committed as evidence.
