import type { ReactNode } from 'react'
import { accessByDistance } from '../model/access.ts'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { defaultParamValues, PARAMS, type ParamKey, SOURCES } from '../model/params.ts'
import { buildTown } from '../model/setting.ts'
import { AssumptionBadge } from './ui.tsx'
import './Explainer.css'

/** Before any plan: delay and stopping early for households near and far from the clinic. */
const ACCESS = accessByDistance(defaultParamValues(), DEFAULT_CONTROLS, buildTown().households)
const pctOne = (v: number) => `${v < 0.1 ? (v * 100).toFixed(1) : Math.round(v * 100)}%`

type SourceKey = Exclude<keyof typeof SOURCES, 'none'>

/** Sources in order of first citation; the number shown is the position here. */
const REF_ORDER: SourceKey[] = [
  'whoFact',
  'behr2018',
  'ragonnetRMI',
  'andrews2012',
  'escombe2008',
  'escombe2007',
  'tiemersma2011',
  'whoGTB2025',
  'menzies2009',
  'vantHoog2022',
  'bello2019',
  'iuat1982',
  'smieja2000',
  'sterling2011',
  'cai2015',
  'watumo2022',
  'wingfield2014',
  'richterman2018',
  'law2020',
]

export function Cite({ id }: { id: SourceKey }) {
  const n = REF_ORDER.indexOf(id) + 1
  return (
    <sup className="cite">
      <a href={`#ref-${id}`} aria-label={`Source ${n}: ${SOURCES[id].source}`}>
        {n}
      </a>
    </sup>
  )
}

function Section({ n, title, children, aside, wide }: { n: number; title: string; children: ReactNode; aside?: ReactNode; wide?: ReactNode }) {
  return (
    <article className="ex-section" aria-labelledby={`ex-${n}`}>
      <p className="ex-num" aria-hidden="true">
        {String(n).padStart(2, '0')}
      </p>
      <div className="ex-body">
        <h3 id={`ex-${n}`}>{title}</h3>
        {children}
      </div>
      {aside && <aside className="ex-aside">{aside}</aside>}
      {wide && <div className="ex-wide">{wide}</div>}
    </article>
  )
}

function Fact({ value, label }: { value: string; label: ReactNode }) {
  return (
    <div className="ex-fact">
      <p className="ex-fact-value">{value}</p>
      <p className="ex-fact-label">{label}</p>
    </div>
  )
}

function fmtValue(v: number): string {
  if (v === 0) return '0'
  if (Math.abs(v) >= 100) return String(Math.round(v))
  if (Math.abs(v) >= 1) return String(+v.toFixed(2))
  if (Math.abs(v) >= 0.01) return String(+v.toFixed(3))
  return v.toExponential(1)
}

