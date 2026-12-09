import { useEffect, useRef } from 'react'
import { TOUR } from '../lib/tour.ts'
import './Tour.css'

interface Props {
  step: number
  onStep: (n: number) => void
  onClose: () => void
  /** Cases over five years in the current run: with this plan, and with no extra measures */
  cases: { plan: number; baseline: number } | null
}

export function Tour({ step, onStep, onClose, cases }: Props) {
  const stop = TOUR[step]
  const headRef = useRef<HTMLHeadingElement>(null)
  useEffect(() => headRef.current?.focus(), [step])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const last = step === TOUR.length - 1
  return (
    <section className="tour card" aria-labelledby="tour-title" aria-live="polite">
      <p className="tour-step">
        Guided tour · {step + 1} of {TOUR.length}
      </p>
      <h2 id="tour-title" ref={headRef} tabIndex={-1}>
        {stop.title}
      </h2>
      <p className="tour-body">{stop.body}</p>
      {cases && (
        <p className="tour-result">
          {step === 0 ? (
            <>
              In this run, <b>{cases.baseline}</b> {cases.baseline === 1 ? 'person develops' : 'people develop'} TB over five years.
            </>
          ) : (
            <>
              Same run: <b>{cases.plan}</b> {cases.plan === 1 ? 'person develops' : 'people develop'} TB over five years, against{' '}
              <b>{cases.baseline}</b> with no extra measures. One run is one story; the comparison below tests 100.
            </>
          )}
        </p>
      )}
      <div className="tour-nav">
        <button type="button" className="text-button" onClick={onClose}>
          End tour
        </button>
        <div className="tour-steps">
          <button type="button" className="ghost-button" onClick={() => onStep(step - 1)} disabled={step === 0}>
            Back
          </button>
          <button type="button" className="primary-button" onClick={() => (last ? onClose() : onStep(step + 1))}>
            {last ? 'Finish' : 'Next'}
          </button>
        </div>
      </div>
    </section>
  )
}
