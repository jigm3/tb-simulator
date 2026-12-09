import { useEffect, useMemo, useRef, useState } from 'react'
import { CampusView } from './components/CampusView.tsx'
import { Comparison } from './components/Comparison.tsx'
import { ControlsPanel } from './components/ControlsPanel.tsx'
import { Explainer } from './components/Explainer.tsx'
import { EpiCurve } from './components/EpiCurve.tsx'
import { Counters, PopulationBar } from './components/LiveStats.tsx'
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

  // Keep the address bar in step with the plan, so copying the URL shares the scenario
  useEffect(() => {
    const url = `${window.location.pathname}${encodeScenario(plan, seed, DEFAULT_SEED)}${window.location.hash}`
    window.history.replaceState(null, '', url)
  }, [plan, seed])
  const [runs, setRuns] = useState<{ plan: AbmResult; baseline: AbmResult; controls: Controls } | null>(null)
  const [busy, setBusy] = useState(true)
  const reducedMotion = usePrefersReducedMotion()
  const pb = usePlayback(DAYS, reducedMotion)
  const latest = useRef(0)

  // Re-run the live simulation when the plan or seed changes (debounced, off the main thread)
  useEffect(() => {
    const ticket = ++latest.current
    setBusy(true)
    const t = setTimeout(() => {
      simClient.pair(seed, plan).then((r) => {
        if (ticket !== latest.current) return
        setRuns({ ...r, controls: plan })
        setBusy(false)
      })
    }, 140)
    return () => clearTimeout(t)
  }, [plan, seed])

  const isBaseline = runs ? JSON.stringify(runs.controls) === JSON.stringify(DEFAULT_CONTROLS) : true
  const day = Math.min(pb.day, DAYS)

  // The playback clock re-renders App several times a second; these parts do not depend on it.
  const controlsPanel = useMemo(() => <ControlsPanel controls={plan} onChange={setPlan} />, [plan])
  const comparison = useMemo(() => <Comparison plan={plan} />, [plan])
  const explainer = useMemo(() => <Explainer />, [])

  return (
    <div className="app">
      <header className="site-header">
        <div className="brand">
          <h1>Breathing Room</h1>
          <p className="tagline">How tuberculosis moves through a boarding school, and what slows it down.</p>
        </div>
        <ThemeToggle />
      </header>

      <main className="main-grid">
        <section className="stage" aria-label="Campus simulation">
          {runs ? (
            <CampusView
              result={runs.plan}
              clock={pb.clock}
              day={day}
              studentsPerBedroom={runs.controls.studentsPerBedroom}
              reducedMotion={reducedMotion}
            />
          ) : (
            <div className="stage-placeholder">Preparing the school…</div>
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
              One simulated run (number {seed}) of 400 students and 40 staff. Each run plays out differently; most single introductions of TB
              fizzle out, and this run is one where it spreads.
            </p>
            <button type="button" className="text-button" onClick={() => setSeed((s) => (s % 9973) + 1)}>
              Try another run
            </button>
          </div>
          {runs && <PopulationBar result={runs.plan} day={day} />}
        </section>
        <aside className="side">
          {runs && (
            <>
              <Counters plan={runs.plan} baseline={runs.baseline} day={day} isBaseline={isBaseline} />
              <section className="card">
                <EpiCurve plan={runs.plan} baseline={runs.baseline} day={day} isBaseline={isBaseline} />
              </section>
            </>
          )}
          {controlsPanel}
        </aside>
      </main>

      {comparison}

      {explainer}
    </div>
  )
}

export default App
