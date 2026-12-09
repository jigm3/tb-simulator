/**
 * Town map geometry, daily movement and canvas drawing. Pure functions plus a
 * small renderer class; React only owns the canvas element.
 *
 * Movement is illustrative: it follows each person's timetable, so who shares
 * which room matches the transmission model, but exact positions are decorative.
 * The map is not to scale: the farming hamlets are 12 and 19 km from the clinic,
 * drawn just past a break in the road.
 */
import { type AbmResult, type AgentInfo, ST, type StateCode } from '../model/abm.ts'
import { buildTown, HOODS, isWeekday, shopsOn, WORKPLACES } from '../model/setting.ts'

export const W = 1000
export const H = 620
export const ROAD_Y = 310

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Place extends Rect {
  id: string
  label: string
  /** Smaller second line under the label */
  sub?: string
  kind: 'hood' | 'work' | 'market' | 'clinic'
}

/** Neighbourhoods, in HOODS order. Old Town and Riverside sit by the clinic; the hamlets are far out. */
export const HOOD_RECTS: Rect[] = [
  { x: 20, y: 20, w: 280, h: 272 },
  { x: 20, y: 328, w: 280, h: 272 },
  { x: 770, y: 20, w: 210, h: 272 },
  { x: 770, y: 328, w: 210, h: 272 },
]

/** Workplaces, in WORKPLACES order. */
const WORK_RECTS: Rect[] = [
  { x: 590, y: 158, w: 120, h: 134 }, // Sawmill
  { x: 320, y: 328, w: 185, h: 124 }, // Garment workshop
  { x: 525, y: 328, w: 185, h: 124 }, // Brick works
  { x: 458, y: 20, w: 130, h: 120 }, // Shops and offices
  { x: 606, y: 20, w: 104, h: 120 }, // Bus depot
]

export const PLACES: Place[] = [
  ...HOODS.map((h, i) => ({
    id: `hood${i}`,
    kind: 'hood' as const,
    label: h.name,
    sub: `${h.distanceKm} km to the clinic${h.rural ? ' · farms' : ''}`,
    ...HOOD_RECTS[i],
  })),
  ...WORKPLACES.map((name, i) => ({ id: `work${i}`, kind: 'work' as const, label: name, ...WORK_RECTS[i] })),
  { id: 'market', kind: 'market', label: 'Market', sub: 'Wednesdays and Saturdays', x: 320, y: 158, w: 252, h: 134 },
  { id: 'clinic', kind: 'clinic', label: 'Clinic', x: 320, y: 20, w: 120, h: 120 },
]

/** Where the road is broken to show the distance to the hamlets is not drawn to scale. */
export const ROAD_BREAK = { x0: 718, x1: 762 }

const HEADER = 30
const byId = (id: string) => PLACES.find((b) => b.id === id)!

/** Grid slot k of n inside rect r, centred, roughly square cells. */
function gridSlot(r: Rect, k: number, n: number, pad = 5): { x: number; y: number } {
  const w = r.w - pad * 2
  const h = r.h - pad * 2
  const cols = Math.max(1, Math.ceil(Math.sqrt((n * w) / Math.max(h, 1))))
  const rows = Math.max(1, Math.ceil(n / cols))
  const cx = k % cols
  const cy = Math.floor(k / cols)
  return { x: r.x + pad + ((cx + 0.5) * w) / cols, y: r.y + pad + ((cy + 0.5) * h) / rows }
}

function inner(r: Rect, header = HEADER): Rect {
  return { x: r.x + 6, y: r.y + header, w: r.w - 12, h: r.h - header - 6 }
}

// -------------------------------------------------------------- houses and fields

/** The part of a neighbourhood with houses; in farming hamlets the rest is fields. */
export function houseArea(hood: number): Rect {
  const r = inner(HOOD_RECTS[hood])
  return HOODS[hood].rural ? { ...r, h: r.h * 0.56 } : r
}

