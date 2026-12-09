/**
 * Visual style pitches (task B4), selectable with ?style=<name>. The default style is the
 * one in index.css and is untouched: a style only overrides design tokens (and a little
 * structural CSS) when ?style=<name> is set, or inside a gallery card.
 *
 * Every style defines a dark and a light mode, so the theme toggle keeps working. Text
 * tokens meet WCAG AA (4.5:1) on every surface, and the four data colours (latent, active,
 * on treatment, recovered) pass the dataviz palette checks for both modes: lightness band,
 * chroma floor, all-pairs colour-vision-deficiency separation (OKLab ΔE ≥ 8 under protan and
 * deutan simulation), the normal-vision floor and 3:1 contrast against the chart surface.
 * src/styles/registry.test.ts enforces all of this.
 */

export type Mode = 'dark' | 'light'

/** Colour tokens a style sets for one mode. Names match the CSS custom properties. */
export interface ModeTokens {
  bg: string
  'bg-elev': string
  surface: string
  'surface-2': string
  border: string
  'border-strong': string
  text: string
  'text-2': string
  'text-3': string
  accent: string
  focus: string
  night: string
  /** Susceptible: a muted neutral */
  'c-s': string
  /** Latent infection */
  'c-l': string
  /** Active TB */
  'c-i': string
  /** On treatment */
  'c-t': string
  /** Recovered or cleared */
  'c-r': string
  /** Died */
  'c-d': string
  'map-ground': string
  'map-lane': string
  'map-building': string
  'map-room': string
  'map-night': string
  'map-window': string
  'map-subway': string
  'tornado-low': string
  'tornado-high': string
  shadow: string
}

export interface StylePitch {
  name: string
  title: string
  /** One-line concept */
  concept: string
  /** Typography and shape tokens shared by both modes */
  shape: {
    'font-ui': string
    'font-serif': string
    radius: string
    'radius-sm': string
    /** Radius of pill-shaped controls (buttons, switches, chips); the default style uses 999px */
    pill: string
    /** Multiplier for the map canvas's corner radii: 1 is the default, 0 is square */
    'map-corner': string
  }
  /** The mode the pitch is designed around; used until the reader picks one */
  mode: Mode
  /** Base font size of the page */
  fontSize?: string
  dark: ModeTokens
  light: ModeTokens
  /** Structural CSS, written against `&`, which is replaced by the style's scope selector */
  css: string
}

const SANS = "'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif"
const SERIF = "'Source Serif 4', Georgia, 'Times New Roman', serif"
const GROTESK = "'Space Grotesk', 'Inter', system-ui, sans-serif"
const MONO = "'IBM Plex Mono', ui-monospace, 'SFMono-Regular', Menlo, monospace"
const FRAUNCES = "'Fraunces', 'Source Serif 4', Georgia, serif"
const ATKINSON = "'Atkinson Hyperlegible', 'Inter', system-ui, sans-serif"

/** Containers that read as panels: cards, counters, control groups, the map frame, chart panels. */
const PANELS = ':is(.card, .counter, .group, .hood, .city-panel, .tour, .tornado-wrap, .story-popover)'

