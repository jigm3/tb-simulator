/**
 * Campus geometry, daily movement and canvas drawing. Pure functions plus a
 * small renderer class; React only owns the canvas element.
 *
 * Movement is illustrative: it follows each person's timetable, so who shares
 * which room matches the transmission model, but exact positions are decorative.
 */
import { type AbmResult, type AgentInfo, ST, type StateCode } from '../model/abm.ts'
import { SCHOOL } from '../model/setting.ts'

export const W = 1000
export const H = 620
const LANE_Y = 310

export interface Rect {
  x: number
  y: number
  w: number
  h: number
}

export interface Building extends Rect {
  id: string
  label: string
  kind: 'dorm' | 'classes' | 'dining' | 'clinic' | 'office' | 'field'
}

export const BUILDINGS: Building[] = [
  { id: 'dorm0', kind: 'dorm', label: 'Dorm A', x: 30, y: 30, w: 170, h: 262 },
  { id: 'dorm1', kind: 'dorm', label: 'Dorm B', x: 215, y: 30, w: 170, h: 262 },
  { id: 'dorm2', kind: 'dorm', label: 'Dorm C', x: 30, y: 328, w: 170, h: 262 },
  { id: 'dorm3', kind: 'dorm', label: 'Dorm D', x: 215, y: 328, w: 170, h: 262 },
  { id: 'field', kind: 'field', label: 'Sports field', x: 435, y: 34, w: 230, h: 150 },
  { id: 'classes0', kind: 'classes', label: 'Classrooms · Years 1–2', x: 700, y: 30, w: 270, h: 125 },
  { id: 'classes1', kind: 'classes', label: 'Classrooms · Years 3–4', x: 700, y: 168, w: 270, h: 125 },
  { id: 'dining', kind: 'dining', label: 'Dining hall', x: 435, y: 352, w: 240, h: 210 },
  { id: 'office', kind: 'office', label: 'Office', x: 700, y: 352, w: 125, h: 80 },
  { id: 'clinic', kind: 'clinic', label: 'Clinic', x: 845, y: 352, w: 125, h: 110 },
]

export const GATE = { x: 992, y: LANE_Y }
const HEADER = 20

const byId = (id: string) => BUILDINGS.find((b) => b.id === id)!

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

// -------------------------------------------------------------- interior rooms

export function dormInterior(d: number) {
  const b = byId(`dorm${d}`)
  const common: Rect = { x: b.x + 6, y: b.y + b.h - 80, w: b.w - 12, h: 74 }
  const beds: Rect = { x: b.x + 6, y: b.y + HEADER + 4, w: b.w - 12, h: b.h - HEADER - 90 }
  return { common, beds }
}

/** Bedroom cells for one dorm, given how many bedrooms it has. */
export function bedroomCells(d: number, count: number): Rect[] {
  const { beds } = dormInterior(d)
  const cols = Math.max(1, Math.round(Math.sqrt((count * beds.w) / beds.h)))
  const rows = Math.ceil(count / cols)
  const cw = beds.w / cols
  const ch = beds.h / rows
  const cells: Rect[] = []
  for (let k = 0; k < count; k++) {
    const cx = k % cols
    const cy = Math.floor(k / cols)
    cells.push({ x: beds.x + cx * cw + 1.5, y: beds.y + cy * ch + 1.5, w: cw - 3, h: ch - 3 })
  }
  return cells
}

export function classroomCell(k: number): Rect {
  const block = byId(`classes${k < 8 ? 0 : 1}`)
  const local = k % 8
  const cols = 4
  const inner: Rect = { x: block.x + 6, y: block.y + HEADER + 4, w: block.w - 12, h: block.h - HEADER - 10 }
  const cw = inner.w / cols
  const ch = inner.h / 2
  return { x: inner.x + (local % cols) * cw + 1.5, y: inner.y + Math.floor(local / cols) * ch + 1.5, w: cw - 3, h: ch - 3 }
}