export function fieldArea(hood: number): Rect | null {
  if (!HOODS[hood].rural) return null
  const r = inner(HOOD_RECTS[hood])
  const top = r.y + r.h * 0.56 + 6
  return { x: r.x, y: top, w: r.w, h: r.y + r.h - top }
}

let houseCache: Rect[] | null = null

/** One small house per household, laid out on a grid inside its neighbourhood. */
export function houseRects(): Rect[] {
  if (houseCache) return houseCache
  const town = buildTown()
  const out: Rect[] = new Array(town.households.length)
  HOODS.forEach((_, hi) => {
    const list = town.households.filter((h) => h.hood === hi)
    const area = houseArea(hi)
    const n = list.length
    const cols = Math.max(1, Math.ceil(Math.sqrt((n * area.w) / area.h)))
    const rows = Math.ceil(n / cols)
    const cw = area.w / cols
    const ch = area.h / rows
    list.forEach((h, k) => {
      const cx = k % cols
      const cy = Math.floor(k / cols)
      out[h.id] = { x: area.x + cx * cw + 1.5, y: area.y + cy * ch + 1.5, w: cw - 3, h: ch - 3 }
    })
  })
  houseCache = out
  return out
}

/** Consulting room (staff) and waiting area (patients) inside the clinic. */
export function clinicAreas(): { staff: Rect; patients: Rect } {
  const c = inner(byId('clinic'))
  return {
    staff: { x: c.x, y: c.y, w: c.w * 0.46, h: c.h },
    patients: { x: c.x + c.w * 0.54, y: c.y, w: c.w * 0.46, h: c.h },
  }
}

/** Stalls along the top of the market, open floor below. */
export function marketAreas(): { stalls: Rect; floor: Rect } {
  const m = inner(byId('market'))
  return { stalls: { x: m.x, y: m.y, w: m.w, h: 30 }, floor: { x: m.x + 4, y: m.y + 38, w: m.w - 8, h: m.h - 42 } }
}

// -------------------------------------------------------------- timetables

type PlaceKind = 'home' | 'work' | 'field' | 'stall' | 'shop' | 'clinic' | 'visit'
type Stay = [start: number, end: number, place: PlaceKind]

const HOME_DAY: Stay[] = [[0, 24, 'home']]

/**
 * One person's day. It follows the same rules as the transmission model:
 * weekday work and fields, traders at their stall and shoppers at the market on
 * market days, clinic staff at the clinic on weekdays, and people early on treatment
 * at home all day. On the day someone is diagnosed they visit the clinic.
 */
export function dayPlan(agent: Pick<AgentInfo, 'role'>, day: number, opts: { atHome?: boolean; diagnosedToday?: boolean } = {}): Stay[] {
  if (opts.diagnosedToday)
    return [
      [0, 8.6, 'home'],
      [9.4, 11.2, 'visit'],
      [12, 24, 'home'],
    ]
  if (opts.atHome) return HOME_DAY
  const weekday = isWeekday(day)
  const plan: Stay[] = []
  const add = (s: number, e: number, p: PlaceKind) => plan.push([s, e, p])
  if (agent.role === 'clinic' && weekday) {
    add(0, 7.2, 'home')
    add(7.8, 17, 'clinic')
    add(17.6, 24, 'home')
  } else if (agent.role === 'worker' && weekday) {
    add(0, 6.8, 'home')
    add(7.5, 15.5, 'work')
    add(16.2, 24, 'home')
  } else if (agent.role === 'farmer' && weekday) {
    add(0, 6.2, 'home')
    add(6.6, 14.6, 'field')
    add(15, 24, 'home')
  } else if (agent.role === 'trader' && (day % 7 === 2 || day % 7 === 5)) {
    add(0, 6.4, 'home')
    add(7, 15, 'stall')
    add(15.6, 24, 'home')
  } else {
    add(0, 24, 'home')
  }
  if (shopsOn(agent.role, day)) {
    // A two-hour trip in the late morning, splitting the stay at home
    const i = plan.findIndex(([s, e, p]) => p === 'home' && s <= 9 && e >= 13)
    if (i >= 0) {
      const [s, e] = plan[i]
      plan.splice(i, 1, [s, 9.4, 'home'], [10, 12, 'shop'], [12.6, e, 'home'])
    }
  }
  return plan
}

