import { type MutableRefObject, useEffect, useMemo, useRef, useState } from 'react'
import { type AbmResult, ST } from '../model/abm.ts'
import { PARAMS } from '../model/params.ts'
import type { Clock } from '../lib/playback.ts'
import { buildStory } from '../lib/story.ts'
import {
  buildPlacement,
  drawStatic,
  drawWindowLights,
  H,
  makeSprites,
  nightness,
  poseAt,
  readTheme,
  StateLookup,
  type Theme,
  W,
} from '../viz/campus.ts'
import { StoryPopover } from './StoryPopover.tsx'
import './CampusView.css'

/** Narrowest the campus is drawn at, in CSS pixels; narrower screens scroll it sideways. */
const MIN_W = 640

interface Props {
  result: AbmResult
  clock: MutableRefObject<Clock>
  day: number
  studentsPerBedroom: number
  reducedMotion: boolean
}

interface Selection {
  id: number
  /** popover anchor in CSS px relative to the stage */
  x: number
  y: number
}

export function CampusView({ result, clock, day, studentsPerBedroom, reducedMotion }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const scrollRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState({ w: 800, h: (800 * H) / W, view: 800 })
  const scrolls = size.view < size.w
  const [themeKey, setThemeKey] = useState(0)
  const [selected, setSelected] = useState<Selection | null>(null)
  const selectedRef = useRef<number | null>(null)
  useEffect(() => {
    selectedRef.current = selected?.id ?? null
  }, [selected])
  const posRef = useRef<Float32Array>(new Float32Array(result.agents.length * 3))

  const placement = useMemo(() => buildPlacement(result, studentsPerBedroom), [result, studentsPerBedroom])
  const lookup = useMemo(() => new StateLookup(result, Math.round(PARAMS.infectiousDaysOnTreatment.value)), [result])
  const bedroomsPerDorm = useMemo(() => {
    const per = [0, 0, 0, 0]
    const seen = new Set<number>()
    for (const a of result.agents) if (a.bedroom >= 0 && !seen.has(a.bedroom)) {
      seen.add(a.bedroom)
      per[a.dorm]++
    }
    return per
  }, [result])

  // Track container size
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const ro = new ResizeObserver(() => {
      const view = el.clientWidth
      // Below MIN_W the campus keeps a readable size and scrolls sideways instead of shrinking
      const w = Math.max(view, MIN_W)
      setSize({ w, h: (w * H) / W, view })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Re-read colours when the theme changes
  useEffect(() => {
    const mo = new MutationObserver(() => setThemeKey((k) => k + 1))
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    return () => mo.disconnect()
  }, [])

  // Render loop
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(size.w * dpr)
    canvas.height = Math.round(size.h * dpr)
    const g = canvas.getContext('2d')
    if (!g) return
    const theme: Theme = readTheme(canvas)
    const scale = size.w / W
    const r = Math.max(1.5, Math.min(3.4, 2.5 * scale))
    const sprites = makeSprites(theme, r, dpr)
    const spriteSize = sprites[0].width / dpr

    // static layer
    const stat = document.createElement('canvas')
    stat.width = canvas.width
    stat.height = canvas.height
    const sg = stat.getContext('2d')!
    sg.scale(dpr * scale, dpr * scale)
    drawStatic(sg, theme, bedroomsPerDorm)

    let raf = 0
    const draw = (now: number) => {
      const { day: d, hour } = clock.current
      const dayInt = Math.floor(d)
      lookup.update(dayInt)
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.clearRect(0, 0, canvas.width, canvas.height)
      g.drawImage(stat, 0, 0)
      g.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0)
      const night = nightness(hour)
      if (night > 0) {
        g.fillStyle = theme.night
        g.globalAlpha = night
        g.fillRect(0, 0, W, H)
        g.globalAlpha = 1
        drawWindowLights(g, theme, night, hour)
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0)
      const pulse = reducedMotion ? 1 : 0.8 + 0.2 * Math.sin(now / 420)
      const pos = posRef.current
      const agents = result.agents
      for (let i = 0; i < agents.length; i++) {
        const s = lookup.state[i]
        if (s === ST.D) {
          pos[i * 3 + 2] = 0
          continue
        }
        const p = poseAt(agents[i], placement, dayInt, hour, lookup.isolated[i] === 1)
        const x = p.x * scale
        const y = p.y * scale
        pos[i * 3] = x
        pos[i * 3 + 1] = y
        pos[i * 3 + 2] = p.alpha
        if (p.alpha <= 0.01 || s === ST.I) continue
        g.globalAlpha = p.alpha
        g.drawImage(sprites[s], x - spriteSize / 2, y - spriteSize / 2, spriteSize, spriteSize)
      }
      // People with active TB are drawn last, on top of their neighbours
      for (let i = 0; i < agents.length; i++) {
        if (lookup.state[i] !== ST.I || pos[i * 3 + 2] <= 0.01) continue
        g.globalAlpha = pos[i * 3 + 2] * pulse
        g.drawImage(sprites[ST.I], pos[i * 3] - spriteSize / 2, pos[i * 3 + 1] - spriteSize / 2, spriteSize, spriteSize)
      }
      g.globalAlpha = 1
      const sel = selectedRef.current
      if (sel !== null && pos[sel * 3 + 2] > 0) {
        g.strokeStyle = theme.dark ? '#ffffff' : '#182234'
        g.lineWidth = 1.5
        g.beginPath()
        g.arc(pos[sel * 3], pos[sel * 3 + 1], r + 5, 0, Math.PI * 2)
        g.stroke()
      }
      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [size, themeKey, result, placement, lookup, bedroomsPerDorm, clock, reducedMotion])

  const onClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const pos = posRef.current
    let best = -1
    let bestD = 12 * 12
    for (let i = 0; i < result.agents.length; i++) {
      if (pos[i * 3 + 2] < 0.3) continue
      const dx = pos[i * 3] - x
      const dy = pos[i * 3 + 1] - y
      const d2 = dx * dx + dy * dy
      if (d2 < bestD) {
        bestD = d2
        best = i
      }
    }
    setSelected(best >= 0 ? { id: best, x: pos[best * 3], y: pos[best * 3 + 1] } : null)
  }

  const showSomeone = () => {
    // Cycle through people who have developed TB by now; fall back to anyone infected
    const sick: number[] = []
    const infected: number[] = []
    for (let i = 0; i < result.events.length; i++) {
      const evs = result.events[i]
      if (evs.some((e) => e.day <= day && (e.kind === 'active' || e.kind === 'relapse' || (e.kind === 'start' && e.to === ST.I)))) sick.push(i)
      else if (evs.some((e) => e.day <= day && e.kind === 'infected')) infected.push(i)
    }
    const pool = sick.length ? sick : infected
    if (!pool.length) return
    const cur = selected ? pool.indexOf(selected.id) : -1
    const next = pool[(cur + 1) % pool.length]
    const pos = posRef.current
    const x = pos[next * 3] || size.w / 2
    setSelected({ id: next, x, y: pos[next * 3 + 1] || size.h / 2 })
    // On a sideways-scrolling campus, bring that person into view
    const sc = scrollRef.current
    if (scrolls && sc) sc.scrollTo({ left: Math.max(0, x - sc.clientWidth / 2), behavior: reducedMotion ? 'auto' : 'smooth' })
  }

  const story = selected ? buildStory(result.agents[selected.id], result.events[selected.id], result.rooms, day) : null

  const counts = result.counts
  const ariaSummary = `Campus on day ${day}: ${counts[ST.I][day]} people with undiagnosed active TB, ${counts[ST.T][day]} on treatment, ${
    counts[ST.E][day] + counts[ST.L][day]
  } with latent infection, ${counts[ST.R][day]} recovered.`

  return (
    <div className={`campus${scrolls ? ' is-scrolling' : ''}`} ref={wrapRef}>
      <div className="campus-scroll" ref={scrollRef} tabIndex={scrolls ? 0 : undefined} aria-label={scrolls ? 'Campus map, scrolls sideways' : undefined} role={scrolls ? 'region' : undefined}>
      <canvas
        ref={canvasRef}
        className="campus-canvas"
        style={{ width: size.w, height: size.h }}
        onClick={onClick}
        role="img"
        aria-label={ariaSummary}
      />
      </div>
      {scrolls && <p className="campus-hint">Swipe sideways to see the whole campus. Tap a dot to read that person’s story.</p>}
      <button type="button" className="story-button" onClick={showSomeone}>
        Show a person’s story
      </button>
      {story && selected && (
        <StoryPopover story={story} anchor={selected} stage={{ w: size.view, h: size.h }} onClose={() => setSelected(null)} />
      )}
    </div>
  )
}