export function ParameterTable() {
  const keys = Object.keys(PARAMS) as ParamKey[]
  return (
    <div className="table-scroll">
      <table className="param-table">
        <caption className="visually-hidden">Every model parameter with its value, unit and source</caption>
        <thead>
          <tr>
            <th scope="col">Parameter</th>
            <th scope="col">Value</th>
            <th scope="col">Range</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => {
            const p = PARAMS[k] as (typeof PARAMS)[ParamKey] & { assumption?: boolean }
            return (
              <tr key={k}>
                <th scope="row">{p.label}</th>
                <td className="num">
                  {fmtValue(p.value)} <span className="unit">{p.unit}</span>
                </td>
                <td className="num">
                  {fmtValue(p.range[0])}–{fmtValue(p.range[1])}
                </td>
                <td>
                  {p.assumption ? (
                    <AssumptionBadge title={p.note} />
                  ) : (
                    <a href={p.url} target="_blank" rel="noreferrer" title={p.note}>
                      {p.source.split(' (')[0].split(',').slice(0, 2).join(',')}
                    </a>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function Explainer() {
  return (
    <section className="explainer" aria-labelledby="ex-title" id="learn">
      <header className="section-head">
        <p className="eyebrow">How it works</p>
        <h2 id="ex-title">What the simulation is showing you</h2>
        <p className="section-lede">Seven short notes on tuberculosis and on this model. Small numbers link to the source behind each claim.</p>
      </header>

      <Section
        n={1}
        title="Infection is not the same as illness"
        aside={<Fact value="1 in 4" label={<>people worldwide are estimated to carry TB infection <Cite id="whoFact" /></>} />}
      >
        <p>
          Tuberculosis spreads through the air when someone with TB disease coughs, sneezes or spits <Cite id="whoFact" />. Breathing in the bacteria
          usually leads to <strong>latent infection</strong>: the body walls the bacteria off, the person does not feel sick and cannot pass it on{' '}
          <Cite id="whoFact" />. On the town map these people are amber dots.
        </p>
        <p>
          <strong>Active TB</strong> is the illness: a prolonged cough, fever, night sweats, tiredness and weight loss. Symptoms can be mild for months,
          so people can pass TB on without knowing they have it <Cite id="whoFact" />. In the model only people with active TB are infectious. They are
          the larger pink dots with a dashed halo.
        </p>
      </Section>

      <Section
        n={2}
        title="Why most infected people never get sick"
        aside={<Fact value="5–10%" label={<>of infected people eventually develop TB disease <Cite id="whoFact" /></>} />}
      >
        <p>
          About 5–10% of people infected with TB eventually develop the disease <Cite id="whoFact" />. The risk is front-loaded: most illness after a new
          infection appears within months, and almost always within two years <Cite id="behr2018" />. In the model about 5% of new infections progress in
          that early window; after that the yearly risk falls to about 1 in 800 <Cite id="ragonnetRMI" />.
        </p>
        <p>
          An existing infection also gives partial protection against a new one turning into disease, roughly a 79% reduction <Cite id="andrews2012" />.
          That is why each case in the town usually leads to several latent infections but only a few, if any, new cases.
        </p>
      </Section>

      <Section
        n={3}
        title="Shared air is what matters"
        aside={<Fact value="28 vs 1.6" label={<>air changes an hour with windows open vs shut, in naturally ventilated rooms <Cite id="escombe2007" /></>} />}
      >
        <p>
          In the model, risk depends on how many hours people share a room with someone infectious, how big the room is, and how often its air is
          replaced. Homes at night carry most of the risk: long hours, small rooms, windows often shut. Workplaces and the market add shorter
          exposures to more people. Opening windows replaced the air of hospital
          rooms in Lima about 17 times faster than keeping them shut <Cite id="escombe2007" />.
        </p>
        <p>
          People with TB also differ a lot in how infectious they are. In one study a small minority of patients caused almost all infections in
          animals breathing their ward air <Cite id="escombe2008" />. That variation is why two runs with the same settings can look so different.
        </p>
      </Section>

      <Section
        n={4}
        title="Why finishing treatment matters"
        aside={<Fact value="3.8% vs 16%" label={<>relapse after a full course vs a course of only 1–2 months <Cite id="menzies2009" /></>} />}
      >
        <p>
          Without treatment, active TB lasts about three years on average and is often fatal <Cite id="tiemersma2011" />. With the standard medicines,
          taken daily for 4–6 months, it is curable <Cite id="whoFact" />; worldwide, 88% of people treated have a successful outcome{' '}
          <Cite id="whoGTB2025" />. Like other published models, this one assumes patients stop being infectious about two weeks into treatment <Cite id="ragonnetRMI" />.
        </p>
        <p>
          Stopping early matters twice. Relapse becomes far more likely <Cite id="menzies2009" />, and stopping treatment prematurely is one of the ways TB
          bacteria become resistant to the main drugs <Cite id="whoFact" />. The model includes relapse; it does <em>not</em> model drug resistance, so it
          understates the cost of incomplete treatment.
        </p>
      </Section>

      <Section
        n={5}
        title="What screening can and can't catch"
        aside={<Fact value="7 in 10" label={<>active cases found by asking about symptoms; about 85% by chest X-ray <Cite id="vantHoog2022" /></>} />}
      >
        <p>
          Screening looks for active TB before people seek care on their own. Without it, the time from becoming ill to starting treatment averages
          about three months <Cite id="bello2019" />. Asking about any TB symptom finds about 71% of active cases; a chest X-ray finds about 85% <Cite id="vantHoog2022" />.
          So each round misses some cases, and cases that start between rounds wait for the next one.
        </p>
        <p>
          Neither method finds latent infection, which has no symptoms. Latent infection is handled by <strong>preventive treatment</strong>: offered to
          the household and workmates of a diagnosed case, a full course removes about two-thirds of their risk <Cite id="iuat1982" />{' '}
          <Cite id="smieja2000" />, and in a large trial 82% of people finished a 3-month course <Cite id="sterling2011" />.
        </p>
      </Section>

      <Section
        n={6}
        title="Distance and cost decide who finishes treatment"
        aside={<Fact value="2 in 5 to 1 in 2" label={<>households of people treated for TB face catastrophic costs <Cite id="wingfield2014" /> <Cite id="whoFact" /></>} />}
      >
        <p>
          The town has one clinic. Old Town and Riverside are 1 and 4 km away; the farming hamlets, Hill Farms and Far Valley, are 12 and 19 km away.
          Across studies in Asia, living far from the first health provider raised the odds of a long wait before care by about 1.4 times{' '}
          <Cite id="cai2015" />. In a cohort in southern Ethiopia, patients living 10 km or more from the health facility were lost to follow-up far
          more often: 20.5% against 2.4% <Cite id="watumo2022" />.
        </p>
        <p>
          Cost matters too. When TB costs a household a fifth of its income or more, which happens to about half of the people treated worldwide{' '}
          <Cite id="whoFact" />, the odds of a bad treatment outcome rose by about 1.7 times in a study in Lima <Cite id="wingfield2014" />. Across
          trials, cash support raised the odds of treatment success by about 1.8 times <Cite id="richterman2018" />.
        </p>
        <p>
          In the model, the diagnosis delay and treatment completion you set are town averages. Each household's values are adjusted for its distance
          and costs, so that before any plan someone near the clinic waits about {Math.round(ACCESS.near.delayDays)} days and stops treatment early{' '}
          {pctOne(ACCESS.near.incomplete)} of the time, while someone in the hamlets waits about {Math.round(ACCESS.far.delayDays)} days and stops early{' '}
          {pctOne(ACCESS.far.incomplete)} of the time. The outreach lever has no direct source and is marked as an assumption.
        </p>
      </Section>

      <Section
        n={7}
        title="How to read the model"
        wide={
          <details className="ex-details">
            <summary>All model parameters and their sources</summary>
            <ParameterTable />
          </details>
        }
      >
        <ul className="ex-list">
          <li>
            <strong>Each dot is a person.</strong> Colour and shape show their state: blue-grey never infected, amber latent (with a ring if recently
            infected), pink active TB (larger, with a dashed halo), teal on treatment (a donut), green recovered, or latent infection cleared by preventive treatment (an open ring).
          </li>
          <li>
            <strong>One run is one possible story.</strong> Chance decides who shares a room with whom, who falls ill and when. Use “Try another run” to
            see how different they can be.
          </li>
          <li>
            <strong>TB is already in town.</strong> Each run starts with about 4 in 1,000 adults ill with undiagnosed TB, in the middle of the range
            national surveys found in 12 African countries <Cite id="law2020" />. In 600 adults that is usually 2 or 3 people.
          </li>
          <li>
            <strong>The comparison is the fair test.</strong> It runs the town 100 times with and without your plan, on the same random seeds, and
            reports the average difference with its range.
          </li>
          <li>
            <strong>Two models agree.</strong> The agent-based simulation is checked against a classic compartmental model of the same disease stages.
          </li>
          <li>
            Values marked <AssumptionBadge /> are not from a source: the town's layout, room sizes, how often windows are open, the effect of
            outreach, and a few others. All parameters are listed below.
          </li>
        </ul>
      </Section>

      <div className="limits" role="note" aria-labelledby="limits-title">
        <h3 id="limits-title">Limitations</h3>
        <ul>
          <li>
            <strong>Illustrative setting.</strong> The town, its households, workplaces, market, clinic and timetables are invented to show how TB
            behaves in a community with one clinic.
          </li>
          <li>
            <strong>Not calibrated to any real town.</strong> No data from a real town were used. The distance and cost effects come from studies in
            different countries and are combined here as if they applied together.
          </li>
          <li>
            <strong>Not a forecast.</strong> Results show how the levers compare under these assumptions, not what will happen anywhere.
          </li>
          <li>
            <strong>Not medical advice.</strong> If you are worried about TB, talk to a health worker or your local TB programme.
          </li>
          <li>Not modelled: drug resistance, HIV, children under 15, private or traditional healers, people moving in or out during the five years, and seasons.</li>
        </ul>
      </div>

      <footer className="refs">
        <h3>Sources</h3>
        <ol>
          {REF_ORDER.map((k) => (
            <li key={k} id={`ref-${k}`}>
              <a href={SOURCES[k].url} target="_blank" rel="noreferrer">
                {SOURCES[k].source}
              </a>
            </li>
          ))}
        </ol>
      </footer>
    </section>
  )
}
