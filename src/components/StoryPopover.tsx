import { useEffect, useRef } from 'react'
import { STATE_NAMES } from '../model/abm.ts'
import type { Story } from '../lib/story.ts'
import { StateGlyph } from './StateGlyph.tsx'

interface Props {
  story: Story
  anchor: { x: number; y: number }
  stage: { w: number; h: number }
  onClose: () => void
}

const POP_W = 320

export function StoryPopover({ story, anchor, stage, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    ref.current?.focus()
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // Place beside the dot, flipping to stay inside the stage
  const narrow = stage.w < 560
  const left = narrow ? 8 : anchor.x + 16 + POP_W > stage.w ? Math.max(8, anchor.x - 16 - POP_W) : anchor.x + 16
  const top = narrow ? undefined : Math.max(8, Math.min(anchor.y - 40, stage.h - 260))

  return (
    <div
      ref={ref}
      className={`story-popover${narrow ? ' is-narrow' : ''}`}
      style={narrow ? undefined : { left, top, width: POP_W }}
      role="dialog"
      aria-label="A person’s story"
      tabIndex={-1}
    >
      <div className="story-head">
        <div>
          <p className="story-who">{story.who}</p>
          <p className="story-now">
            <StateGlyph state={story.current} /> Now: {STATE_NAMES[story.current]}
          </p>
        </div>
        <button type="button" className="icon-button" onClick={onClose} aria-label="Close story">
          ×
        </button>
      </div>
      <p className="story-summary">{story.summary}</p>
      {story.steps.length > 0 && (
        <ol className="story-steps">
          {story.steps.map((s, i) => (
            <li key={i}>
              <StateGlyph state={s.state} />
              <span className="story-day">Day {s.day}</span>
              <span>{s.text}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