// -------------------------------------------------------------- placement

/** Static per-agent anchor positions for each kind of place. */
export interface Placement {
  anchors: Map<PlaceKind, { x: number; y: number }>[]
  /** Neighbourhood of each agent, for scattering farmers over their own fields */
  hood: Int8Array
}

function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function buildPlacement(result: Pick<AbmResult, 'agents'>): Placement {
  const agents = result.agents
  const town = buildTown()
  const houses = houseRects()
  const anchors = agents.map(() => new Map<PlaceKind, { x: number; y: number }>())
  const { staff, patients } = clinicAreas()
  const { stalls } = marketAreas()
  const traders = agents.filter((a) => a.role === 'trader').map((a) => a.id)
  const clinicStaff = agents.filter((a) => a.role === 'clinic').map((a) => a.id)
  const workMembers = WORKPLACES.map((_, w) => agents.filter((a) => a.workplace === w).map((a) => a.id))
  for (const a of agents) {
    const m = anchors[a.id]
    const hh = town.households[a.household]
    m.set('home', gridSlot(houses[a.household], hh.members.indexOf(a.id), Math.max(hh.members.length, 2), 2.5))
    if (a.workplace >= 0) {
      const mem = workMembers[a.workplace]
      m.set('work', gridSlot(inner(WORK_RECTS[a.workplace], HEADER - 6), mem.indexOf(a.id), mem.length, 3))
    }
    if (a.role === 'trader') m.set('stall', gridSlot(stalls, traders.indexOf(a.id), traders.length, 3))
    if (a.role === 'clinic') m.set('clinic', gridSlot(staff, clinicStaff.indexOf(a.id), clinicStaff.length, 4))
    m.set('visit', gridSlot(patients, a.id % 8, 8, 5))
  }
  return { anchors, hood: Int8Array.from(agents.map((a) => a.hood)) }
}

/** A spot that changes from day to day inside a rect (market floor, fields). */
function scatter(r: Rect, id: number, day: number, salt: number): { x: number; y: number } {
  return { x: r.x + 4 + hash(id, day * 7 + salt) * (r.w - 8), y: r.y + 4 + hash(id, day * 7 + salt + 1) * (r.h - 8) }
}