function diningSeats(): Rect {
  const b = byId('dining')
  return { x: b.x + 8, y: b.y + HEADER + 6, w: b.w - 16, h: b.h - HEADER - 52 }
}
function kitchen(): Rect {
  const b = byId('dining')
  return { x: b.x + 8, y: b.y + b.h - 42, w: b.w - 16, h: 36 }
}
function inner(id: string): Rect {
  const b = byId(id)
  return { x: b.x + 6, y: b.y + HEADER + 4, w: b.w - 12, h: b.h - HEADER - 10 }
}

// -------------------------------------------------------------- timetables

type PlaceKind = 'bed' | 'common' | 'class' | 'dining' | 'field' | 'office' | 'kitchen' | 'clinic' | 'clinicBed' | 'off'
type Stay = [start: number, end: number, place: PlaceKind]

const STUDENT_WEEKDAY: Stay[] = [
  [0, 6.5, 'bed'],
  [6.75, 7.4, 'dining'],
  [7.6, 12, 'class'],
  [12.2, 12.8, 'dining'],
  [13, 15, 'class'],
  [15.25, 17.2, 'field'],
  [17.4, 18.2, 'dining'],
  [18.4, 21.4, 'common'],
  [21.6, 24, 'bed'],
]
const STUDENT_WEEKEND: Stay[] = [
  [0, 7.5, 'bed'],
  [7.75, 8.4, 'dining'],
  [8.6, 12, 'common'],
  [12.2, 12.8, 'dining'],
  [13, 17.2, 'field'],
  [17.4, 18.2, 'dining'],
  [18.4, 21.4, 'common'],
  [21.6, 24, 'bed'],
]
const OFF_DAY: Stay[] = [[0, 24, 'off']]
const TIMETABLES: Record<AgentInfo['role'], [weekday: Stay[], weekend: Stay[]]> = {
  student: [STUDENT_WEEKDAY, STUDENT_WEEKEND],
  teacher: [
    [
      [0, 7, 'off'],
      [7.6, 12, 'class'],
      [12.2, 12.8, 'dining'],
      [13, 15, 'class'],
      [15.2, 16.2, 'office'],
      [16.6, 24, 'off'],
    ],
    OFF_DAY,
  ],
  admin: [
    [
      [0, 7.5, 'off'],
      [7.9, 12, 'office'],
      [12.2, 12.8, 'dining'],
      [13, 16.5, 'office'],
      [16.9, 24, 'off'],
    ],
    OFF_DAY,
  ],
  kitchen: [
    [
      [0, 5.5, 'off'],
      [5.9, 19.5, 'kitchen'],
      [19.9, 24, 'off'],
    ],
    [
      [0, 5.5, 'off'],
      [5.9, 19.5, 'kitchen'],
      [19.9, 24, 'off'],
    ],
  ],
  clinic: [
    [
      [0, 7.5, 'off'],
      [7.9, 17.5, 'clinic'],
      [17.9, 24, 'off'],
    ],
    [
      [0, 7.5, 'off'],
      [7.9, 17.5, 'clinic'],
      [17.9, 24, 'off'],
    ],
  ],
  dormParent: [
    [
      [0, 7, 'common'],
      [7.2, 7.8, 'dining'],
      [8, 12, 'office'],
      [12.2, 12.8, 'dining'],
      [13, 17, 'office'],
      [17.4, 18.2, 'dining'],
      [18.4, 24, 'common'],
    ],
    [
      [0, 7.75, 'common'],
      [7.75, 8.4, 'dining'],
      [8.6, 12, 'common'],
      [12.2, 12.8, 'dining'],
      [13, 17.2, 'common'],
      [17.4, 18.2, 'dining'],
      [18.4, 24, 'common'],
    ],
  ],
}
const ISOLATED: Stay[] = [[0, 24, 'clinicBed']]

// -------------------------------------------------------------- placement

/** Static per-agent anchor positions for each kind of place. */
export interface Placement {
  anchors: Map<PlaceKind, { x: number; y: number }>[]
  /** Per-agent index used to scatter people on the field */
  fieldSeed: Float32Array
}

function hash(a: number, b: number): number {
  let h = (a * 374761393 + b * 668265263) >>> 0
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}

