import type { ReactNode } from 'react'
import { accessByArea } from '../model/access.ts'
import { DEFAULT_CONTROLS } from '../model/controls.ts'
import { defaultParamValues, PARAMS, type ParamKey, SOURCES } from '../model/params.ts'
import { CLOSURE_EXTRA_MINUTES } from '../model/setting.ts'
import { AssumptionBadge } from './ui.tsx'
import './Explainer.css'

/** Before any plan: delay and stopping early for residents near and far from the chest center. */
const ACCESS = accessByArea(defaultParamValues(), DEFAULT_CONTROLS)
const CLOSED = accessByArea(defaultParamValues(), { ...DEFAULT_CONTROLS, chestCenterOpen: false })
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
  'nycTB2025',
  'nycTB0911',
  'liu2026',
  'mcnabb2024',
  'campbell2025',
  'chuck2016',
  'gao2025',
  'pai2008',
  'stennis2016',
  'lam2018',
  'sterling2011',
  'menzies2018',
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
        <p className="section-lede">Seven short notes on tuberculosis, on New York City's TB programs and on this model. Small numbers link to the source behind each claim.</p>
      </header>

      <Section
        n={1}
        title="Infection is not the same as illness"
        aside={<Fact value="1 in 4" label={<>people worldwide are estimated to have been infected with TB <Cite id="whoFact" /></>} />}
      >
        <p>
          Tuberculosis spreads through the air when someone with TB disease coughs, sneezes or spits <Cite id="whoFact" />. Breathing in the bacteria
          usually leads to <strong>latent infection</strong>: the body walls the bacteria off, the person does not feel sick and cannot pass it on{' '}
          <Cite id="whoFact" />. On the map these people are amber dots.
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
          That is why each case in the neighborhood usually leads to several latent infections but only a few, if any, new cases. In New York City
          most TB comes from infections picked up long ago that wake up years later; the citywide model below needs no recent spread to match the
          reported cases before 2020.
        </p>
      </Section>

      <Section
        n={3}
        title="Shared air is what matters"
        aside={<Fact value="28 vs 1.5" label={<>air changes an hour with windows open vs shut, in naturally ventilated rooms <Cite id="escombe2007" /></>} />}
      >
        <p>
          In the model, risk depends on how many hours people share a room with someone infectious, how big the room is, and how often its air is
          replaced. Apartments at night carry most of the risk: long hours, small rooms, windows often shut. Workplaces, subway cars at rush hour
          and the shelter's dormitories and day room add exposures to more people. Opening windows replaced the air of hospital rooms in Lima about
          18 times faster than keeping them shut <Cite id="escombe2007" />. Room sizes and ventilation on the map are assumptions.
        </p>
        <p>
          People with TB also differ a lot in how infectious they are. In one study a small minority of patients caused almost all infections in
          animals breathing their ward air <Cite id="escombe2008" />. That variation is why two runs with the same settings can look so different.
        </p>
      </Section>

      <Section
        n={4}
        title="Why finishing treatment matters"
        aside={<Fact value="3.8% vs 16%" label={<>relapse with 6–7 months of rifampin vs rifampin for only the first 1–2 months <Cite id="menzies2009" /></>} />}
      >
        <p>
          Without treatment, active TB lasts about three years on average and is often fatal <Cite id="tiemersma2011" />. With the standard medicines,
          taken daily for 4–6 months, it is curable <Cite id="whoFact" />; worldwide, 88% of people treated for drug-susceptible TB in 2023 had a successful outcome{' '}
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
        title="Finding TB, and treating TB infection"
        aside={<Fact value={`${Math.round(PARAMS.contactEvaluatedShare.value * 100)}%`} label={<>of eligible contacts of infectious TB patients were evaluated in NYC in 2024 <Cite id="nycTB2025" /></>} />}
      >
        <p>
          Without extra case finding, the time from becoming ill to starting treatment averages about three months in a global review{' '}
          <Cite id="bello2019" />; no New York figure was found. NYC Health shortens it in two ways the plan lets you switch on. <strong>Contact
          investigation</strong> evaluates the people a patient lives, sleeps and works with: in 2024 the city evaluated {Math.round(PARAMS.contactEvaluatedShare.value * 100)}% of
          eligible contacts of infectious patients, and {Math.round(PARAMS.contactTreatmentStart.value * 100)}% of infected contacts started preventive treatment{' '}
          <Cite id="nycTB2025" />. <strong>Shelter screening</strong> by chest X-ray finds about 85% of active cases at each round{' '}
          <Cite id="vantHoog2022" />.
        </p>
        <p>
          Latent infection has no symptoms, so it is found with a blood test. The test modeled here detected about 70% of people with confirmed TB in studies, the usual stand-in for
          latent infection <Cite id="pai2008" />. Six months of isoniazid removed about two-thirds of the risk of TB in a large trial <Cite id="iuat1982" />, and
          60% across a review of trials <Cite id="smieja2000" />. Shorter courses are finished more
          often: at NYC chest centers 34% finished 9 months of isoniazid and 65% finished the 3-month weekly regimen (3HP) <Cite id="stennis2016" />, and
          88% finished 3HP observed by video <Cite id="lam2018" />. Four months of rifampin was finished about 15 points more often than isoniazid in a
          trial <Cite id="menzies2018" />.
        </p>
      </Section>

      <Section
        n={6}
        title="Travel time decides who gets care"
        aside={<Fact value="9 → 3" label={<>NYC Health chest centers in 2009 and in 2025 <Cite id="nycTB0911" /> <Cite id="nycTB2025" /></>} />}
      >
        <p>
          NYC Health's chest centers test and treat TB at no cost to the patient, regardless of immigration or insurance status{' '}
          <Cite id="nycTB2025" />. In 2009–2011, 40–49% of the city's TB patients were last seen at one <Cite id="nycTB0911" />. The city ran nine
          at the start of 2009 and five by 2011 <Cite id="nycTB0911" />, and three in 2025, in the Bronx, Brooklyn and Queens <Cite id="nycTB2025" />. On the map, the neighborhood has its own chest
          center, but three buildings sit across an expressway, about an hour away by bus.
        </p>
        <p>
          A review of studies found that travel of more than 30 minutes raised the odds of a long wait before care by about 1.3 times{' '}
          <Cite id="liu2026" />. In South Africa, among people treated for drug-resistant TB, living far from the clinic raised the odds of dropping out of treatment by about 1.9 times{' '}
          <Cite id="mcnabb2024" />, and in Boston, people with the longest travel times completed a referral for TB infection less often{' '}
          <Cite id="campbell2025" />. No study measured these effects in New York, so the model borrows them.
        </p>
        <p>
          Before any plan, someone near the chest center waits about {Math.round(ACCESS.near.delayDays)} days and stops treatment early{' '}
          {pctOne(ACCESS.near.incomplete)} of the time; across the expressway, about {Math.round(ACCESS.far.delayDays)} days and{' '}
          {pctOne(ACCESS.far.incomplete)}. If the chest center closes, everyone travels about {CLOSURE_EXTRA_MINUTES} minutes further and waits about{' '}
          {Math.round(CLOSED.near.delayDays)} days. <strong>Video directly observed therapy</strong> removes the trip: in New York, completion with VDOT
          was about the same as with in-person observation <Cite id="chuck2016" />, and NYC patients treated by telehealth during the 2020 clinic
          closures completed treatment more often than those seen in clinic <Cite id="gao2025" />.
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
            <strong>One case starts each run.</strong> One resident has infectious TB that has not been diagnosed. About 1 in 12 residents already
            carries a dormant infection, the share the citywide model needs for Queens, the borough with the highest reported rate{' '}
            <Cite id="nycTB2025" />. These old infections occasionally wake up, so some runs see cases that did not come from the first one.
          </li>
          <li>
            <strong>People infected are counted once.</strong> The headline counts each person infected at least once. Someone infected again is a
            reinfection event, reported separately.
          </li>
          <li>
            <strong>The comparison is the fair test.</strong> It runs the neighborhood 100 times with and without your plan, on the same random seeds, and
            reports the average difference with its range.
          </li>
          <li>
            <strong>Two models agree.</strong> The agent-based simulation is checked against a classic compartmental model of the same disease stages.
          </li>
          <li>
            Values marked <AssumptionBadge /> are not from a source: the neighborhood's layout and travel times, room sizes and ventilation, how
            many residents get tested for TB infection, and a few others. All parameters are listed below.
          </li>
        </ul>
      </Section>

      <div className="limits" role="note" aria-labelledby="limits-title">
        <h3 id="limits-title">Limitations</h3>
        <ul>
          <li>
            <strong>Illustrative setting.</strong> The neighborhood, its buildings, shelter, workplaces, subway line, chest center and timetables are
            invented. It is not a real New York neighborhood and is not calibrated to any real community.
          </li>
          <li>
            <strong>Borrowed effects.</strong> The travel-time effects come from studies outside New York and are combined here as if they applied
            together. The citywide model is fitted to borough totals only.
          </li>
          <li>
            <strong>Not a forecast.</strong> Results show how the levers compare under these assumptions, not what will happen anywhere.
          </li>
          <li>
            <strong>Not medical advice.</strong> If you are worried about TB, talk to a health worker; in New York City, NYC Health's chest centers offer TB testing and care at no cost; call 311 for an appointment.
          </li>
          <li>Not modelled: drug resistance, HIV, children under 15, care outside the chest center apart from ordinary diagnosis, people moving in or out during the five years, and seasons.</li>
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