export const STYLES: StylePitch[] = [
  {
    name: 'editorial',
    title: 'Print edition',
    concept: 'A newspaper data page: warm newsprint, ink-black serif type, hairline rules and square corners. The model reads as reporting, not software.',
    shape: { 'font-ui': SERIF, 'font-serif': FRAUNCES, radius: '2px', 'radius-sm': '2px', pill: '2px', 'map-corner': '0.25' },
    mode: 'light',
    fontSize: '16px',
    light: {
      bg: '#f3eee4',
      'bg-elev': '#fbf8f2',
      surface: '#faf6ee',
      'surface-2': '#ece5d7',
      border: '#d6ccba',
      'border-strong': '#8f8370',
      text: '#1c1915',
      'text-2': '#463f35',
      'text-3': '#5f5648',
      accent: '#8a1c1c',
      focus: '#8a1c1c',
      night: 'rgba(40, 30, 15, 0.14)',
      'c-s': '#6f6658',
      'c-l': '#bc7f1b',
      'c-i': '#a1443b',
      'c-t': '#2364ba',
      'c-r': '#2d9d85',
      'c-d': '#8a8172',
      'map-ground': '#ece5d7',
      'map-lane': '#ddd3c1',
      'map-building': '#fbf8f2',
      'map-room': 'rgba(70, 55, 30, 0.10)',
      'map-night': 'rgba(40, 30, 15, 0.20)',
      'map-window': 'rgba(200, 140, 40, 0.5)',
      'map-subway': '#62594b',
      'tornado-low': '#2364ba',
      'tornado-high': '#bc7f1b',
      shadow: 'none',
    },
    dark: {
      bg: '#191713',
      'bg-elev': '#23201b',
      surface: '#1e1b17',
      'surface-2': '#29251f',
      border: '#39342b',
      'border-strong': '#6d6454',
      text: '#f1ebe0',
      'text-2': '#cdc3b2',
      'text-3': '#a89d89',
      accent: '#e9917f',
      focus: '#e9917f',
      night: 'rgba(0, 0, 0, 0.3)',
      'c-s': '#a39882',
      'c-l': '#b78c25',
      'c-i': '#a35463',
      'c-t': '#1576c2',
      'c-r': '#2fb195',
      'c-d': '#857a68',
      'map-ground': '#1b1915',
      'map-lane': '#2a261f',
      'map-building': '#24211b',
      'map-room': 'rgba(240, 225, 200, 0.08)',
      'map-night': 'rgba(0, 0, 0, 0.45)',
      'map-window': 'rgba(255, 200, 120, 0.5)',
      'map-subway': '#a89d89',
      'tornado-low': '#1576c2',
      'tornado-high': '#b78c25',
      shadow: 'none',
    },
    css: `
& h1, & h2 { font-weight: 600; letter-spacing: -0.02em; }
& .brand h1 { font-size: 34px; }
& .site-header { border-bottom: 3px double var(--text); margin-bottom: 20px; }
& ${PANELS} { box-shadow: none; border-color: var(--border-strong); border-width: 0 0 0 0; border-top: 1px solid var(--border-strong); border-radius: 0; background: transparent; }
& .hood { border: 1px solid var(--border-strong); }
& .eyebrow, & .counter-label { font-variant: small-caps; letter-spacing: 0.06em; text-transform: lowercase; font-size: 14px; }
& .counter-label { line-height: 1.25; }
& { --plan: var(--c-t); }
`,
  },
  {
    name: 'wayfinding',
    title: 'Station signage',
    concept: 'Transit wayfinding: bold grotesque type, black bands, round line bullets and thick rules. Built to be read at a glance from across a room.',
    shape: { 'font-ui': GROTESK, 'font-serif': GROTESK, radius: '10px', 'radius-sm': '999px', pill: '999px', 'map-corner': '1' },
    mode: 'dark',
    light: {
      bg: '#ffffff',
      'bg-elev': '#ffffff',
      surface: '#f4f4f2',
      'surface-2': '#e8e8e5',
      border: '#c9c9c4',
      'border-strong': '#1a1a1a',
      text: '#111111',
      'text-2': '#333333',
      'text-3': '#555555',
      accent: '#0b5bd3',
      focus: '#0b5bd3',
      night: 'rgba(0, 0, 0, 0.12)',
      'c-s': '#6a6a6a',
      'c-l': '#b87709',
      'c-i': '#8c3f37',
      'c-t': '#1d75bd',
      'c-r': '#439d72',
      'c-d': '#8a8a8a',
      'map-ground': '#ececea',
      'map-lane': '#d9d9d5',
      'map-building': '#ffffff',
      'map-room': 'rgba(0, 0, 0, 0.08)',
      'map-night': 'rgba(0, 0, 0, 0.18)',
      'map-window': 'rgba(240, 170, 40, 0.55)',
      'map-subway': '#1a1a1a',
      'tornado-low': '#1d75bd',
      'tornado-high': '#b87709',
      shadow: 'none',
    },
    dark: {
      bg: '#0e0e0e',
      'bg-elev': '#181818',
      surface: '#141414',
      'surface-2': '#222222',
      border: '#3a3a3a',
      'border-strong': '#9a9a9a',
      text: '#ffffff',
      'text-2': '#d6d6d6',
      'text-3': '#ababab',
      accent: '#6aa8ff',
      focus: '#6aa8ff',
      night: 'rgba(0, 0, 0, 0.35)',
      'c-s': '#9a9a9a',
      'c-l': '#9a7500',
      'c-i': '#a04e5c',
      'c-t': '#425fd1',
      'c-r': '#73ad64',
      'c-d': '#7a7a7a',
      'map-ground': '#111111',
      'map-lane': '#262626',
      'map-building': '#1b1b1b',
      'map-room': 'rgba(255, 255, 255, 0.07)',
      'map-night': 'rgba(0, 0, 0, 0.5)',
      'map-window': 'rgba(255, 200, 90, 0.5)',
      'map-subway': '#d6d6d6',
      'tornado-low': '#425fd1',
      'tornado-high': '#9a7500',
      shadow: 'none',
    },
    css: `
& h1, & h2, & h3 { font-weight: 700; letter-spacing: -0.02em; }
& .site-header { background: #111; color: #fff; margin: -20px -28px 24px; padding: 18px 28px; }
& .site-header .tagline { color: #d6d6d6; }
& .site-header :is(.tour-launch, .theme-toggle) { background: #111; color: #fff; border: 2px solid #fff; }
& ${PANELS} { border-width: 2px; border-color: var(--border-strong); box-shadow: none; }
& .eyebrow, & .counter-label, & legend { text-transform: uppercase; letter-spacing: 0.08em; font-weight: 700; font-size: 12px; }
& :is(.primary-button, .ghost-button, .tour-launch, .theme-toggle) { font-weight: 700; }
& .site-header { border-bottom: 6px solid var(--accent); }
& .eyebrow { display: inline-block; width: fit-content; background: var(--text); color: var(--bg); padding: 3px 10px; border-radius: 3px; }
`,
  },
  {
    name: 'blueprint',
    title: 'Engineer’s drawing',
    concept: 'A cyanotype plan: deep blue paper, pale line work, monospaced annotation and dashed construction lines. The neighborhood as a technical drawing.',
    shape: { 'font-ui': MONO, 'font-serif': MONO, radius: '0px', 'radius-sm': '0px', pill: '0px', 'map-corner': '0' },
    mode: 'dark',
    fontSize: '14px',
    dark: {
      bg: '#0b2545',
      'bg-elev': '#0f2d52',
      surface: '#0d2a4c',
      'surface-2': '#133561',
      border: '#2b5488',
      'border-strong': '#6f95c8',
      text: '#eaf2ff',
      'text-2': '#c4d6f0',
      'text-3': '#9fb8db',
      accent: '#ffd166',
      focus: '#ffd166',
      night: 'rgba(0, 10, 30, 0.3)',
      'c-s': '#9fb8db',
      'c-l': '#8d7415',
      'c-i': '#e8387e',
      'c-t': '#059fac',
      'c-r': '#77af26',
      'c-d': '#7d93b3',
      'map-ground': '#0c2848',
      'map-lane': '#14386a',
      'map-building': '#0f2e54',
      'map-room': 'rgba(180, 210, 255, 0.12)',
      'map-night': 'rgba(0, 8, 25, 0.45)',
      'map-window': 'rgba(255, 210, 110, 0.5)',
      'map-subway': '#c4d6f0',
      'tornado-low': '#059fac',
      'tornado-high': '#8d7415',
      shadow: 'none',
    },
    light: {
      bg: '#f5f8fc',
      'bg-elev': '#ffffff',
      surface: '#fbfcfe',
      'surface-2': '#e8eef7',
      border: '#b7c8e0',
      'border-strong': '#5b7fb3',
      text: '#0d2a52',
      'text-2': '#2d4b78',
      'text-3': '#45608a',
      accent: '#a8420a',
      focus: '#a8420a',
      night: 'rgba(13, 42, 82, 0.12)',
      'c-s': '#5d769c',
      'c-l': '#b98832',
      'c-i': '#cb0158',
      'c-t': '#2aa490',
      'c-r': '#24662a',
      'c-d': '#8394ad',
      'map-ground': '#eef3fa',
      'map-lane': '#d6e1f0',
      'map-building': '#ffffff',
      'map-room': 'rgba(13, 42, 82, 0.08)',
      'map-night': 'rgba(13, 42, 82, 0.18)',
      'map-window': 'rgba(230, 160, 40, 0.5)',
      'map-subway': '#2d4b78',
      'tornado-low': '#2aa490',
      'tornado-high': '#b98832',
      shadow: 'none',
    },
    css: `
& { --grid-line: rgba(160, 195, 240, 0.07); background-image: linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px); background-size: 24px 24px; }
&[data-theme='light'], &[data-mode='light'] { --grid-line: rgba(13, 42, 82, 0.06); }
& h1, & h2, & h3 { font-weight: 600; letter-spacing: 0; text-transform: uppercase; }
& .brand h1 { font-size: 24px; }
& ${PANELS} { border-style: dashed; border-color: var(--border-strong); box-shadow: none; }
& .eyebrow::before { content: '§ '; }
`,
  },
  {
    name: 'clinical',
    title: 'Patient chart',
    concept: 'A calm clinical record: white space, light type, soft teal and pill-shaped controls. Quiet enough to sit beside real patient information.',
    shape: { 'font-ui': SANS, 'font-serif': SANS, radius: '20px', 'radius-sm': '999px', pill: '999px', 'map-corner': '1.4' },
    mode: 'light',
    light: {
      bg: '#f4f8f8',
      'bg-elev': '#ffffff',
      surface: '#ffffff',
      'surface-2': '#eaf2f2',
      border: '#dbe6e6',
      'border-strong': '#9db3b3',
      text: '#13292b',
      'text-2': '#3d5557',
      'text-3': '#56696b',
      accent: '#00727a',
      focus: '#00727a',
      night: 'rgba(20, 60, 70, 0.1)',
      'c-s': '#6f8789',
      'c-l': '#8b4e0d',
      'c-i': '#ae237f',
      'c-t': '#029fba',
      'c-r': '#2c9f12',
      'c-d': '#94a5a6',
      'map-ground': '#eef4f4',
      'map-lane': '#dde8e8',
      'map-building': '#ffffff',
      'map-room': 'rgba(20, 70, 80, 0.07)',
      'map-night': 'rgba(20, 50, 70, 0.16)',
      'map-window': 'rgba(240, 180, 70, 0.5)',
      'map-subway': '#3d5557',
      'tornado-low': '#029fba',
      'tornado-high': '#8b4e0d',
      shadow: '0 1px 2px rgba(20, 60, 70, 0.05), 0 12px 32px rgba(20, 60, 70, 0.06)',
    },
    dark: {
      bg: '#0f1a1c',
      'bg-elev': '#152325',
      surface: '#132022',
      'surface-2': '#1b2c2f',
      border: '#24393c',
      'border-strong': '#4c6b6b',
      text: '#e8f2f2',
      'text-2': '#b4c8c8',
      'text-3': '#8ea6a6',
      accent: '#5cc8cf',
      focus: '#5cc8cf',
      night: 'rgba(0, 10, 12, 0.3)',
      'c-s': '#8ea6a6',
      'c-l': '#986311',
      'c-i': '#b94083',
      'c-t': '#169fd9',
      'c-r': '#33b373',
      'c-d': '#62797a',
      'map-ground': '#111d1f',
      'map-lane': '#1c2d30',
      'map-building': '#172628',
      'map-room': 'rgba(200, 235, 235, 0.07)',
      'map-night': 'rgba(0, 8, 10, 0.45)',
      'map-window': 'rgba(255, 210, 130, 0.45)',
      'map-subway': '#b4c8c8',
      'tornado-low': '#169fd9',
      'tornado-high': '#986311',
      shadow: '0 12px 32px rgba(0, 0, 0, 0.25)',
    },
    css: `
& h1, & h2, & h3 { font-weight: 500; letter-spacing: -0.015em; }
& ${PANELS} { border-color: transparent; box-shadow: var(--shadow); }
& .hood { border-color: var(--border); }
& .card, & .group { padding: 22px; }
& .eyebrow { letter-spacing: 0.04em; }
`,
  },
  {
    name: 'terminal',
    title: 'Surveillance console',
    concept: 'An outbreak desk at 3 a.m.: monospaced everything, hairline frames, phosphor-green highlights. Dense, exact and unapologetically technical.',
    shape: { 'font-ui': MONO, 'font-serif': MONO, radius: '0px', 'radius-sm': '0px', pill: '0px', 'map-corner': '0' },
    mode: 'dark',
    fontSize: '14px',
    dark: {
      bg: '#050806',
      'bg-elev': '#0a0f0b',
      surface: '#080c09',
      'surface-2': '#0f1611',
      border: '#1d2b20',
      'border-strong': '#3f5c45',
      text: '#d7f7dc',
      'text-2': '#a6d6ad',
      'text-3': '#7fae87',
      accent: '#5cf08a',
      focus: '#5cf08a',
      night: 'rgba(0, 0, 0, 0.35)',
      'c-s': '#6f8f75',
      'c-l': '#8a6b03',
      'c-i': '#963e82',
      'c-t': '#22a8b8',
      'c-r': '#3db553',
      'c-d': '#556b59',
      'map-ground': '#070b08',
      'map-lane': '#111a13',
      'map-building': '#0b110c',
      'map-room': 'rgba(120, 240, 150, 0.06)',
      'map-night': 'rgba(0, 0, 0, 0.5)',
      'map-window': 'rgba(120, 240, 150, 0.35)',
      'map-subway': '#7fae87',
      'tornado-low': '#22a8b8',
      'tornado-high': '#8a6b03',
      shadow: 'none',
    },
    light: {
      bg: '#f2f1ea',
      'bg-elev': '#fbfaf5',
      surface: '#f7f6f0',
      'surface-2': '#e7e5db',
      border: '#cfccbf',
      'border-strong': '#7f7b6c',
      text: '#141410',
      'text-2': '#3b3a33',
      'text-3': '#57554b',
      accent: '#0f6b2f',
      focus: '#0f6b2f',
      night: 'rgba(20, 20, 10, 0.12)',
      'c-s': '#77746a',
      'c-l': '#948b1a',
      'c-i': '#7a3d66',
      'c-t': '#0d8aa2',
      'c-r': '#306c0e',
      'c-d': '#9d998c',
      'map-ground': '#ecebe3',
      'map-lane': '#dcdad0',
      'map-building': '#fbfaf5',
      'map-room': 'rgba(20, 20, 10, 0.07)',
      'map-night': 'rgba(20, 20, 10, 0.18)',
      'map-window': 'rgba(200, 160, 40, 0.45)',
      'map-subway': '#3b3a33',
      'tornado-low': '#0d8aa2',
      'tornado-high': '#948b1a',
      shadow: 'none',
    },
    css: `
& h1, & h2, & h3 { font-weight: 600; letter-spacing: 0; }
& .brand h1::before { content: '> '; color: var(--accent); }
& .brand h1 { font-size: 24px; }
& ${PANELS} { box-shadow: none; border-color: var(--border-strong); }
& .eyebrow::before { content: '// '; }
& :is(.counter-value) { font-variant-numeric: tabular-nums; }
`,
  },
  {
    name: 'risograph',
    title: 'Community zine',
    concept: 'A risograph zine handed out at a clinic: warm paper, flat fluorescent ink, thick outlines and offset shadows. Friendly, physical and loud.',
    shape: { 'font-ui': GROTESK, 'font-serif': GROTESK, radius: '6px', 'radius-sm': '6px', pill: '10px', 'map-corner': '0.75' },
    mode: 'light',
    light: {
      bg: '#f6f0e4',
      'bg-elev': '#fffaf0',
      surface: '#fffaf0',
      'surface-2': '#f0e6d2',
      border: '#1d1a2e',
      'border-strong': '#1d1a2e',
      text: '#1d1a2e',
      'text-2': '#3d3852',
      'text-3': '#544e69',
      accent: '#b8175a',
      focus: '#2b4cd6',
      night: 'rgba(29, 26, 46, 0.12)',
      'c-s': '#7b7590',
      'c-l': '#aa8902',
      'c-i': '#e165a5',
      'c-t': '#486ae6',
      'c-r': '#096b43',
      'c-d': '#a39fb3',
      'map-ground': '#f0e6d2',
      'map-lane': '#e4d7bd',
      'map-building': '#fffaf0',
      'map-room': 'rgba(29, 26, 46, 0.08)',
      'map-night': 'rgba(29, 26, 46, 0.18)',
      'map-window': 'rgba(240, 170, 50, 0.5)',
      'map-subway': '#1d1a2e',
      'tornado-low': '#486ae6',
      'tornado-high': '#aa8902',
      shadow: '4px 4px 0 #1d1a2e',
    },
    dark: {
      bg: '#1c1830',
      'bg-elev': '#262040',
      surface: '#221d3a',
      'surface-2': '#2e2850',
      border: '#cfc7e8',
      'border-strong': '#efe9ff',
      text: '#f6f0e4',
      'text-2': '#d7cfe8',
      'text-3': '#b3a9cc',
      accent: '#ff7cb1',
      focus: '#ffd166',
      night: 'rgba(5, 0, 20, 0.3)',
      'c-s': '#a59bc0',
      'c-l': '#8f6d14',
      'c-i': '#b73d95',
      'c-t': '#0676f0',
      'c-r': '#34b668',
      'c-d': '#7d7598',
      'map-ground': '#1f1a36',
      'map-lane': '#2e2850',
      'map-building': '#262040',
      'map-room': 'rgba(240, 230, 255, 0.08)',
      'map-night': 'rgba(5, 0, 20, 0.45)',
      'map-window': 'rgba(255, 200, 120, 0.5)',
      'map-subway': '#d7cfe8',
      'tornado-low': '#0676f0',
      'tornado-high': '#8f6d14',
      shadow: '4px 4px 0 #000000',
    },
    css: `
& h1, & h2, & h3 { font-weight: 700; letter-spacing: -0.02em; }
& .brand h1 { font-size: 32px; }
& ${PANELS} { border: 2px solid var(--border-strong); box-shadow: var(--shadow); }
& :is(.primary-button, .ghost-button, .tour-launch, .theme-toggle) { border: 2px solid var(--border-strong); box-shadow: 3px 3px 0 var(--border-strong); font-weight: 700; }
& { --plan: var(--c-t); }
& .eyebrow { background: var(--accent); color: var(--bg-elev); display: inline-block; width: fit-content; padding: 2px 8px; border-radius: 4px; }
`,
  },
  {
    name: 'highcontrast',
    title: 'Maximum legibility',
    concept: 'Accessibility first: a typeface designed for low vision, larger text, pure black and white, heavy borders, underlined links and a thick focus ring.',
    shape: { 'font-ui': ATKINSON, 'font-serif': ATKINSON, radius: '6px', 'radius-sm': '6px', pill: '8px', 'map-corner': '0.75' },
    mode: 'light',
    fontSize: '17px',
    dark: {
      bg: '#000000',
      'bg-elev': '#000000',
      surface: '#0a0a0a',
      'surface-2': '#1a1a1a',
      border: '#8c8c8c',
      'border-strong': '#ffffff',
      text: '#ffffff',
      'text-2': '#f0f0f0',
      'text-3': '#d0d0d0',
      accent: '#ffd60a',
      focus: '#ffd60a',
      night: 'rgba(0, 0, 0, 0.3)',
      'c-s': '#b8b8b8',
      'c-l': '#c18c31',
      'c-i': '#c75279',
      'c-t': '#2599e6',
      'c-r': '#3e7516',
      'c-d': '#8c8c8c',
      'map-ground': '#000000',
      'map-lane': '#262626',
      'map-building': '#0a0a0a',
      'map-room': 'rgba(255, 255, 255, 0.12)',
      'map-night': 'rgba(0, 0, 0, 0.4)',
      'map-window': 'rgba(255, 214, 10, 0.45)',
      'map-subway': '#ffffff',
      'tornado-low': '#2599e6',
      'tornado-high': '#c18c31',
      shadow: 'none',
    },
    light: {
      bg: '#ffffff',
      'bg-elev': '#ffffff',
      surface: '#ffffff',
      'surface-2': '#f0f0f0',
      border: '#6b6b6b',
      'border-strong': '#000000',
      text: '#000000',
      'text-2': '#1a1a1a',
      'text-3': '#333333',
      accent: '#0039a6',
      focus: '#0039a6',
      night: 'rgba(0, 0, 0, 0.1)',
      'c-s': '#595959',
      'c-l': '#cb8443',
      'c-i': '#ce507f',
      'c-t': '#1078c9',
      'c-r': '#366c06',
      'c-d': '#8c8c8c',
      'map-ground': '#f5f5f5',
      'map-lane': '#d9d9d9',
      'map-building': '#ffffff',
      'map-room': 'rgba(0, 0, 0, 0.1)',
      'map-night': 'rgba(0, 0, 0, 0.16)',
      'map-window': 'rgba(230, 160, 0, 0.5)',
      'map-subway': '#000000',
      'tornado-low': '#1078c9',
      'tornado-high': '#cb8443',
      shadow: 'none',
    },
    css: `
& h1, & h2, & h3 { font-weight: 700; letter-spacing: 0; }
& ${PANELS} { border-width: 2px; border-color: var(--border-strong); box-shadow: none; }
& a { text-decoration: underline; text-decoration-thickness: 2px; }
& :focus-visible { outline: 4px solid var(--focus); outline-offset: 3px; }
& :is(.primary-button, .ghost-button, .tour-launch, .theme-toggle) { border: 2px solid var(--border-strong); font-weight: 700; }
& { --map-label-scale: 1.15; }
& .text-button { font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 3px; }
`,
  },
]

