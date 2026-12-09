# Style pitches

Seven visual directions for Breathing Room (task B4). Each one is selectable with `?style=<name>` and can be compared side by side in the gallery at [`/styles/`](../styles/). **The default style is unchanged**: a pitch only overrides design tokens and a little structural CSS while `?style=` is set, and the default falls back to its own values for every new token.

## How the pitches are built

- All seven live in [`src/styles/registry.ts`](../src/styles/registry.ts): typography and shape tokens, a dark and a light token set, the mode each pitch opens in, and a few lines of structural CSS. [`src/styles/apply.ts`](../src/styles/apply.ts) injects them at start-up; [`src/styles/gallery.tsx`](../src/styles/gallery.tsx) renders the gallery.
- `?style=<name>` survives the address-bar updates (`src/lib/urlState.ts`), so shared links keep the pitch.
- Each pitch opens in the mode it was designed for and remembers the reader's theme under its own key (`br-theme-<name>`), so trying a light-first pitch never changes the default style's dark theme.
- New tokens, all with the default value as fallback: `--pill` (button and switch radius), `--seg-radius` (segmented controls), `--map-corner` and `--map-label-scale` (the canvas map), the `--map-*` colours, `--plan` (the plan line in the comparison) and `--tornado-low/high`.
- Fonts are self-hosted from Fontsource (SIL Open Font License): Fraunces, Space Grotesk, IBM Plex Mono and Atkinson Hyperlegible, alongside the default's Inter and Source Serif 4. A browser downloads a face only when a pitch uses it.

## Accessibility checks

[`src/styles/registry.test.ts`](../src/styles/registry.test.ts) enforces, for every pitch and both modes: text, secondary text, muted text and the accent at least 4.5:1 on all four surfaces; the focus ring at least 3:1; and the four data colours (latent, active TB, on treatment, recovered) against both the chart surface and the map's buildings, with the dataviz palette checks: lightness band, chroma floor, **all-pairs** colour-vision-deficiency separation (OKLab ΔE at least 8 under protanopia and deuteranopia), normal-vision ΔE at least 15 and at least 3:1 contrast for marks. The palettes were found by search against those checks, not picked by eye. The map also draws every state with a different glyph, so colour is never the only cue.

The axe-core audit (`npm run axe`) scans every pitch at desktop and phone size in both modes, and the gallery: no serious or critical violations (see `docs/axe-report.json`).

| Pitch | Mode | Worst colour-blind ΔE (≥ 8) | Worst normal ΔE (≥ 15) | Lowest mark contrast (≥ 3) | Lowest text contrast (≥ 4.5) |
|---|---|---|---|---|---|
| Print edition | dark | 12.3 | 17.3 | 3.06:1 | 5.69:1 |
| Print edition | light | 11.8 | 16.7 | 3.11:1 | 5.76:1 |
| Station signage | dark | 10.6 | 15.0 | 3.07:1 | 6.56:1 |
| Station signage | light | 9.8 | 17.0 | 3.02:1 | 4.96:1 |
| Engineer's drawing | dark | 8.1 | 16.3 | 3.02:1 | 6.06:1 |
| Engineer's drawing | light | 10.0 | 17.4 | 3.00:1 | 5.22:1 |
| Patient chart | dark | 12.5 | 17.7 | 3.07:1 | 5.63:1 |
| Patient chart | light | 12.4 | 19.6 | 3.15:1 | 5.01:1 |
| Surveillance console | dark | 13.8 | 15.5 | 3.01:1 | 7.27:1 |
| Surveillance console | light | 11.3 | 17.0 | 3.25:1 | 5.25:1 |
| Community zine | dark | 13.5 | 20.4 | 3.02:1 | 5.71:1 |
| Community zine | light | 13.6 | 22.0 | 3.06:1 | 5.12:1 |
| Maximum legibility | dark | 12.0 | 18.6 | 3.55:1 | 11.28:1 |
| Maximum legibility | light | 11.5 | 16.3 | 3.03:1 | 8.63:1 |

