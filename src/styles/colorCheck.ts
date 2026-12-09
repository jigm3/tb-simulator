/**
 * Colour checks for the style pitches: WCAG contrast, and the dataviz palette checks
 * (OKLCH lightness band and chroma floor; OKLab ΔE×100 between colours under normal vision and
 * under protan and deutan simulation, Machado, Oliveira & Fernandes 2009, severity 1.0).
 * The maths and thresholds follow the dataviz skill's validate_palette.js.
 */

const MACHADO = {
  protan: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deutan: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
} as const

export type Cvd = keyof typeof MACHADO

export const THRESHOLDS = {
  band: { light: [0.43, 0.78], dark: [0.48, 0.7] } as Record<'light' | 'dark', [number, number]>,
  chromaFloor: 0.1,
  cvdTarget: 8,
  normalFloor: 15,
  markContrast: 3,
  textContrast: 4.5,
}

const s2lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.trim().replace(/^#/, '')
  if (!/^[0-9a-fA-F]{6}$/.test(h)) throw new Error(`not a #rrggbb colour: ${hex}`)
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number]
}

const lin = (hex: string) => hexToRgb(hex).map(s2lin) as [number, number, number]

function relLum(hex: string): number {
  const [r, g, b] = lin(hex)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** WCAG 2 contrast ratio between two colours. */
export function contrast(a: string, b: string): number {
  const [hi, lo] = [relLum(a), relLum(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

function oklabFromLin([r, g, b]: [number, number, number]): [number, number, number] {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ]
}

/** OKLCH lightness and chroma. */
export function oklch(hex: string): { L: number; C: number } {
  const [L, a, b] = oklabFromLin(lin(hex))
  return { L, C: Math.hypot(a, b) }
}

function simulate(hex: string, kind: Cvd): [number, number, number] {
  const [r, g, b] = lin(hex)
  const M = MACHADO[kind]
  const c = (v: number) => Math.max(0, Math.min(1, v))
  return [c(M[0][0] * r + M[0][1] * g + M[0][2] * b), c(M[1][0] * r + M[1][1] * g + M[1][2] * b), c(M[2][0] * r + M[2][1] * g + M[2][2] * b)]
}

/** OKLab distance ×100 between two colours, under normal vision or a simulated deficiency. */
export function deltaE(a: string, b: string, kind?: Cvd): number {
  const x = oklabFromLin(kind ? simulate(a, kind) : lin(a))
  const y = oklabFromLin(kind ? simulate(b, kind) : lin(b))
  return 100 * Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}

export interface PaletteReport {
  /** Worst all-pairs ΔE under protan or deutan simulation */
  worstCvd: number
  /** Worst all-pairs ΔE under normal vision */
  worstNormal: number
  /** Lowest contrast of a mark against the surface */
  minContrast: number
  /** Colours outside the lightness band or below the chroma floor */
  outOfBand: string[]
  lowChroma: string[]
}

/** The dataviz checks for a categorical palette whose colours can all sit next to each other (a map). */
export function checkPalette(palette: string[], mode: 'light' | 'dark', surface: string): PaletteReport {
  let worstCvd = Infinity
  let worstNormal = Infinity
  for (let i = 0; i < palette.length; i++)
    for (let j = i + 1; j < palette.length; j++) {
      worstNormal = Math.min(worstNormal, deltaE(palette[i], palette[j]))
      for (const k of ['protan', 'deutan'] as const) worstCvd = Math.min(worstCvd, deltaE(palette[i], palette[j], k))
    }
  const [lo, hi] = THRESHOLDS.band[mode]
  return {
    worstCvd,
    worstNormal,
    minContrast: Math.min(...palette.map((c) => contrast(c, surface))),
    outOfBand: palette.filter((c) => oklch(c).L < lo || oklch(c).L > hi),
    lowChroma: palette.filter((c) => oklch(c).C < THRESHOLDS.chromaFloor),
  }
}
