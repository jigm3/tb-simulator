import { useCallback, useEffect, useRef, useState } from 'react'

export const SPEEDS = [
  { daysPerSec: 1, label: '1 day / s' },
  { daysPerSec: 3, label: '3 days / s' },
  { daysPerSec: 7, label: '1 week / s' },
  { daysPerSec: 14, label: '2 weeks / s' },
  { daysPerSec: 30, label: '1 month / s' },
] as const

/** Hours of daily life shown per real second when the epidemic runs faster than one day per second. */
export const LIFE_HOURS_PER_SEC = 4

export interface Clock {
  /** Epidemic day (fractional) */
  day: number
  /** Time of day shown on campus, hours 0–24 */
  hour: number
}

export function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false,
  )
  useEffect(() => {
    if (!window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const on = () => setReduced(mq.matches)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [])
  return reduced
}

/**
 * Playback clock. The epidemic clock (`day`) advances at the chosen speed. The
 * campus clock (`hour`) follows it at 1 day/s; at faster speeds it runs at a calm
 * fixed pace so movement stays smooth instead of frantic. The clock lives in a
 * ref (read by the canvas every frame); React state is updated at about 12 Hz.
 */
export function usePlayback(totalDays: number, reducedMotion: boolean) {
  const clock = useRef<Clock>({ day: 0, hour: 9 })
  const [playing, setPlaying] = useState(false)
  const [speedIdx, setSpeedIdx] = useState(2)
  const [day, setDay] = useState(0)
  const [hour, setHour] = useState(9)
  const playingRef = useRef(playing)
  const speedRef = useRef(speedIdx)
  playingRef.current = playing
  speedRef.current = speedIdx

  useEffect(() => {
    let raf = 0
    let last = performance.now()
    let lastPush = 0
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      if (playingRef.current) {
        const sp = SPEEDS[speedRef.current].daysPerSec
        const c = clock.current
        c.day = Math.min(totalDays, c.day + sp * dt)
        if (reducedMotion) c.hour = 23
        else if (sp <= 1) c.hour = (c.day % 1) * 24
        else c.hour = (c.hour + LIFE_HOURS_PER_SEC * dt) % 24
        if (c.day >= totalDays) setPlaying(false)
      }
      if (now - lastPush > 80) {
        lastPush = now
        const d = Math.floor(clock.current.day)
        setDay((prev) => (prev === d ? prev : d))
        const q = Math.floor(clock.current.hour * 4) / 4
        setHour((prev) => (prev === q ? prev : q))
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [totalDays, reducedMotion])

  const toggle = useCallback(() => {
    if (clock.current.day >= totalDays) clock.current.day = 0
    setPlaying((p) => !p)
  }, [totalDays])

  const seek = useCallback((d: number) => {
    clock.current.day = Math.max(0, Math.min(totalDays, d))
    setDay(Math.floor(clock.current.day))
  }, [totalDays])

  const faster = useCallback(() => setSpeedIdx((i) => Math.min(SPEEDS.length - 1, i + 1)), [])
  const slower = useCallback(() => setSpeedIdx((i) => Math.max(0, i - 1)), [])

  // Keyboard: space = play/pause, arrows = speed (not while typing or on a slider)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      const tag = t?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA' || t?.isContentEditable) return
      if (e.key === ' ' && tag !== 'BUTTON') {
        e.preventDefault()
        toggle()
      } else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
        if (t?.getAttribute('role') === 'radio') return
        e.preventDefault()
        faster()
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
        if (t?.getAttribute('role') === 'radio') return
        e.preventDefault()
        slower()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggle, faster, slower])

  return { clock, playing, setPlaying, toggle, speedIdx, setSpeedIdx, day, hour, seek }
}

export function formatDay(day: number): string {
  if (day >= 5 * 365) return 'End of year 5'
  const year = Math.floor(day / 365) + 1
  const week = Math.min(52, Math.floor((day % 365) / 7) + 1)
  return `Year ${year} · Week ${week}`
}

export function formatHour(hour: number): string {
  const h = Math.floor(hour)
  const m = Math.floor((hour - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(Math.floor(m / 15) * 15).padStart(2, '0')}`
}
