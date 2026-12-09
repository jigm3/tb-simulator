import { describe, expect, it } from 'vitest'
import { cityRates, fitAllBoroughs, fitBorough, simulateBorough } from './city.ts'
import { ALL_YEARS, BOROUGH_ROWS, BOROUGHS, boroughCases, CITYWIDE, FIT_YEARS, impliedPopulation } from './nycData.ts'
import { defaultParamValues, PARAMS } from './params.ts'

const p = defaultParamValues()

describe('NYC borough data', () => {
  it('borough counts add up to about the citywide count each year', () => {
    for (const row of BOROUGH_ROWS) {
      const sum = row.cases.reduce((a, b) => a + b, 0)
      const city = CITYWIDE.find((c) => c.year === row.year)!
      // Reports revise totals slightly between editions
      expect(Math.abs(sum - city.cases) / city.cases, `${row.year}`).toBeLessThan(0.03)
    }
  })

  it('reported rates agree with counts and the implied population', () => {
    BOROUGHS.forEach((_, b) => {
      const pop = impliedPopulation(b)
      for (const row of BOROUGH_ROWS) {
        if (!row.rates) continue
        const rate = (row.cases[b] / pop) * 1e5
        // Rates are printed to one decimal and populations change slowly
        expect(Math.abs(rate - row.rates[b]), `${BOROUGHS[b]} ${row.year}`).toBeLessThan(0.8)
      }
    })
    const total = BOROUGHS.reduce((a, _, b) => a + impliedPopulation(b), 0)
    expect(total).toBeGreaterThan(8.0e6)
    expect(total).toBeLessThan(8.8e6)
  })

  it('has no 2020 borough row and covers 2011–2025 otherwise', () => {
    expect(BOROUGH_ROWS.find((r) => r.year === 2020)).toBeUndefined()
    expect(BOROUGH_ROWS).toHaveLength(14)
    expect(FIT_YEARS.every((y) => boroughCases(0)[y] !== undefined)).toBe(true)
  })
})

describe('citywide borough model', () => {
  it('with no transmission and no latent infection, cases fall away from the starting level', () => {
    const r = cityRates(p)
    const out = simulateBorough(r, 1e6, 0, 0, 5, 100)
    expect(out[0]).toBeLessThan(100)
    expect(out[4]).toBeLessThan(out[0])
  })

  it('a larger latent pool gives proportionally more reactivation cases', () => {
    const r = cityRates(p)
    const a = simulateBorough(r, 1e6, 0.05, 0, 3, 50)
    const b = simulateBorough(r, 1e6, 0.1, 0, 3, 50)
    expect(b[2] / a[2]).toBeGreaterThan(1.7)
    expect(b[2] / a[2]).toBeLessThan(2.1)
  })

  it('more transmission means more cases', () => {
    const r = cityRates(p)
    const lo = simulateBorough(r, 1e6, 0.05, 0, 10, 60)
    const hi = simulateBorough(r, 1e6, 0.05, 20, 10, 60)
    expect(hi[9]).toBeGreaterThan(lo[9])
  })

  it('recovers known parameters from synthetic data', () => {
    const r = cityRates(p)
    const cases: Record<number, number> = {}
    const truth = simulateBorough(r, 2e6, 0.07, 0, ALL_YEARS.length, 180)
    // seed the first year with the value the simulation starts from
    ALL_YEARS.forEach((y, i) => (cases[y] = i === 0 ? 180 : truth[i]))
    const fit = fitBorough({ name: 'Test', population: 2e6, cases }, ALL_YEARS.slice(1), ALL_YEARS, p)
    expect(fit.mape).toBeLessThan(0.03)
    expect(Math.abs(fit.latentShare - 0.07) / 0.07).toBeLessThan(0.1)
  })

  it('fits every borough to the 2011–2019 reports', { timeout: 30_000 }, () => {
    const fits = fitAllBoroughs()
    expect(fits.map((f) => f.name)).toEqual(BOROUGHS)
    for (const f of fits) {
      expect(f.modeled).toHaveLength(ALL_YEARS.length)
      expect(f.latentShare).toBeGreaterThan(0.01)
      expect(f.latentShare).toBeLessThan(0.15)
      // Staten Island reports 10–28 cases a year, so its relative error is large
      expect(f.mape, f.name).toBeLessThan(f.name === 'Staten Island' ? 0.45 : 0.15)
      expect(f.reported[ALL_YEARS.indexOf(2020)]).toBeNull()
    }
    // The neighborhood's starting latent share is the Queens fit
    const queens = fits.find((f) => f.name === 'Queens')!
    expect(Math.abs(queens.latentShare - PARAMS.initialLatentPrevalence.value)).toBeLessThan(0.005)
    // Queens, the borough with the highest reported rate, needs the largest latent share
    expect(Math.max(...fits.map((f) => f.latentShare))).toBe(queens.latentShare)
  })
})
