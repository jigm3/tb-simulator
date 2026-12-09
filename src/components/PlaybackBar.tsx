import { formatDay, formatHour, SPEEDS } from '../lib/playback.ts'
import './PlaybackBar.css'

interface Props {
  playing: boolean
  onToggle: () => void
  speedIdx: number
  onSpeed: (i: number) => void
  day: number
  totalDays: number
  onSeek: (d: number) => void
  hour: number
  busy: boolean
}

export function PlaybackBar({ playing, onToggle, speedIdx, onSpeed, day, totalDays, onSeek, hour, busy }: Props) {
  return (
    <div className="playback">
      <button type="button" className="play-button" onClick={onToggle} aria-label={playing ? 'Pause (space)' : 'Play (space)'}>
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          {playing ? (
            <path fill="currentColor" d="M4 3h3v10H4zM9 3h3v10H9z" />
          ) : (
            <path fill="currentColor" d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5Z" />
          )}
        </svg>
      </button>
      <div className="timeline">
        <div className="time-labels">
          <span className="time-main">
            Day {day} <span className="time-sub">· {formatDay(day)}</span>
          </span>
          <span className="time-sub">
            {busy && <span className="busy">Updating…</span>} {formatHour(hour)}
          </span>
        </div>
        <input
          type="range"
          className="scrubber"
          min={0}
          max={totalDays}
          step={1}
          value={day}
          aria-label="Timeline"
          aria-valuetext={`Day ${day}, ${formatDay(day)}`}
          onChange={(e) => onSeek(Number(e.target.value))}
          style={{ ['--pct' as string]: `${(day / totalDays) * 100}%` }}
        />
      </div>
      <label className="speed">
        <span className="visually-hidden">Speed (arrow keys)</span>
        <select value={speedIdx} onChange={(e) => onSpeed(Number(e.target.value))}>
          {SPEEDS.map((s, i) => (
            <option key={s.label} value={i}>
              {s.label}
            </option>
          ))}
        </select>
      </label>
    </div>
  )
}