The default style's data palette now meets the same targets. Its original colours failed the all-pairs colour-blind check (latent amber against recovered green was ΔE 3.3 under protanopia in dark mode; the worst light-mode pair was ΔE 0.9). They were nudged as little as possible: a search over small OKLCH shifts kept the four hues and moved no colour more than ΔE 6.7 (dark) or 6.4 (light) from where it was. Results, on both the panel surface and the map's building fill: dark worst colour-blind ΔE 8.5, worst normal ΔE 17.2, lowest mark contrast 3.51; light 8.3, 15.6 and 3.02. `src/styles/defaultPalette.test.ts` reads `src/index.css` and fails if any of these drops below target.

## Screenshots

Each pitch is shown in the mode it opens in, at 1440×900 (desktop) and 390×844 (phone), on the two key screens: the **main view** (map, live counters and controls, at the default run's outbreak peak) and the **comparison** (video DOT plus contact investigation against the baseline, 100 + 100 runs). Captured with `npm run screenshot:styles` after both critique rounds. The default style is in `default-*.jpg` for reference.

![The /styles gallery, desktop](style-pitches/gallery-desktop.jpg)

## 1. Print edition (`?style=editorial`)

**Concept.** A newspaper data page: warm newsprint, ink-black serif type (Source Serif 4 for text, Fraunces for headlines), hairline rules, a double rule under the masthead and square corners. The model reads as reporting, not software. Opens in light mode.

**Strengths**
- The most credible look for a public-health explainer: it borrows the visual language of data journalism, which readers already trust for numbers with caveats.
- Serif body text is comfortable for the long explanatory passages (explainer, sources, notes).
- Hairline rules instead of boxed cards cut visual noise around the counters and charts.

**Weaknesses**
- Its identity lives in light mode; dark mode is a warm charcoal that is pleasant but less distinctive.
- Small caps and serif text make the dense controls panel feel busier than a sans-serif would.
- Fraunces is an extra font download (18 kB as WOFF2).

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| Opened in dark mode, where it looked like a warm version of the default. Newsprint only shows in light mode. | The pitch now opens in light mode (its own remembered theme, so the default style keeps dark). |
| Buttons, switches and the map's buildings were still rounded, which fights the square newspaper grid. | New shape tokens: pill radius 2px and map corners at 0.25 of the default. |
| Small-caps counter labels such as “Active TB, not yet diagnosed” wrapped with very loose line spacing. | Counter labels use a 1.25 line height. |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| “Your plan” in the comparison chart was drawn in the accent red, which reads as alarm and is close to the active-TB red. | The plan is drawn in the palette's ink blue through a new plan-colour token. |
| The infectiousness segmented control kept its 10px rounded corners. | Segmented controls follow the style's small radius. |

| Main view | Comparison |
|---|---|
| ![Print edition: main view, desktop](style-pitches/editorial-desktop-main.jpg) | ![Print edition: comparison, desktop](style-pitches/editorial-desktop-compare.jpg) |
| ![Print edition: main view, phone](style-pitches/editorial-phone-main.jpg) | ![Print edition: comparison, phone](style-pitches/editorial-phone-compare.jpg) |

## 2. Station signage (`?style=wayfinding`)

**Concept.** Transit wayfinding: Space Grotesk at bold weights, a coloured rule under the header like a station band, section labels set as inverse sign plates, round pill buttons and thick 2px frames. Built to be read at a glance from across a room. Opens in dark mode.

**Strengths**
- Fits the setting: the map has a subway line, and the look borrows the city's own signage vocabulary without copying any real system's branding.
- Bold, uppercase labels make the counters scannable at a distance (good for a projector or a classroom screen).
- The inverse sign-plate section labels make the page easy to navigate when scrolling fast.

**Weaknesses**
- Heavy weights everywhere leave little hierarchy: when every label is bold, nothing stands out.
- Space Grotesk's distinctive “1” and “4” are less familiar in dense tables.
- The look edges towards a real transit brand; it must stay generic (no line colours or route bullets from a real system).

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| The black header band was invisible on the near-black page, so dark mode had no signage cue at all. | A 6px accent rule now runs under the header. |
| Section labels were plain uppercase text, so nothing read as a sign. | Eyebrow labels are inverse plates (light text on dark, or the reverse in light mode). |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| The comparison wrapper got the 2px panel frame, so the headline numbers sat against a border with no padding. | The wrapper is no longer styled as a panel; only the chart and table cards are framed (fix shared by every pitch). |
| The segmented control's 10px corners clashed with the round pill buttons. | Segmented controls follow the style's radius (12px, close to a pill). |

| Main view | Comparison |
|---|---|
| ![Station signage: main view, desktop](style-pitches/wayfinding-desktop-main.jpg) | ![Station signage: comparison, desktop](style-pitches/wayfinding-desktop-compare.jpg) |
| ![Station signage: main view, phone](style-pitches/wayfinding-phone-main.jpg) | ![Station signage: comparison, phone](style-pitches/wayfinding-phone-compare.jpg) |

## 3. Engineer's drawing (`?style=blueprint`)

**Concept.** A cyanotype plan: deep blue paper with a faint drafting grid, pale line work, IBM Plex Mono annotation, uppercase titles, dashed construction frames and square corners. The neighborhood as a technical drawing. Opens in dark mode.

**Strengths**
- The most distinctive of the seven: nobody will mistake it for a generic dashboard.
- The drawing metaphor suits a model: it says “this is a plan of how things work”, not a photo of a real place, which reinforces the “illustrative, not a real community” message.
- Dashed frames separate panels without heavy fills.

**Weaknesses**
- Monospaced body text is slower to read in the long explanatory sections.
- Uppercase headings lose word shapes, which hurts readers with dyslexia.
- Blue paper narrows the usable colour space: the latent and on-treatment colours had to be searched hard to stay apart under colour blindness (worst-case ΔE 8.1 in dark mode, just above the 8 target).

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| Buttons were still pills and the map's buildings had rounded corners: neither belongs on a technical drawing. | Pill radius 0 and map corners 0, so every shape is square. |
| The dashed frame around the whole comparison result pressed the text against the border. | The comparison wrapper is no longer framed (shared fix). |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| The drafting grid at 7% opacity was invisible on most screens. | Grid lines raised to 11% (dark) and 9% (light). |
| The segmented control stayed rounded inside an otherwise square drawing. | Segmented controls are square. |

| Main view | Comparison |
|---|---|
| ![Engineer's drawing: main view, desktop](style-pitches/blueprint-desktop-main.jpg) | ![Engineer's drawing: comparison, desktop](style-pitches/blueprint-desktop-compare.jpg) |
| ![Engineer's drawing: main view, phone](style-pitches/blueprint-phone-main.jpg) | ![Engineer's drawing: comparison, phone](style-pitches/blueprint-phone-compare.jpg) |

## 4. Patient chart (`?style=clinical`)

**Concept.** A calm clinical record: generous white space, medium-weight Inter, soft teal accents, rounded 20px cards with soft shadows instead of borders, and pill-shaped controls. Quiet enough to sit beside real patient information. Opens in light mode.

**Strengths**
- The easiest of the seven to read for long sessions: low contrast between surfaces, high contrast for text.
- Feels at home in a health-department context and would sit comfortably next to clinical guidance.
- Soft shadows rather than borders give a clear hierarchy with little ink.

**Weaknesses**
- The least distinctive pitch: in dark mode it is close to the default.
- Calm can read as bland; the outbreak's urgency is carried only by the data colours.
- Shadows disappear on some low-quality projectors.

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| In dark mode it looked like the default with teal buttons; the concept only shows in light mode. | The pitch opens in light mode. |
| Cards and control groups felt as tight as the default, not airy. | Cards and groups get 22px padding; map corners 1.4 times the default. |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| The square-ish segmented control looked out of place beside the pill buttons. | Segmented controls use a 12px radius. |
| Shared comparison-wrapper fix checked: the result columns now align with the cards. | No further change needed. |

| Main view | Comparison |
|---|---|
| ![Patient chart: main view, desktop](style-pitches/clinical-desktop-main.jpg) | ![Patient chart: comparison, desktop](style-pitches/clinical-desktop-compare.jpg) |
| ![Patient chart: main view, phone](style-pitches/clinical-phone-main.jpg) | ![Patient chart: comparison, phone](style-pitches/clinical-phone-compare.jpg) |

## 5. Surveillance console (`?style=terminal`)

**Concept.** An outbreak desk at 3 a.m.: IBM Plex Mono everywhere, hairline frames, square corners, a prompt glyph before the title, “//” before section labels and phosphor-green figures. Opens in dark mode.

**Strengths**
- Tabular figures and a monospaced grid make every number line up, so it is good for scanning the comparison tables.
- Very low visual noise; the data colours carry all the emphasis.
- Appeals to a technical audience (epidemiologists and modellers).

**Weaknesses**
- Monospace for long text slows reading for a general audience.
- The green-on-black “hacker” look trivialises a disease that affects real people, and may put off the public audience the app is for.
- Close to the blueprint pitch in structure; the two compete for the same niche.

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| Pill buttons and the round-cornered map contradicted the console look. | Pill radius 0 and map corners 0. |
| The comparison wrapper's frame pressed the headline numbers against a border. | Shared fix: the wrapper is no longer framed. |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| Side by side, it was hard to tell from the blueprint pitch at a glance. | Counter values are set in the phosphor accent (contrast at least 4.5:1 on every surface), which gives it a signature. |
| The segmented control stayed rounded. | Segmented controls are square. |

| Main view | Comparison |
|---|---|
| ![Surveillance console: main view, desktop](style-pitches/terminal-desktop-main.jpg) | ![Surveillance console: comparison, desktop](style-pitches/terminal-desktop-compare.jpg) |
| ![Surveillance console: main view, phone](style-pitches/terminal-phone-main.jpg) | ![Surveillance console: comparison, phone](style-pitches/terminal-phone-compare.jpg) |

## 6. Community zine (`?style=risograph`)

**Concept.** A risograph zine handed out at a clinic: warm paper, flat fluorescent-pink and blue ink, thick 2px outlines and hard offset shadows on buttons and cards, Space Grotesk, and highlighted section labels. Opens in light mode.

**Strengths**
- The friendliest pitch: approachable for community outreach and for readers who would never open a “dashboard”.
- Offset shadows make buttons look pressable, which helps first-time users find the controls.
- Highlighted section labels make the page easy to skim.

**Weaknesses**
- Loud: fluorescent pink and offset shadows compete with the data for attention.
- The playful tone can feel wrong for a serious disease if it is not paired with careful copy.
- The paper texture and shadows add visual weight on small phone screens.

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| The pink highlight behind section labels stretched across the full width of the column. | Section labels shrink to fit their text. |
| Opened on dark purple, which hid the paper idea. | The pitch opens in light mode. |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| “Your plan” in the comparison chart was drawn in the same pink as active TB, so a reader could take the plan line for an outbreak. | The plan is drawn in the blue ink through the new plan-colour token. |
| The segmented control's 10px radius did not match the 6px cards. | Segmented controls follow the style's small radius. |

| Main view | Comparison |
|---|---|
| ![Community zine: main view, desktop](style-pitches/risograph-desktop-main.jpg) | ![Community zine: comparison, desktop](style-pitches/risograph-desktop-compare.jpg) |
| ![Community zine: main view, phone](style-pitches/risograph-phone-main.jpg) | ![Community zine: comparison, phone](style-pitches/risograph-phone-compare.jpg) |

## 7. Maximum legibility (`?style=highcontrast`)

**Concept.** Accessibility first: Atkinson Hyperlegible (designed by the Braille Institute for low-vision readers), 17px base text, near-black on white (or white on black), 2px borders, underlined links, bold text buttons and a 4px focus ring. Opens in light mode.

**Strengths**
- Highest contrast of the seven (text at least 8.6:1 in light mode and 11.3:1 in dark mode) and the clearest focus indication.
- Atkinson Hyperlegible separates easily confused characters (I, l and 1; 0 and O), which helps everyone reading small numbers.
- Could ship as an accessibility toggle alongside any other style.

**Weaknesses**
- The slashed zero looks unusual to most readers in large numbers such as “2,000”.
- Larger text means more scrolling, especially on phones.
- It is the plainest pitch; it does not try to say anything about the setting.

**Critique round 1** (screenshots of the first version)

| Problem | Fix |
|---|---|
| Text buttons such as “Try another run” and “Show as table” got heavy boxed borders, which cramped the text. | Text buttons are bold and underlined instead of boxed. |
| Opened in black, although black on white is the more legible default for most readers. | The pitch opens in light mode. |

**Critique round 2** (screenshots after round 1)

| Problem | Fix |
|---|---|
| Map labels were still the default 9–10px, too small for a legibility pitch. | New map label-scale token; this pitch draws map labels 15% larger. |
| The segmented control's radius did not match the 6px cards. | Segmented controls follow the style's small radius. |

| Main view | Comparison |
|---|---|
| ![Maximum legibility: main view, desktop](style-pitches/highcontrast-desktop-main.jpg) | ![Maximum legibility: comparison, desktop](style-pitches/highcontrast-desktop-compare.jpg) |
| ![Maximum legibility: main view, phone](style-pitches/highcontrast-phone-main.jpg) | ![Maximum legibility: comparison, phone](style-pitches/highcontrast-phone-compare.jpg) |

## Ranked recommendation

1. **Print edition.** The best match for what the app is: a careful explainer with numbers, caveats and sources. It earns trust, reads well at length and gives the comparison chart the calm of a newspaper graphic. Recommended as the next direction for the light theme.
2. **Maximum legibility.** Not a brand so much as a mode: the strongest accessibility of the seven. Recommended as an opt-in accessibility setting that can sit on top of whichever style wins.
3. **Patient chart.** Calm, readable and at home in a health department, but too close to the default to be worth a switch on its own; its spacing and soft cards could be folded into the default.
4. **Station signage.** The best fit to the New York setting and great on a projector, but heavy and short on hierarchy, and it must stay clear of any real transit brand.
5. **Community zine.** The right voice for community outreach (a printed handout, a clinic waiting room), but too loud for the analysis screens.
6. **Engineer's drawing.** The most original and a good fit for the “illustrative model” message, but monospace and uppercase hurt reading, and its colour space is the tightest.
7. **Surveillance console.** Excellent for numbers, but the hacker aesthetic sets the wrong tone for a disease that affects real people, and it overlaps with the drawing pitch.

**Recommendation:** keep the default dark style as it is, adopt *Print edition* as the reference for a future light theme, and offer *Maximum legibility* as an accessibility option. The other five stay available through `?style=` for discussion.

## The default style: two more critique rounds (task B5)

The default was critiqued from the full `npm run screenshot` set (main view at day 0, outbreak peak and five years; story; comparison; explainer; citywide model; sensitivity; travel controls; tour; light mode; desktop and phone). These fixes change layout and one chart colour, not the look.

**Round 1**

| Problem | Fix |
|---|---|
| On phones, “Take the guided tour” squeezed beside the title and wrapped into a three-line circle. | Under 600px the header stacks: title first, then the tour and theme buttons on one row, never wrapping their text. |
| In the comparison chart, the baseline (#7a90b8) and your plan (#8fb8ff) were both blue, so the two lines were hard to tell apart. | New `--baseline` token: a neutral grey (#8d939e dark, #767c87 light; 5.8:1 and 3.9:1 on the chart surface, ΔE at least 15 from the plan colour). Used by the chart, legend and PNG export. Pitches keep their own susceptible colour. |
| The two live counters' numbers sat at different heights when one label (“Active TB, not yet diagnosed”) wrapped. | Counters are flex columns with the label taking the slack, so values line up. |
| Light theme: muted text and links were just under AA contrast (found by axe). | Muted text #5f6d83 and links #2b67c9 (see DECISIONS.md). |

**Round 2**

| Problem | Fix |
|---|---|
| On phones, the comparison chart came after nine fact rows, a long scroll away from the headline it illustrates. | The detailed facts are their own grid area: on one column the order is headline numbers, chart, “What changed”, then the facts. Desktop keeps the facts under the headline. |
| A fact's note (for example the reinfection note) wrapped with the 18px figure's tall line spacing. | The figure and its note are separate flex items; the note wraps at its own 1.45 line height. |