function anchor(pl: Placement, id: number, place: PlaceKind, day: number) {
  if (place === 'shop') return scatter(marketAreas().floor, id, day, 1)
  if (place === 'field') return scatter(fieldArea(pl.hood[id]) ?? houseArea(pl.hood[id]), id, day, 3)
  return pl.anchors[id].get(place) ?? pl.anchors[id].get('home')!
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** Point along an L-shaped route via the main road, at fraction t. */
function route(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  const p0 = a
  const p1 = { x: a.x, y: ROAD_Y }
  const p2 = { x: b.x, y: ROAD_Y }
  const p3 = b
  const d1 = Math.abs(p1.y - p0.y)
  const d2 = Math.abs(p2.x - p1.x)
  const d3 = Math.abs(p3.y - p2.y)
  const total = d1 + d2 + d3 || 1
  let s = t * total
  if (s <= d1) return { x: p0.x, y: p0.y + Math.sign(p1.y - p0.y) * s }
  s -= d1
  if (s <= d2) return { x: p1.x + Math.sign(p2.x - p1.x) * s, y: ROAD_Y }
  s -= d2
  return { x: p2.x, y: p2.y + Math.sign(p3.y - p2.y) * s }
}

export interface Pose {
  x: number
  y: number
  /** 0 = hidden, 1 = fully visible. Everyone stays in town, so this is always 1. */
  alpha: number
}

/**
 * Where an agent is at `hour` (0–24) on `day`. `atHome` keeps people early on
 * treatment at home; `diagnosedToday` sends them to the clinic in the morning.
 */
export function poseAt(agent: AgentInfo, pl: Placement, day: number, hour: number, atHome: boolean, diagnosedToday = false): Pose {
  const table = dayPlan(agent, day, { atHome, diagnosedToday })
  for (let i = 0; i < table.length; i++) {
    const [s, e, place] = table[i]
    if (hour >= s && hour < e) {
      const p = anchor(pl, agent.id, place, day)
      return { x: p.x, y: p.y, alpha: 1 }
    }
    const next = table[i + 1]
    if (next && hour >= e && hour < next[0]) {
      const t = ease((hour - e) / (next[0] - e))
      const p = route(anchor(pl, agent.id, place, day), anchor(pl, agent.id, next[2], day), t)
      return { x: p.x, y: p.y, alpha: 1 }
    }
  }
  const last = table[table.length - 1]
  const p = anchor(pl, agent.id, last[2], day)
  return { x: p.x, y: p.y, alpha: 1 }
}

/** 0 at midday, 1 in the dead of night, smooth at dawn and dusk. */
export function nightness(hour: number): number {
  const h = ((hour % 24) + 24) % 24
  if (h >= 22 || h < 5) return 1
  if (h >= 5 && h < 7.5) return 1 - (h - 5) / 2.5
  if (h >= 18.5 && h < 22) return (h - 18.5) / 3.5
  return 0
}

// -------------------------------------------------------------- states per day

/** For each agent, the state on `day`, using a cursor per agent for speed. */
export class StateLookup {
  private cursor: Int32Array
  private lastDay = -1
  readonly state: Uint8Array
  /** Early on treatment and still infectious: stays at home */
  readonly isolated: Uint8Array
  /** Started treatment today (visits the clinic) */
  readonly diagnosedToday: Uint8Array

  private result: AbmResult
  private infectiousDays: number

  constructor(result: AbmResult, infectiousDays: number) {
    this.result = result
    this.infectiousDays = infectiousDays
    this.cursor = new Int32Array(result.agents.length)
    this.state = new Uint8Array(result.agents.length)
    this.isolated = new Uint8Array(result.agents.length)
    this.diagnosedToday = new Uint8Array(result.agents.length)
  }

  update(day: number): void {
    if (day === this.lastDay) return
    const back = day < this.lastDay
    this.lastDay = day
    const evs = this.result.events
    for (let i = 0; i < evs.length; i++) {
      const list = evs[i]
      let c = back ? 0 : this.cursor[i]
      while (c + 1 < list.length && list[c + 1].day <= day) c++
      this.cursor[i] = c
      const e = list[c]
      this.state[i] = e.to
      const treated = e.to === ST.T && e.kind !== 'start'
      this.diagnosedToday[i] = treated && e.day === day && (e.kind === 'diagnosed' || e.kind === 'screened') ? 1 : 0
      this.isolated[i] = treated && day - e.day < this.infectiousDays ? 1 : 0
    }
  }
}

// -------------------------------------------------------------- drawing

export interface Theme {
  bg: string
  ground: string
  lane: string
  building: string
  buildingStroke: string
  room: string
  label: string
  labelStrong: string
  night: string
  windowLight: string
  field: string
  fieldStroke: string
  water: string
  states: Record<StateCode, string>
  dark: boolean
}

export function readTheme(el: Element): Theme {
  const cs = getComputedStyle(el)
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f
  const dark = (document.documentElement.dataset.theme ?? 'dark') !== 'light'
  return {
    bg: v('--surface', '#0f1724'),
    ground: dark ? '#111b2c' : '#eef2f0',
    lane: dark ? '#1c2a40' : '#dde4ea',
    building: dark ? '#14203a' : '#ffffff',
    buildingStroke: v('--border-strong', '#31435f'),
    room: dark ? 'rgba(148,170,210,0.13)' : 'rgba(60,80,120,0.12)',
    label: v('--text-3', '#7d8ca3'),
    labelStrong: v('--text-2', '#a9b6c8'),
    night: dark ? 'rgba(4,8,24,0.5)' : 'rgba(25,40,85,0.22)',
    windowLight: dark ? 'rgba(255,200,120,0.55)' : 'rgba(240,170,60,0.55)',
    field: dark ? 'rgba(98,166,60,0.08)' : 'rgba(75,145,43,0.10)',
    fieldStroke: dark ? 'rgba(98,166,60,0.28)' : 'rgba(75,145,43,0.38)',
    water: dark ? 'rgba(70,130,200,0.16)' : 'rgba(70,140,210,0.16)',
    states: {
      0: v('--c-s', '#7a90b8'),
      1: v('--c-l', '#d08b10'),
      2: v('--c-l', '#d08b10'),
      3: v('--c-i', '#e35270'),
      4: v('--c-t', '#169db0'),
      5: v('--c-r', '#62a63c'),
      6: v('--c-d', '#5b6576'),
    },
    dark,
  }
}

/** Pre-rendered dot sprites, one per state, with shape cues so colour is never the only signal. */
export function makeSprites(theme: Theme, radiusPx: number, dpr: number): HTMLCanvasElement[] {
  const sprites: HTMLCanvasElement[] = []
  for (let s = 0; s < 7; s++) {
    const size = Math.ceil(radiusPx * 8 * dpr)
    const c = document.createElement('canvas')
    c.width = c.height = size
    const g = c.getContext('2d')!
    g.scale(dpr, dpr)
    const cx = size / dpr / 2
    const r = radiusPx
    const col = theme.states[s as StateCode]
    // soft glow
    const glowR = s === ST.I ? r * 3.6 : r * 2.2
    const grad = g.createRadialGradient(cx, cx, r * 0.6, cx, cx, glowR)
    grad.addColorStop(0, withAlpha(col, s === ST.I ? 0.55 : theme.dark ? 0.28 : 0.16))
    grad.addColorStop(1, withAlpha(col, 0))
    g.fillStyle = grad
    g.beginPath()
    g.arc(cx, cx, glowR, 0, Math.PI * 2)
    g.fill()
    g.fillStyle = col
    g.strokeStyle = col
    if (s === ST.S) {
      g.globalAlpha = 0.9
      g.beginPath()
      g.arc(cx, cx, r * 0.9, 0, Math.PI * 2)
      g.fill()
    } else if (s === ST.E) {
      // recently infected: filled with an outer ring
      g.beginPath()
      g.arc(cx, cx, r, 0, Math.PI * 2)
      g.fill()
      g.lineWidth = 1
      g.globalAlpha = 0.8
      g.beginPath()
      g.arc(cx, cx, r + 2, 0, Math.PI * 2)
      g.stroke()
    } else if (s === ST.L) {
      g.beginPath()
      g.arc(cx, cx, r, 0, Math.PI * 2)
      g.fill()
    } else if (s === ST.I) {
      // active TB: larger dot with a thin halo, so a single case is easy to find
      g.beginPath()
      g.arc(cx, cx, r * 1.55, 0, Math.PI * 2)
      g.fill()
      // dashed, so it never reads as the solid ring of a recent infection
      g.lineWidth = 1.2
      g.globalAlpha = 0.8
      g.setLineDash([2, 2.2])
      g.beginPath()
      g.arc(cx, cx, r * 2.9, 0, Math.PI * 2)
      g.stroke()
      g.setLineDash([])
      g.globalAlpha = 1
    } else if (s === ST.T) {
      // on treatment: a donut
      g.beginPath()
      g.arc(cx, cx, r * 1.15, 0, Math.PI * 2)
      g.fill()
      g.globalCompositeOperation = 'destination-out'
      g.beginPath()
      g.arc(cx, cx, r * 0.45, 0, Math.PI * 2)
      g.fill()
      g.globalCompositeOperation = 'source-over'
    } else if (s === ST.R) {
      // recovered: open ring
      g.lineWidth = Math.max(1.2, r * 0.55)
      g.beginPath()
      g.arc(cx, cx, r * 0.85, 0, Math.PI * 2)
      g.stroke()
    }
    sprites.push(c)
  }
  return sprites
}

export function withAlpha(color: string, a: number): string {
  const c = color.trim()
  if (c.startsWith('#') && (c.length === 7 || c.length === 4)) {
    const full = c.length === 4 ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}` : c
    const r = parseInt(full.slice(1, 3), 16)
    const g = parseInt(full.slice(3, 5), 16)
    const b = parseInt(full.slice(5, 7), 16)
    return `rgba(${r},${g},${b},${a})`
  }
  return c
}

/** Draws the static campus (ground, lanes, buildings, rooms, labels) into a context in virtual units. */

/** Draws the static map (ground, river, road, places, houses, fields, labels) in virtual units. */
export function drawStatic(g: CanvasRenderingContext2D, theme: Theme): void {
  g.fillStyle = theme.ground
  roundRect(g, 0, 0, W, H, 14)
  g.fill()

  // River, along the bottom of the map below the workplaces
  g.fillStyle = theme.water
  g.beginPath()
  g.moveTo(304, 574)
  g.bezierCurveTo(400, 530, 470, 610, 560, 572)
  g.bezierCurveTo(640, 540, 700, 556, 766, 540)
  g.lineTo(766, 570)
  g.bezierCurveTo(700, 588, 650, 572, 574, 602)
  g.bezierCurveTo(480, 640, 400, 562, 304, 606)
  g.closePath()
  g.fill()
  label(g, theme, 'River', 470, 588, 'center', false, 10, true)

  // Road: a main road through town, then a dashed track to the far hamlets
  g.strokeStyle = theme.lane
  g.lineCap = 'round'
  g.lineWidth = 9
  g.beginPath()
  g.moveTo(14, ROAD_Y)
  g.lineTo(ROAD_BREAK.x0, ROAD_Y)
  for (const b of PLACES) {
    if (b.x > ROAD_BREAK.x0) continue
    const cx = b.x + b.w / 2
    const edge = b.y + b.h < ROAD_Y ? b.y + b.h : b.y
    g.moveTo(cx, ROAD_Y)
    g.lineTo(cx, edge)
  }
  g.stroke()
  g.lineWidth = 6
  g.setLineDash([10, 7])
  g.beginPath()
  g.moveTo(ROAD_BREAK.x1, ROAD_Y)
  g.lineTo(W - 12, ROAD_Y)
  for (let i = 2; i < 4; i++) {
    const r = HOOD_RECTS[i]
    const cx = r.x + r.w / 2
    g.moveTo(cx, ROAD_Y)
    g.lineTo(cx, r.y + r.h < ROAD_Y ? r.y + r.h : r.y)
  }
  g.stroke()
  g.setLineDash([])
  // The break: two slashes across the road
  g.strokeStyle = theme.labelStrong
  g.lineWidth = 1.5
  for (const dx of [-5, 5]) {
    g.beginPath()
    g.moveTo((ROAD_BREAK.x0 + ROAD_BREAK.x1) / 2 + dx - 5, ROAD_Y + 10)
    g.lineTo((ROAD_BREAK.x0 + ROAD_BREAK.x1) / 2 + dx + 5, ROAD_Y - 10)
    g.stroke()
  }
  const mid = (ROAD_BREAK.x0 + ROAD_BREAK.x1) / 2
  label(g, theme, '12–19 km', mid, ROAD_Y - 26, 'center', true, 9.5)
  label(g, theme, 'not to scale', mid, ROAD_Y + 15, 'center', false, 9)

  // Places
  for (const b of PLACES) {
    if (b.kind === 'hood') {
      g.fillStyle = theme.dark ? 'rgba(148,170,210,0.04)' : 'rgba(60,80,120,0.03)'
      g.strokeStyle = theme.room
      g.lineWidth = 1
      g.setLineDash([4, 4])
      roundRect(g, b.x, b.y, b.w, b.h, 10)
      g.fill()
      g.stroke()
      g.setLineDash([])
    } else {
      g.fillStyle = theme.building
      g.strokeStyle = theme.buildingStroke
      g.lineWidth = 1.2
      if (b.kind === 'market') g.setLineDash([5, 3])
      roundRect(g, b.x, b.y, b.w, b.h, 8)
      g.fill()
      g.stroke()
      g.setLineDash([])
    }
    label(g, theme, b.label, b.x + 9, b.y + 6, 'left', true)
    if (b.sub) label(g, theme, b.sub, b.x + 9, b.y + 19, 'left', false, 9)
  }

  // Clinic: a cross, the consulting room and the waiting area
  const clinic = byId('clinic')
  g.fillStyle = theme.states[ST.T]
  const cx = clinic.x + clinic.w - 16
  const cy = clinic.y + 13
  g.fillRect(cx - 6, cy - 2, 12, 4)
  g.fillRect(cx - 2, cy - 6, 4, 12)
  const { staff, patients } = clinicAreas()
  g.strokeStyle = theme.room
  g.lineWidth = 1
  for (const r of [staff, patients]) {
    roundRect(g, r.x, r.y, r.w, r.h, 4)
    g.stroke()
  }
  label(g, theme, 'Staff', staff.x + staff.w / 2, staff.y + staff.h - 13, 'center', false, 9)
  label(g, theme, 'Patients', patients.x + patients.w / 2, patients.y + patients.h - 13, 'center', false, 9)

  // Market stalls: a row of awnings
  const { stalls } = marketAreas()
  const n = 10
  for (let i = 0; i < n; i++) {
    const w = stalls.w / n
    g.fillStyle = theme.room
    roundRect(g, stalls.x + i * w + 2, stalls.y, w - 4, stalls.h, 3)
    g.fill()
  }

  // Fields in the farming hamlets
  HOODS.forEach((_, hi) => {
    const f = fieldArea(hi)
    if (!f) return
    g.fillStyle = theme.field
    g.strokeStyle = theme.fieldStroke
    g.lineWidth = 1
    roundRect(g, f.x, f.y, f.w, f.h, 6)
    g.fill()
    g.stroke()
    g.beginPath()
    for (let x = f.x + 12; x < f.x + f.w - 4; x += 14) {
      g.moveTo(x, f.y + 5)
      g.lineTo(x, f.y + f.h - 5)
    }
    g.globalAlpha = 0.5
    g.stroke()
    g.globalAlpha = 1
    label(g, theme, 'Fields', f.x + f.w - 6, f.y + f.h - 14, 'right', false, 9)
  })

  // Houses
  g.fillStyle = theme.building
  g.strokeStyle = theme.room
  g.lineWidth = 1
  for (const r of houseRects()) {
    roundRect(g, r.x, r.y, r.w, r.h, 3)
    g.fill()
    g.stroke()
  }
}

function label(
  g: CanvasRenderingContext2D,
  theme: Theme,
  text: string,
  x: number,
  y: number,
  align: CanvasTextAlign,
  strong = false,
  size = 10.5,
  italic = false,
) {
  g.font = `${italic ? 'italic ' : ''}${strong ? 600 : 500} ${size}px Inter, system-ui, sans-serif`
  g.fillStyle = strong ? theme.labelStrong : theme.label
  g.textAlign = align
  g.textBaseline = 'top'
  g.fillText(text, x, y)
}

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/** A lit window in each house at night; most go out late at night. */
export function drawWindowLights(g: CanvasRenderingContext2D, theme: Theme, night: number, hour: number) {
  if (night <= 0.05) return
  const late = hour >= 23 || hour < 5.5
  g.fillStyle = withAlpha(theme.windowLight.startsWith('rgba') ? '#ffc878' : theme.windowLight, 0.6 * night)
  houseRects().forEach((r, i) => {
    if (late && i % 4 !== 0) return
    g.fillRect(r.x + r.w - 5, r.y + 2, 3, 3)
  })
}
