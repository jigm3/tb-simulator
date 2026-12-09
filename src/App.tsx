import { useEffect, useMemo, useRef, useState } from 'react'
import { TownView } from './components/TownView.tsx'
import { Comparison } from './components/Comparison.tsx'
import { ControlsPanel } from './components/ControlsPanel.tsx'
import { InfectiousnessPicker } from './components/InfectiousnessPicker.tsx'
import type { InfectiousnessKey } from './model/scenario.ts'
import { Explainer } from './components/Explainer.tsx'
import { Sensitivity } from './components/Sensitivity.tsx'
import { EpiCurve } from './components/EpiCurve.tsx'
import { Counters, PopulationBar, casesSoFar } from './components/LiveStats.tsx'
import { Tour } from './components/Tour.tsx'
import { TOUR } from './lib/tour.ts'
import { PlaybackBar } from './components/PlaybackBar.tsx'
import { ThemeToggle } from './components/ThemeToggle.tsx'
import { usePlayback, usePrefersReducedMotion } from './lib/playback.ts'
import type { AbmResult } from './model/abm.ts'
import { type Controls, DEFAULT_CONTROLS } from './model/controls.ts'
import { DEFAULT_SEED } from './sim/simCore.ts'
import { decodeScenario, encodeScenario } from './lib/urlState.ts'
import { simClient } from './sim/simClient.ts'
import './App.css'

const DAYS = 5 * 365

function App() {
  // A shared link (?screen=cxr&every=90…) opens with that plan and run
  const [fromUrl] = useState(() => decodeScenario(typeof window === 'undefined' ? '' : window.location.search))
  const [plan, setPlan] = useState<Controls>(fromUrl.controls)
  const [seed, setSeed] = useState(fromUrl.seed ?? DEFAULT_SEED)
  const [inf, setInf] = useState<InfectiousnessKey>(fromUrl.infectiousness)

  // Keep the address bar in step with the plan, so copying the URL shares the scenario
  useEffect(() => {
    const url = `${window.location.pathname}${encodeScenario(plan, seed, DEFAULT_SEED, inf)}${window.location.hash}`
    window.history.replaceState(null, '', url)
  }, [plan, seed, inf])
  const [runs, setRuns] = useState<{ plan: AbmResult; baseline: AbmResult; controls: Controls; inf: InfectiousnessKey } | null>(null)
  const [busy, setBusy] = useState(true)
  const reducedMotion = usePrefersReducedMotion()
  const pb = usePlayback(DAYS, reducedMotion)
  const latest = useRef(0)

  // Re-run the live simulation when the plan or seed changes (debounced, off the main thread)
  useEffect(() => {
    const ticket = ++latest.current
    setBusy(true)
    const t = setTimeout(() => {
      simClient.pair(seed, plan, inf).then((r) => {
        if (ticket !== latest.current) return
        setRuns({ ...r, controls: plan, inf })
        setBusy(false)
      })
    }, 140)
    return () => clearTimeout(t)
  }, [plan, seed, inf])

  const isBaseline = runs ? JSON.stringify(runs.controls) === JSON.stringify(DEFAULT_CONTROLS) : true
  const day = Math.min(pb.day, DAYS)
  const [tourStep, setTourStep] = useState<number | null>(null)
  const goTour = (n: number) => {
    const stop = TOUR[n]
    setTourStep(n)
    setPlan(stop.plan)
    setInf(stop.infectiousness)
    pb.seek(stop.day)
    pb.setSpeedIdx(4)
    pb.setPlaying(!reducedMotion)
  }
  const totalPlan = runs ? casesSoFar(runs.plan, DAYS) : 0
  const startCases = runs ? casesSoFar(runs.plan, 0) : 0
  const totalBase = runs ? casesSoFar(runs.baseline, DAYS) : 0
  const tourStop = tourStep === null ? null : TOUR[tourStep]
  const tourReady =
    runs && tourStop && runs.inf === tourStop.infectiousness && JSON.stringify(runs.controls) === JSON.stringify(tourStop.plan)

  // The playback clock re-renders App several times a second; these parts do not depend on it.
  const controlsPanel = useMemo(() => <ControlsPanel controls={plan} onChange={setPlan} />, [plan])
  const picker = useMemo(() => <InfectiousnessPicker value={inf} onChange={setInf} />, [inf])
  const comparison = useMemo(() => <Comparison plan={plan} infectiousness={inf} />, [plan, inf])
  const sensitivity = useMemo(() => <Sensitivity plan={plan} infectiousness={inf} />, [plan, inf])
  const explainer = useMemo(() => <Explainer />, [])

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">
          <h1>Breathing Room</h1>
          <p className="tagline">How tuberculosis moves through a small town, and what slows it down.</p>
        </div>
        <div className="header-actions">
          <button type="button" className="tour-launch" onClick={() => goTour(0)}>
            Take the guided tour
          </button>
          <ThemeToggle />
        </div>
      </header>

      <main className="main-grid">
        <section className="stage" aria-label="Town simulation">
          {runs ? (
            <TownView
              result={runs.plan}
              clock={pb.clock}
              day={day}
              reducedMotion={reducedMotion}
            />
          ) : (
            <div className="stage-placeholder">Preparing the town…</div>
          )}
          <PlaybackBar
            playing={pb.playing}
            onToggle={pb.toggle}
            speedIdx={pb.speedIdx}
            onSpeed={pb.setSpeedIdx}
            day={day}
            totalDays={DAYS}
            onSeek={pb.seek}
            hour={pb.hour}
            busy={busy}
          />
          <div className="stage-foot">
            <p>
              One simulated run (number {seed}) of an invented town of 600 adults. Each run plays out differently.{' '}
              {runs &&
                (totalPlan <= startCases
                  ? `In this run no one beyond the ${startCases === 1 ? 'person' : `${startCases} people`} ill at the start develops TB.`
                  : `In this run, ${totalPlan} people have TB over five years, ${startCases} of them from the start.`)}
            </p>
            <button type="button" className="text-button" onClick={() => setSeed((s) => (s % 9973) + 1)}>
              Try another run
            </button>
          </div>
          {runs && <PopulationBar result={runs.plan} day={day} />}
        </section>
        <aside className="side">
          {tourStep !== null && (
            <Tour
              step={tourStep}
              onStep={goTour}
              onClose={() => setTourStep(null)}
              cases={
                tourReady
                  ? {
                      plan: totalPlan,
                      baseline: totalBase,
                      infPlan: runs.plan.totals.infections,
                      infBaseline: runs.baseline.totals.infections,
                    }
                  : null
              }
            />
          )}
          {runs && (
            <>
              <Counters plan={runs.plan} baseline={runs.baseline} day={day} isBaseline={isBaseline} />
              <section className="card">
                <EpiCurve plan={runs.plan} baseline={runs.baseline} day={day} isBaseline={isBaseline} />
              </section>
            </>
          )}
          {picker}
          {controlsPanel}
        </aside>
      </main>

      {comparison}

      {sensitivity}

      {explainer}
    </div>
  )
}

export default App
