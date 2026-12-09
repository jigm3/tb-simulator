import { useEffect, useState } from 'react'
import { type BoroughFit, fitAllBoroughs } from '../model/city.ts'
import { BOROUGH_ROWS, CITYWIDE, FIT_YEARS, NEIGHBORHOOD_RANGE, REPORT_URLS } from '../model/nycData.ts'
import { SOURCES } from '../model/params.ts'
import './CityModel.css'

const VW = 260
const VH = 150
const M = { l: 32, r: 8, t: 10, b: 22 }

function niceMax(v: number): number {
  const steps = [20, 40, 60, 80, 100, 150, 200, 250, 300, 400]
  return steps.find((s) => s >= v) ?? Math.ceil(v / 100) * 100
}

interface Hover {
  borough: string
  year: number
  reported: number | null
  modeled: number
}

/** One borough: reported cases as dots, the fitted model as a line, unfitted years shaded. */
function BoroughPanel({ fit, onHover }: { fit: BoroughFit; onHover: (h: Hover | null) => void }) {
  const y0 = fit.years[0]
  const y1 = fit.years[fit.years.length - 1]
  const max = niceMax(Math.max(...fit.modeled, ...fit.reported.map((v) => v ?? 0)))
  const x = (yr: number) => M.l + ((yr - y0) / (y1 - y0)) * (VW - M.l - M.r)
  const y = (v: number) => VH - M.b - (v / max) * (VH - M.t - M.b)
  const lastFit = FIT_YEARS[FIT_YEARS.length - 1]
  const line = fit.modeled.map((v, i) => `${i ? 'L' : 'M'}${x(fit.years[i]).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const ticks = [0, max / 2, max]
  return (
    <figure className="city-panel">
      <figcaption>
        <span className="city-name">{fit.name}</span>
        <span className="city-fit">mean error {Math.round(fit.mape * 100)}% (2011–19)</span>
      </figcaption>
      <svg viewBox={`0 0 ${VW} ${VH}`} role="img" aria-label={`${fit.name}: reported and modeled TB cases per year, 2011 to 2025`}>
        <rect className="city-unfit" x={x(lastFit + 0.5)} y={M.t} width={x(y1) - x(lastFit + 0.5) + 4} height={VH - M.t - M.b} />
        <text className="city-unfit-label" x={x(lastFit + 0.5) + 4} y={M.t + 10}>
          not fitted
        </text>
        {ticks.map((t) => (
          <g key={t}>
            <line className="city-grid" x1={M.l} x2={VW - M.r} y1={y(t)} y2={y(t)} />
            <text className="city-tick" x={M.l - 5} y={y(t) + 3.5} textAnchor="end">
              {t}
            </text>
          </g>
        ))}
        {[2011, 2015, 2020, 2025].map((yr) => (
          <text key={yr} className="city-tick" x={x(yr)} y={VH - 6} textAnchor={yr === y1 ? 'end' : 'middle'}>
            {yr}
          </text>
        ))}
        <path className="city-model" d={line} />
        {fit.years.map((yr, i) => {
          const v = fit.reported[i]
          return (
            <g key={yr}>
              {v !== null && <circle className="city-reported" cx={x(yr)} cy={y(v)} r={3.4} />}
              <rect
                className="city-hit"
                x={x(yr) - 8}
                y={M.t}
                width={16}
                height={VH - M.t - M.b}
                onMouseEnter={() => onHover({ borough: fit.name, year: yr, reported: v, modeled: fit.modeled[i] })}
                onMouseLeave={() => onHover(null)}
              />
            </g>
          )
        })}
      </svg>
    </figure>
  )
}

/** Citywide layer: a borough model fitted to NYC Health's reported cases, with its calibration chart. */
export function CityModel() {
  const [fits, setFits] = useState<BoroughFit[] | null>(null)
  const [hover, setHover] = useState<Hover | null>(null)
  useEffect(() => {
    // The fit takes a moment; let the page paint first
    const t = window.setTimeout(() => setFits(fitAllBoroughs()), 50)
    return () => window.clearTimeout(t)
  }, [])
  const queens = fits?.find((f) => f.name === 'Queens')
  return (
    <section className="city" aria-labelledby="city-title" id="city">
      <header className="section-head">
        <p className="eyebrow">Citywide model</p>
        <h2 id="city-title">Does the disease model match New York's reported cases?</h2>
        <p className="section-lede">
          The same natural history as the neighborhood, run as a compartmental model for each borough and fitted to the TB cases NYC Health
          reported each year from 2011 to 2019. Two numbers are fitted per borough: the share of residents carrying an old, dormant infection, and how
          much new spread there is. Everything else uses the sourced values.
        </p>
      </header>
      <div className="city-legend" aria-hidden="true">
        <span>
          <svg width="12" height="12">
            <circle className="city-reported" cx="6" cy="6" r="3.4" />
          </svg>{' '}
          Reported cases
        </span>
        <span>
          <svg width="22" height="12">
            <line className="city-model" x1="1" x2="21" y1="6" y2="6" />
          </svg>{' '}
          Model
        </span>
        <span>
          <svg width="12" height="12">
            <rect className="city-unfit" x="0" y="0" width="12" height="12" />
          </svg>{' '}
          Years not used in the fit
        </span>
      </div>
      <p className="city-hover" aria-live="polite">
        {hover
          ? `${hover.borough}, ${hover.year}: ${hover.reported === null ? 'no borough figure published' : `${hover.reported} reported`}, ${Math.round(hover.modeled)} modeled`
          : 'Point at a year to read the numbers.'}
      </p>
      {fits ? (
        <div className="city-grid-panels">
          {fits.map((f) => (
            <BoroughPanel key={f.name} fit={f} onHover={setHover} />
          ))}
        </div>
      ) : (
        <p className="city-loading">Fitting the borough models…</p>
      )}
      <div className="city-notes">
        <p>
          Before 2020 the model tracks a slow decline, and the fit puts almost all of it down to old infections waking up rather than recent
          spread. It does not explain the rise after 2022: the model has no one moving into or out of the city. The chart has no 2020 point, because
          the 2020 report has no borough table like the others; 2021 and 2024 come from appendix totals. Staten Island reports so few cases (10 to 28 a year) that its year-to-year swings are mostly
          chance.
        </p>
        {queens && (
          <p>
            The neighborhood starts with the latent share fitted for Queens, {(queens.latentShare * 100).toFixed(1)}%, the borough with the highest
            reported rate. Published rates for the city's 42 neighborhoods ranged from {NEIGHBORHOOD_RANGE.lowestRate} to{' '}
            {NEIGHBORHOOD_RANGE.highestRate} per 100,000 in {NEIGHBORHOOD_RANGE.year}, against {NEIGHBORHOOD_RANGE.citywideRate} citywide{' '}
            <a href={SOURCES.nycTB2025.url} target="_blank" rel="noreferrer">
              (NYC Health 2025)
            </a>
            .
          </p>
        )}
      </div>
      <details className="city-table">
        <summary>Show the reported numbers</summary>
        <div className="table-scroll">
          <table>
            <caption>
              Reported TB cases (modeled cases in brackets) and the reported rate per 100,000 residents, by borough and year. Sources: NYC Health annual TB summaries, 2011–2025.
            </caption>
            <thead>
              <tr>
                <th scope="col">Year</th>
                {fits?.map((f) => (
                  <th scope="col" key={f.name}>
                    {f.name}
                  </th>
                ))}
                <th scope="col">Citywide</th>
              </tr>
            </thead>
            <tbody>
              {fits &&
                fits[0].years.map((yr, i) => (
                  <tr key={yr}>
                    <th scope="row">{yr}</th>
                    {fits.map((f, b) => {
                      const rate = BOROUGH_ROWS.find((r) => r.year === yr)?.rates?.[b]
                      return (
                        <td key={f.name} className="num">
                          {f.reported[i] ?? '–'} <span className="unit">({Math.round(f.modeled[i])})</span>
                          {rate !== undefined && <span className="rate">{rate.toFixed(1)} per 100k</span>}
                        </td>
                      )
                    })}
                    <CitywideCell year={yr} />
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
        <p className="city-sources">
          Modeled values in brackets; rates are per 100,000 residents as reported (2021 and 2024 come from appendix tables without borough rates). Reports:{' '}
          {Object.entries(REPORT_URLS).map(([k, url], i) => (
            <span key={k}>
              {i > 0 && ', '}
              <a href={url} target="_blank" rel="noreferrer">
                {k.replace(/^R/, '').replace(/^I/, '').replace('0911', '2009–11')}
              </a>
            </span>
          ))}
          . Full citations in docs/SOURCES.md.
        </p>
      </details>
    </section>
  )
}

function CitywideCell({ year }: { year: number }) {
  const c = CITYWIDE.find((r) => r.year === year)
  return (
    <td className="num">
      {c?.cases ?? '–'}
      {c && <span className="rate">{c.rate.toFixed(1)} per 100k</span>}
    </td>
  )
}