export const STYLE_NAMES: string[] = STYLES.map((s) => s.name)

export function findStyle(name: string | null | undefined): StylePitch | undefined {
  return STYLES.find((s) => s.name === name)
}

/** The style named in a query string, if it is a known one. */
export function styleFromSearch(search: string): string | null {
  const name = new URLSearchParams(search).get('style')
  return findStyle(name) ? name : null
}

function decls(tokens: Record<string, string>): string {
  return Object.entries(tokens)
    .map(([k, v]) => `--${k}: ${v};`)
    .join(' ')
}

/**
 * CSS for one style. `scope` is the selector it applies to: `:root[data-style='x']` for the
 * app, or `[data-style-card='x']` for a gallery specimen.
 */
export function styleCss(s: StylePitch, scope: string): string {
  // Pitches keep their own susceptible colour as the comparison baseline
  const shape = `${decls(s.shape)} --seg-radius: min(var(--radius-sm), 12px); --baseline: var(--c-s);`
  const font = s.fontSize ? `font-size: ${s.fontSize};` : ''
  const dark = `${scope} { ${shape} ${decls(s.dark as unknown as Record<string, string>)} color-scheme: dark; font-family: var(--font-ui); ${font} background: var(--bg); color: var(--text); }`
  // The app's light mode follows <html data-theme>; a gallery specimen sets data-mode itself.
  const light = `${scope}[data-theme='light'], ${scope}[data-mode='light'] { ${decls(s.light as unknown as Record<string, string>)} color-scheme: light; }`
  const extra = s.css.replaceAll('&', scope)
  return `${dark}\n${light}\n${extra}`
}
