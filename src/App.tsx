import { useState } from 'react'
import { ControlsPanel } from './components/ControlsPanel.tsx'
import { ThemeToggle } from './components/ThemeToggle.tsx'
import { type Controls, DEFAULT_CONTROLS } from './model/controls.ts'
import './App.css'

function App() {
  const [plan, setPlan] = useState<Controls>(DEFAULT_CONTROLS)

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
          <div className="stage-placeholder">Campus view</div>
        </section>
        <aside className="side">
          <ControlsPanel controls={plan} onChange={setPlan} />
        </aside>
      </main>
    </div>
  )
}

export default App
