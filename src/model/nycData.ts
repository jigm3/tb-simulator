/**
 * Reported TB cases and rates by New York City borough, copied from the NYC Health
 * Department's annual TB summaries (Bureau of Tuberculosis Control). Every number was
 * read from the opened PDF; the report, figure or table and page are recorded per year
 * in REPORT_SOURCES and in docs/SOURCES.md.
 *
 * Where a year's borough counts come from an appendix table, only the table's Total
 * column was used. No other column of those tables is used anywhere in this app.
 * Each report may revise earlier years slightly; each year uses the report for that
 * year (the "as first published" value), except where noted.
 */

export type Borough = 'Bronx' | 'Brooklyn' | 'Manhattan' | 'Queens' | 'Staten Island'
export const BOROUGHS: Borough[] = ['Bronx', 'Brooklyn', 'Manhattan', 'Queens', 'Staten Island']

export interface YearRow {
  year: number
  /** Reported cases per borough, in BOROUGHS order */
  cases: [number, number, number, number, number]
  /** Reported rate per 100,000 per borough, or null where the source gives none */
  rates: [number, number, number, number, number] | null
  /** Citywide cases as printed in the same source, where given */
  citywide?: number
  source: string
}

const R = (n: number) => `https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb${n}.pdf`
export const REPORT_URLS: Record<string, string> = {
  R0911: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tb-annualsummary09-11.pdf',
  R2012: R(2012),
  R2013: R(2013),
  R2014: R(2014),
  R2015: R(2015),
  R2016: R(2016),
  R2017: R(2017),
  R2018: R(2018),
  R2019: R(2019),
  I2020: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2020.pdf',
  I2021: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2021.pdf',
  R2022: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2022-annual-report.pdf',
  R2023: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2023-annual-report.pdf',
  I2024: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2024-annual-report.pdf',
  R2025: 'https://www.nyc.gov/assets/doh/downloads/pdf/tb/tuberculosis-in-new-york-city-2025-annual-report.pdf',
}

/** Rows in calendar order. 2020 has no borough figures in any opened report. */
export const BOROUGH_ROWS: YearRow[] = [
  { year: 2011, cases: [101, 218, 107, 249, 14], rates: [7.3, 8.8, 6.7, 11.2, 3.0], source: 'R0911 Figure 7, p.17' },
  { year: 2012, cases: [101, 189, 93, 243, 24], rates: [7.3, 7.5, 5.9, 10.9, 5.1], source: 'R2012 Figure 10, p.19' },
  { year: 2013, cases: [91, 198, 95, 243, 25], rates: [6.5, 7.7, 5.9, 10.7, 5.3], source: 'R2013 Figure 9, p.19' },
  {
    year: 2014,
    cases: [99, 192, 72, 212, 10],
    rates: [7.0, 7.4, 4.4, 9.2, 2.1],
    source: 'R2014 Figure 9, p.21 (rates); R2014 Table 5, p.27, Total column (counts)',
  },
  { year: 2015, cases: [87, 172, 85, 219, 14], rates: [6.0, 6.6, 5.2, 9.4, 3.0], source: 'R2015 Figure 11, p.19' },
  { year: 2016, cases: [80, 166, 68, 241, 10], rates: [5.5, 6.3, 4.1, 10.3, 2.1], source: 'R2016 Figure 14, p.20' },
  { year: 2017, cases: [106, 184, 64, 247, 12], rates: [7.3, 7.0, 3.9, 10.6, 2.5], source: 'R2017 Figure 14, p.21' },
  { year: 2018, cases: [81, 174, 79, 206, 19], rates: [5.5, 6.6, 4.7, 8.7, 4.0], source: 'R2018 Figure 13, p.23' },
  { year: 2019, cases: [89, 153, 74, 227, 22], rates: [6.2, 5.9, 4.5, 10.0, 4.6], source: 'R2019 Figure 13, p.23' },
  { year: 2021, cases: [64, 142, 77, 227, 19], rates: null, source: 'R2022 Table 7, p.30, Total column' },
  { year: 2022, cases: [87, 138, 55, 243, 13], rates: [6.1, 5.2, 3.5, 10.4, 2.6], source: 'R2022 Figure 12, p.24' },
  { year: 2023, cases: [103, 187, 101, 279, 13], rates: [7.5, 7.2, 6.3, 12.2, 2.6], source: 'R2023 Figure 12, p.26' },
  { year: 2024, cases: [155, 215, 145, 289, 28], rates: null, source: 'R2025 Table 9, p.36, Total column' },
  { year: 2025, cases: [132, 219, 80, 290, 22], rates: [9.5, 8.4, 4.8, 12.5, 4.4], source: 'R2025 Figure 14, p.28' },
]

/** Citywide cases and rate per 100,000, latest revision (R2025 Table 10, p.38). */
export const CITYWIDE: { year: number; cases: number; rate: number }[] = [
  { year: 2011, cases: 684, rate: 8.4 },
  { year: 2012, cases: 652, rate: 8.0 },
  { year: 2013, cases: 650, rate: 8.0 },
  { year: 2014, cases: 582, rate: 7.1 },
  { year: 2015, cases: 575, rate: 7.0 },
  { year: 2016, cases: 556, rate: 6.8 },
  { year: 2017, cases: 608, rate: 7.4 },
  { year: 2018, cases: 553, rate: 6.8 },
  { year: 2019, cases: 559, rate: 6.8 },
  { year: 2020, cases: 444, rate: 5.0 },
  { year: 2021, cases: 529, rate: 6.0 },
  { year: 2022, cases: 535, rate: 6.1 },
  { year: 2023, cases: 679, rate: 7.7 },
  { year: 2024, cases: 832, rate: 9.5 },
  { year: 2025, cases: 743, rate: 8.4 },
]

/** The model is fitted to these years; later years are shown but not fitted. */
export const FIT_YEARS = [2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019]
export const ALL_YEARS = Array.from({ length: 2025 - 2011 + 1 }, (_, i) => 2011 + i)

/**
 * Borough population implied by the reports themselves: cases ÷ rate × 100,000,
 * averaged over the fitted years (the reports print rates but not their denominators).
 */
export function impliedPopulation(b: number): number {
  const rows = BOROUGH_ROWS.filter((r) => r.rates && FIT_YEARS.includes(r.year))
  const vals = rows.map((r) => (r.cases[b] / r.rates![b]) * 1e5)
  return Math.round(vals.reduce((a, v) => a + v, 0) / vals.length / 1000) * 1000
}

/** Reported cases for one borough by year (missing years absent). */
export function boroughCases(b: number): Record<number, number> {
  const out: Record<number, number> = {}
  for (const r of BOROUGH_ROWS) out[r.year] = r.cases[b]
  return out
}

/** The published neighborhood (United Hospital Fund area) rate range used to frame the illustrative neighborhood. */
export const NEIGHBORHOOD_RANGE = {
  year: 2025,
  citywideRate: 8.4,
  highestRate: 32.5,
  lowestRate: 1.2,
  neighborhoodsAboveCitywide: 15,
  source: 'R2025 Figure 13, p.27 (neighborhoods, citywide rate, count above it); Figure 14, p.28; summary, p.5',
}