export function buildPlacement(result: Pick<AbmResult, 'agents'>, studentsPerBedroom: number): Placement {
  const agents = result.agents
  const anchors = agents.map(() => new Map<PlaceKind, { x: number; y: number }>())
  // Bedrooms per dorm
  const bedroomsByDorm: number[][] = Array.from({ length: SCHOOL.dorms }, () => [])
  for (const a of agents) if (a.bedroom >= 0 && !bedroomsByDorm[a.dorm].includes(a.bedroom)) bedroomsByDorm[a.dorm].push(a.bedroom)
  const cellsByDorm = bedroomsByDorm.map((rooms, d) => bedroomCells(d, rooms.length))
  const bedMembers = new Map<number, number[]>()
  for (const a of agents) if (a.bedroom >= 0) bedMembers.set(a.bedroom, [...(bedMembers.get(a.bedroom) ?? []), a.id])
  const dormMembers = Array.from({ length: SCHOOL.dorms }, (_, d) => agents.filter((a) => a.dorm === d).map((a) => a.id))
  const classMembers = Array.from({ length: 16 }, (_, k) => agents.filter((a) => a.klass === k).map((a) => a.id))
  const seats = diningSeats()
  const nonKitchen = agents.filter((a) => a.role !== 'kitchen').map((a) => a.id)
  const kitchenStaff = agents.filter((a) => a.role === 'kitchen').map((a) => a.id)
  const officeStaff = agents.filter((a) => a.role === 'teacher' || a.role === 'admin' || a.role === 'dormParent').map((a) => a.id)
  const clinicStaff = agents.filter((a) => a.role === 'clinic').map((a) => a.id)
  const clinicIn = inner('clinic')
  const officeIn = inner('office')
  const staffArea: Rect = { x: clinicIn.x, y: clinicIn.y, w: clinicIn.w * 0.38, h: clinicIn.h }
  const bedArea: Rect = { x: clinicIn.x + clinicIn.w * 0.42, y: clinicIn.y, w: clinicIn.w * 0.58, h: clinicIn.h }

  for (const a of agents) {
    const m = anchors[a.id]
    if (a.bedroom >= 0) {
      const cells = cellsByDorm[a.dorm]
      const cell = cells[bedroomsByDorm[a.dorm].indexOf(a.bedroom)]
      const mem = bedMembers.get(a.bedroom)!
      m.set('bed', gridSlot(cell, mem.indexOf(a.id), Math.max(mem.length, studentsPerBedroom), 2.5))
    }
    if (a.dorm >= 0) {
      const dm = dormMembers[a.dorm]
      const cr = dormInterior(a.dorm).common
      m.set('common', gridSlot({ x: cr.x, y: cr.y + 11, w: cr.w, h: cr.h - 11 }, dm.indexOf(a.id), dm.length, 3))
    }
    if (a.klass >= 0) {
      const cm = classMembers[a.klass]
      const cc = classroomCell(a.klass)
      m.set('class', gridSlot({ x: cc.x, y: cc.y + 9, w: cc.w, h: cc.h - 9 }, cm.indexOf(a.id), cm.length, 3))
    }
    if (a.role === 'kitchen') m.set('kitchen', gridSlot(kitchen(), kitchenStaff.indexOf(a.id), kitchenStaff.length, 4))
    else m.set('dining', gridSlot(seats, nonKitchen.indexOf(a.id), nonKitchen.length, 2))
    if (officeStaff.includes(a.id)) m.set('office', gridSlot(officeIn, officeStaff.indexOf(a.id), officeStaff.length, 3))
    if (a.role === 'clinic') m.set('clinic', gridSlot(staffArea, clinicStaff.indexOf(a.id), clinicStaff.length, 4))
    m.set('clinicBed', gridSlot(bedArea, a.id % 12, 12, 5))
    m.set('off', GATE)
  }
  return { anchors, fieldSeed: Float32Array.from(agents.map((a) => hash(a.id, 17))) }
}

function fieldSpot(id: number, day: number): { x: number; y: number } {
  const f = byId('field')
  const ang = hash(id, day * 3 + 1) * Math.PI * 2
  const rad = Math.sqrt(hash(id, day * 3 + 2)) * 0.86
  return { x: f.x + f.w / 2 + Math.cos(ang) * rad * (f.w / 2 - 10), y: f.y + f.h / 2 + 8 + Math.sin(ang) * rad * (f.h / 2 - 18) }
}

function anchor(pl: Placement, id: number, place: PlaceKind, day: number) {
  if (place === 'field') return fieldSpot(id, day)
  return pl.anchors[id].get(place) ?? GATE
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** Point along an L-shaped route via the central lane, at fraction t. */
function route(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  const p0 = a
  const p1 = { x: a.x, y: LANE_Y }
  const p2 = { x: b.x, y: LANE_Y }
  const p3 = b
  const d1 = Math.abs(p1.y - p0.y)
  const d2 = Math.abs(p2.x - p1.x)
  const d3 = Math.abs(p3.y - p2.y)
  const total = d1 + d2 + d3 || 1
  let s = t * total
  if (s <= d1) return { x: p0.x, y: p0.y + Math.sign(p1.y - p0.y) * s }
  s -= d1
  if (s <= d2) return { x: p1.x + Math.sign(p2.x - p1.x) * s, y: LANE_Y }
  s -= d2
  return { x: p2.x, y: p2.y + Math.sign(p3.y - p2.y) * s }
}

export interface Pose {
  x: number
  y: number
  /** 0 = hidden (off campus), 1 = fully visible */
  alpha: number
}

/**
 * Where agent `id` is at `hour` (0–24) on `day`, given whether they are
 * isolated in the clinic. `home` mode parks everyone at night-time places.
 */
export function poseAt(agent: AgentInfo, pl: Placement, day: number, hour: number, isolated: boolean): Pose {
  const weekday = day % 7 < SCHOOL.weekdaysPerWeek
  const table = isolated ? ISOLATED : TIMETABLES[agent.role][weekday ? 0 : 1]
  for (let i = 0; i < table.length; i++) {
    const [s, e, place] = table[i]
    if (hour >= s && hour < e) {
      const p = anchor(pl, agent.id, place, day)
      return { x: p.x, y: p.y, alpha: place === 'off' ? 0 : 1 }
    }
    const next = table[i + 1]
    if (next && hour >= e && hour < next[0]) {
      const t = ease((hour - e) / (next[0] - e))
      const from = anchor(pl, agent.id, place, day)
      const to = anchor(pl, agent.id, next[2], day)
      const p = route(from, to, t)
      const alpha = place === 'off' ? Math.min(1, t * 4) : next[2] === 'off' ? Math.min(1, (1 - t) * 4) : 1
      return { x: p.x, y: p.y, alpha }
    }
  }
  const last = table[table.length - 1]
  const p = anchor(pl, agent.id, last[2], day)
  return { x: p.x, y: p.y, alpha: last[2] === 'off' ? 0 : 1 }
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
  readonly isolated: Uint8Array

  private result: AbmResult
  private infectiousDays: number

  constructor(result: AbmResult, infectiousDays: number) {
    this.result = result
    this.infectiousDays = infectiousDays
    this.cursor = new Int32Array(result.agents.length)
    this.state = new Uint8Array(result.agents.length)
    this.isolated = new Uint8Array(result.agents.length)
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
      // isolated during the first days of treatment
      let iso = 0
      if (e.to === ST.T && day - e.day < this.infectiousDays) iso = 1
      this.isolated[i] = iso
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
export function drawStatic(g: CanvasRenderingContext2D, theme: Theme, bedroomsPerDorm: number[]): void {
  g.fillStyle = theme.ground
  roundRect(g, 0, 0, W, H, 14)
  g.fill()

  // lanes
  g.strokeStyle = theme.lane
  g.lineCap = 'round'
  g.lineWidth = 9
  g.beginPath()
  g.moveTo(20, LANE_Y)
  g.lineTo(GATE.x, LANE_Y)
  for (const b of BUILDINGS) {
    const cx = b.x + b.w / 2
    const edge = b.y + b.h < LANE_Y ? b.y + b.h : b.y
    g.moveTo(cx, LANE_Y)
    g.lineTo(cx, edge)
  }
  g.stroke()

  for (const b of BUILDINGS) {
    if (b.kind === 'field') {
      g.fillStyle = theme.dark ? 'rgba(98,166,60,0.07)' : 'rgba(75,145,43,0.09)'
      g.strokeStyle = theme.dark ? 'rgba(98,166,60,0.25)' : 'rgba(75,145,43,0.35)'
      g.lineWidth = 1
      g.beginPath()
      g.ellipse(b.x + b.w / 2, b.y + b.h / 2 + 6, b.w / 2 - 4, b.h / 2 - 12, 0, 0, Math.PI * 2)
      g.fill()
      g.stroke()
      label(g, theme, b.label, b.x + b.w / 2, b.y + 6, 'center')
      continue
    }
    g.fillStyle = theme.building
    g.strokeStyle = theme.buildingStroke
    g.lineWidth = 1.2
    roundRect(g, b.x, b.y, b.w, b.h, 8)
    g.fill()
    g.stroke()
    label(g, theme, b.label, b.x + 9, b.y + 6, 'left', true)
  }

  // rooms
  g.strokeStyle = theme.room
  g.lineWidth = 1
  for (let d = 0; d < SCHOOL.dorms; d++) {
    for (const c of bedroomCells(d, bedroomsPerDorm[d] ?? 13)) {
      roundRect(g, c.x, c.y, c.w, c.h, 3)
      g.stroke()
    }
    const { common } = dormInterior(d)
    roundRect(g, common.x, common.y, common.w, common.h, 4)
    g.stroke()
    label(g, theme, 'Common room', common.x + 5, common.y + 3, 'left', false, 9)
  }
  for (let k = 0; k < 16; k++) {
    const c = classroomCell(k)
    roundRect(g, c.x, c.y, c.w, c.h, 3)
    g.stroke()
    label(g, theme, `${Math.floor(k / 4) + 1}${'ABCD'[k % 4]}`, c.x + c.w - 4, c.y + 2, 'right', false, 9)
  }
  const k = kitchen()
  roundRect(g, k.x, k.y, k.w, k.h, 4)
  g.stroke()
  label(g, theme, 'Kitchen', k.x + 5, k.y + k.h - 13, 'left', false, 9)
  const ci = inner('clinic')
  const bedX = ci.x + ci.w * 0.42
  g.beginPath()
  g.moveTo(bedX, ci.y + 2)
  g.lineTo(bedX, ci.y + ci.h - 2)
  g.stroke()
  label(g, theme, 'Isolation', bedX + 4, ci.y + ci.h - 13, 'left', false, 9)

  // gate
  g.fillStyle = theme.label
  label(g, theme, 'Gate', GATE.x - 4, LANE_Y + 9, 'right', false, 9)
}

function label(g: CanvasRenderingContext2D, theme: Theme, text: string, x: number, y: number, align: CanvasTextAlign, strong = false, size = 10.5) {
  g.font = `${strong ? 600 : 500} ${size}px Inter, system-ui, sans-serif`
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

/** Warm window glints along dorm edges at night. */
export function drawWindowLights(g: CanvasRenderingContext2D, theme: Theme, night: number, hour: number) {
  if (night <= 0.05) return
  // lights go out after 23:00
  const lit = hour >= 23 || hour < 5.5 ? 0.25 : 1
  g.fillStyle = withAlpha(theme.windowLight.startsWith('rgba') ? '#ffc878' : theme.windowLight, 0.5 * night * lit)
  for (const b of BUILDINGS) {
    if (b.kind !== 'dorm') continue
    for (let i = 0; i < 9; i++) {
      const y = b.y + HEADER + 10 + i * 20
      g.fillRect(b.x - 2, y, 2, 7)
      g.fillRect(b.x + b.w, y + 6, 2, 7)
    }
  }
}
