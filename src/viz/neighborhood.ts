/**
 * Neighborhood map geometry, daily movement and canvas drawing. Pure functions plus a
 * small renderer; React only owns the canvas element.
 *
 * The neighborhood is illustrative and unnamed. Movement follows each person's
 * timetable, so who shares which room matches the transmission model, but exact
 * positions are decorative. Commuters leave the map on the subway in the morning and
 * come back in the evening. The buildings across the expressway are drawn close, but
 * they are a long bus ride from the chest center.
 */
import { type AbmResult, type AgentInfo, ST, type StateCode } from '../model/abm.ts'
import { BUILDINGS, buildNeighborhood, CLOSURE_EXTRA_MINUTES, DORM_BEDS, isWeekday, minutesToCare, WORKPLACES } from '../model/setting.ts'

export const W = 1000
export const H = 680
/** The street that runs under the subway line; everyone walks along it. */
export const ROAD_Y = 236
/** The subway line and its station. */
export const SUBWAY = { y0: 204, y1: 226, station: { x: 236, y: 198, w: 112, h: 34 } }
/** The expressway separating the far buildings. */
export const EXPRESSWAY = { x0: 708, x1: 748 }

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
  kind: 'building' | 'shelter' | 'work' | 'clinic'
}

/** Buildings and the shelter, in BUILDINGS order. */
export const BUILDING_RECTS: Rect[] = [
  { x: 160, y: 16, w: 170, h: 180 }, // 1
  { x: 342, y: 16, w: 170, h: 180 }, // 2
  { x: 524, y: 16, w: 172, h: 180 }, // 3
  { x: 160, y: 246, w: 170, h: 176 }, // 4
  { x: 342, y: 246, w: 170, h: 176 }, // 5
  { x: 524, y: 246, w: 172, h: 176 }, // 6
  { x: 530, y: 434, w: 166, h: 112 }, // 7
  { x: 530, y: 556, w: 166, h: 112 }, // 8
  { x: 760, y: 16, w: 224, h: 200 }, // 9
  { x: 760, y: 244, w: 224, h: 200 }, // 10
  { x: 760, y: 468, w: 224, h: 200 }, // 11
  { x: 16, y: 434, w: 186, h: 234 }, // shelter
]

/** Local workplaces, in WORKPLACES order. */
const WORK_RECTS: Rect[] = [
  { x: 214, y: 434, w: 150, h: 112 }, // Warehouse
  { x: 374, y: 434, w: 144, h: 112 }, // Restaurant
  { x: 214, y: 556, w: 150, h: 112 }, // Supermarket
  { x: 374, y: 556, w: 144, h: 112 }, // Office building
  { x: 16, y: 246, w: 132, h: 176 }, // Garage
]

const CLINIC_RECT: Rect = { x: 16, y: 16, w: 132, h: 180 }

export const PLACES: Place[] = [
  ...BUILDINGS.map((b, i) => ({
    id: b.area === 'shelter' ? 'shelter' : `b${i}`,
    kind: b.area === 'shelter' ? ('shelter' as const) : ('building' as const),
    label: b.area === 'shelter' ? 'Shelter' : b.name,
    sub: `${b.minutesToChestCenter} min to the chest center`,
    ...BUILDING_RECTS[i],
  })),
  ...WORKPLACES.map((name, i) => ({ id: `work${i}`, kind: 'work' as const, label: name, ...WORK_RECTS[i] })),
  { id: 'clinic', kind: 'clinic', label: 'Chest center', sub: 'NYC Health clinic', ...CLINIC_RECT },
]

const HEADER = 30
export const byId = (id: string) => PLACES.find((b) => b.id === id)!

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

export function inner(r: Rect, header = HEADER): Rect {
  return { x: r.x + 6, y: r.y + header, w: r.w - 12, h: r.h - header - 6 }
}

// -------------------------------------------------------------- apartments and rooms

/** The shelter: dormitory rooms on top, the day room below. */
export function shelterAreas(): { dorms: Rect; dayRoom: Rect } {
  const s = inner(BUILDING_RECTS[BUILDINGS.length - 1])
  const dh = s.h * 0.55
  return { dorms: { ...s, h: dh }, dayRoom: { x: s.x, y: s.y + dh + 6, w: s.w, h: s.h - dh - 6 } }
}

let unitCache: Rect[] | null = null

/** One small cell per household (apartment or dormitory room), laid out inside its building. */
export function unitRects(): Rect[] {
  if (unitCache) return unitCache
  const nb = buildNeighborhood()
  const out: Rect[] = new Array(nb.households.length)
  BUILDINGS.forEach((b, bi) => {
    const list = nb.households.filter((h) => h.building === bi)
    const area = b.area === 'shelter' ? shelterAreas().dorms : inner(BUILDING_RECTS[bi])
    const n = list.length
    const cols = Math.max(1, Math.ceil(Math.sqrt((n * area.w) / area.h)))
    const rows = Math.ceil(n / cols)
    const cw = area.w / cols
    const ch = area.h / rows
    list.forEach((h, k) => {
      const cx = k % cols
      const cy = Math.floor(k / cols)
      out[h.id] = { x: area.x + cx * cw + 1, y: area.y + cy * ch + 1, w: cw - 2, h: ch - 2 }
    })
  })
  unitCache = out
  return out
}

/** Consulting room (staff) and waiting area (patients) inside the chest center. */
export function clinicAreas(): { staff: Rect; patients: Rect } {
  const c = inner(CLINIC_RECT, 36)
  return {
    staff: { x: c.x, y: c.y, w: c.w, h: c.h * 0.42 },
    patients: { x: c.x, y: c.y + c.h * 0.5, w: c.w, h: c.h * 0.5 },
  }
}

// -------------------------------------------------------------- timetables

export type PlaceKind = 'home' | 'work' | 'away' | 'station' | 'dayRoom' | 'staffRoom' | 'clinic' | 'visit'
type Stay = [start: number, end: number, place: PlaceKind]

const HOME_DAY: Stay[] = [[0, 24, 'home']]

/**
 * One person's day, following the same rules as the transmission model: local
 * workers at work on weekdays, commuters away on the subway, shelter residents in
 * the day room, staff at the shelter and the chest center on weekdays, and people
 * early on treatment at home all day. On the day someone is diagnosed they visit the
 * chest center (or leave the map for the next one when it is closed).
 */
export function dayPlan(
  agent: Pick<AgentInfo, 'role' | 'sheltered'>,
  day: number,
  opts: { atHome?: boolean; diagnosedToday?: boolean; chestCenterOpen?: boolean } = {},
): Stay[] {
  if (opts.diagnosedToday) {
    if (opts.chestCenterOpen ?? true)
      return [
        [0, 8.6, 'home'],
        [9.4, 11.2, 'visit'],
        [12, 24, 'home'],
      ]
    // The next chest center is off the map, by subway
    return [
      [0, 8.2, 'home'],
      [8.6, 8.8, 'station'],
      [9.1, 12.4, 'away'],
      [12.7, 12.9, 'station'],
      [13.3, 24, 'home'],
    ]
  }
  if (opts.atHome) return HOME_DAY
  const weekday = isWeekday(day)
  const plan: Stay[] = []
  const add = (s: number, e: number, p: PlaceKind) => plan.push([s, e, p])
  if (agent.role === 'clinic' && weekday) {
    add(0, 7.2, 'home')
    add(7.8, 17, 'clinic')
    add(17.6, 24, 'home')
  } else if (agent.role === 'shelterStaff' && weekday) {
    add(0, 7.2, 'home')
    add(7.8, 16, 'staffRoom')
    add(16.6, 24, 'home')
  } else if (agent.role === 'worker' && weekday) {
    add(0, 6.8, 'home')
    add(7.5, 15.5, 'work')
    add(16.2, 24, 'home')
  } else if (agent.role === 'commuter' && weekday) {
    add(0, 6.6, 'home')
    add(7, 7.2, 'station')
    add(7.5, 17.6, 'away')
    add(17.9, 18.1, 'station')
    add(18.5, 24, 'home')
  } else if (agent.sheltered) {
    add(0, 7.5, 'home')
    add(8, 20, 'dayRoom')
    add(20.5, 24, 'home')
  } else {
    add(0, 24, 'home')
  }
  return plan
}

// -------------------------------------------------------------- placement

/** Static per-agent anchor positions for each kind of place. */
export interface Placement {
  anchors: Map<PlaceKind, { x: number; y: number }>[]
}

/** Where people leave the map: the subway heads west, out of the neighborhood. */
export const EXIT = { x: 2, y: (SUBWAY.y0 + SUBWAY.y1) / 2 }

export function buildPlacement(result: Pick<AbmResult, 'agents'>): Placement {
  const agents = result.agents
  const nb = buildNeighborhood()
  const units = unitRects()
  const anchors = agents.map(() => new Map<PlaceKind, { x: number; y: number }>())
  const { staff, patients } = clinicAreas()
  const { dayRoom } = shelterAreas()
  const st = SUBWAY.station
  const clinicStaff = agents.filter((a) => a.role === 'clinic').map((a) => a.id)
  const shelterStaff = agents.filter((a) => a.role === 'shelterStaff').map((a) => a.id)
  const dayPeople = agents.filter((a) => a.sheltered && a.role === 'home').map((a) => a.id)
  const commuters = agents.filter((a) => a.role === 'commuter').map((a) => a.id)
  const workMembers = WORKPLACES.map((_, w) => agents.filter((a) => a.workplace === w).map((a) => a.id))
  const staffStrip: Rect = { x: dayRoom.x, y: dayRoom.y + dayRoom.h - 16, w: dayRoom.w, h: 14 }
  // the top 12 px hold the "Day room" label
  const dayFloor: Rect = { ...dayRoom, y: dayRoom.y + 12, h: dayRoom.h - 30 }
  for (const a of agents) {
    const m = anchors[a.id]
    const hh = nb.households[a.household]
    m.set('home', gridSlot(units[a.household], hh.members.indexOf(a.id), Math.max(hh.members.length, hh.kind === 'dorm' ? DORM_BEDS : 2), 1.5))
    if (a.workplace >= 0) {
      const mem = workMembers[a.workplace]
      m.set('work', gridSlot(inner(WORK_RECTS[a.workplace], HEADER - 6), mem.indexOf(a.id), mem.length, 3))
    }
    if (a.role === 'commuter') m.set('station', gridSlot({ x: st.x + 4, y: st.y + 16, w: st.w - 8, h: st.h - 18 }, commuters.indexOf(a.id) % 40, 40, 1))
    if (a.role === 'clinic') m.set('clinic', gridSlot(staff, clinicStaff.indexOf(a.id), clinicStaff.length, 4))
    if (a.role === 'shelterStaff') m.set('staffRoom', gridSlot(staffStrip, shelterStaff.indexOf(a.id), shelterStaff.length, 2))
    if (a.sheltered && a.role === 'home') m.set('dayRoom', gridSlot(dayFloor, dayPeople.indexOf(a.id), dayPeople.length, 3))
    m.set('visit', gridSlot(patients, a.id % 8, 8, 5))
    m.set('away', EXIT)
  }
  return { anchors }
}

function anchor(pl: Placement, id: number, place: PlaceKind) {
  return pl.anchors[id].get(place) ?? pl.anchors[id].get('home')!
}

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

/** Point along an L-shaped route via the street under the subway line, at fraction t. */
function route(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  const p1 = { x: a.x, y: ROAD_Y }
  const p2 = { x: b.x, y: ROAD_Y }
  const d1 = Math.abs(p1.y - a.y)
  const d2 = Math.abs(p2.x - p1.x)
  const d3 = Math.abs(b.y - p2.y)
  const total = d1 + d2 + d3 || 1
  let s = t * total
  if (s <= d1) return { x: a.x, y: a.y + Math.sign(p1.y - a.y) * s }
  s -= d1
  if (s <= d2) return { x: p1.x + Math.sign(p2.x - p1.x) * s, y: ROAD_Y }
  s -= d2
  return { x: p2.x, y: p2.y + Math.sign(b.y - p2.y) * s }
}

/** Along the subway line, from the station westward off the map (and back). */
function ride(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: EXIT.y }
}

export interface Pose {
  x: number
  y: number
  /** 0 = off the map (at work elsewhere, or at another chest center), 1 = visible */
  alpha: number
}

/**
 * Where an agent is at `hour` (0–24) on `day`. `atHome` keeps people early on
 * treatment at home; `diagnosedToday` sends them to the chest center in the morning.
 */
export function poseAt(
  agent: AgentInfo,
  pl: Placement,
  day: number,
  hour: number,
  atHome: boolean,
  diagnosedToday = false,
  chestCenterOpen = true,
): Pose {
  const table = dayPlan(agent, day, { atHome, diagnosedToday, chestCenterOpen })
  for (let i = 0; i < table.length; i++) {
    const [s, e, place] = table[i]
    if (hour >= s && hour < e) {
      const p = anchor(pl, agent.id, place)
      return { x: p.x, y: p.y, alpha: place === 'away' ? 0 : 1 }
    }
    const next = table[i + 1]
    if (next && hour >= e && hour < next[0]) {
      const t = ease((hour - e) / (next[0] - e))
      const from = anchor(pl, agent.id, place)
      const to = anchor(pl, agent.id, next[2])
      if (place === 'away' || next[2] === 'away') {
        // Leaving or arriving by subway: fade near the edge of the map
        const p = ride(from, to, t)
        const fade = next[2] === 'away' ? 1 - t : t
        return { x: p.x, y: p.y, alpha: Math.min(1, fade * 3) }
      }
      const p = route(from, to, t)
      return { x: p.x, y: p.y, alpha: 1 }
    }
  }
  const last = table[table.length - 1]
  const p = anchor(pl, agent.id, last[2])
  return { x: p.x, y: p.y, alpha: last[2] === 'away' ? 0 : 1 }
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
  /** Started treatment today (visits the chest center) */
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
      this.diagnosedToday[i] = treated && e.day === day && (e.kind === 'diagnosed' || e.kind === 'traced') ? 1 : 0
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
  /** The subway line and station outline */
  subway: string
  states: Record<StateCode, string>
  dark: boolean
  /** Font stack for map labels */
  font: string
  /** Multiplier for the map's corner radii (1 = default, 0 = square) */
  corner: number
  /** Multiplier for the map's label sizes (1 = default) */
  labelScale: number
}

function cornerScale(raw: string): number {
  const c = Number.parseFloat(raw)
  return Number.isFinite(c) && c >= 0 ? c : 1
}

export function readTheme(el: Element): Theme {
  const cs = getComputedStyle(el)
  const v = (n: string, f: string) => cs.getPropertyValue(n).trim() || f
  const dark = (document.documentElement.dataset.theme ?? 'dark') !== 'light'
  return {
    bg: v('--map-bg', v('--surface', '#0f1724')),
    ground: v('--map-ground', dark ? '#111b2c' : '#eef2f0'),
    lane: v('--map-lane', dark ? '#1c2a40' : '#dde4ea'),
    building: v('--map-building', dark ? '#14203a' : '#ffffff'),
    buildingStroke: v('--map-building-stroke', v('--border-strong', '#31435f')),
    room: v('--map-room', dark ? 'rgba(148,170,210,0.13)' : 'rgba(60,80,120,0.12)'),
    label: v('--map-label', v('--text-3', '#7d8ca3')),
    labelStrong: v('--map-label-strong', v('--text-2', '#a9b6c8')),
    night: v('--map-night', dark ? 'rgba(4,8,24,0.5)' : 'rgba(25,40,85,0.22)'),
    windowLight: v('--map-window', dark ? 'rgba(255,200,120,0.55)' : 'rgba(240,170,60,0.55)'),
    subway: v('--map-subway', dark ? '#8a9ec4' : '#5b6f95'),
    states: {
      0: v('--c-s', '#7a90b8'),
      1: v('--c-l', '#b6790f'),
      2: v('--c-l', '#b6790f'),
      3: v('--c-i', '#d03d69'),
      4: v('--c-t', '#228fad'),
      5: v('--c-r', '#62b366'),
      6: v('--c-d', '#5b6576'),
    },
    dark,
    font: v('--map-font', v('--font-ui', 'Inter, system-ui, sans-serif')),
    corner: cornerScale(v('--map-corner', '1')),
    labelScale: Math.min(1.3, Math.max(0.8, cornerScale(v('--map-label-scale', '1')) || 1)),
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



/** Draws the static map (streets, subway, expressway, buildings, rooms, labels) in virtual units. */
export function drawStatic(g: CanvasRenderingContext2D, theme: Theme, chestCenterOpen = true): void {
  g.fillStyle = theme.ground
  roundRect(g, 0, 0, W, H, 14 * theme.corner)
  g.fill()

  // Expressway: a wide band with lane markings, crossed by one overpass at the main street
  g.fillStyle = theme.lane
  g.fillRect(EXPRESSWAY.x0, 0, EXPRESSWAY.x1 - EXPRESSWAY.x0, H)
  g.strokeStyle = theme.ground
  g.lineWidth = 1.5
  g.setLineDash([10, 9])
  g.beginPath()
  const mx = (EXPRESSWAY.x0 + EXPRESSWAY.x1) / 2
  g.moveTo(mx, 6)
  g.lineTo(mx, H - 6)
  g.stroke()
  g.setLineDash([])
  g.save()
  g.translate(mx + 4, H - 120)
  g.rotate(-Math.PI / 2)
  label(g, theme, 'Expressway', 0, -10, 'left', true, 10)
  g.restore()

  // Main street under the subway line, with spurs to every place
  g.strokeStyle = theme.lane
  g.lineCap = 'round'
  g.lineWidth = 8
  g.beginPath()
  g.moveTo(10, ROAD_Y)
  g.lineTo(W - 10, ROAD_Y)
  for (const b of PLACES) {
    const cx = b.x + b.w / 2
    const edge = b.y + b.h < ROAD_Y ? b.y + b.h : b.y
    g.moveTo(cx, ROAD_Y)
    g.lineTo(cx, edge)
  }
  g.stroke()

  // Subway line and station
  g.strokeStyle = theme.subway
  g.lineWidth = 4
  g.beginPath()
  g.moveTo(0, EXIT.y)
  g.lineTo(EXPRESSWAY.x0 - 6, EXIT.y)
  g.stroke()
  g.lineWidth = 1
  for (let x = 6; x < EXPRESSWAY.x0 - 6; x += 9) {
    g.beginPath()
    g.moveTo(x, EXIT.y - 4)
    g.lineTo(x, EXIT.y + 4)
    g.stroke()
  }
  const st = SUBWAY.station
  g.fillStyle = theme.building
  g.strokeStyle = theme.subway
  g.lineWidth = 1.4
  roundRect(g, st.x, st.y, st.w, st.h, 6 * theme.corner)
  g.fill()
  g.stroke()
  label(g, theme, 'Subway station', st.x + 8, st.y + 3, 'left', true, 9.5)
  label(g, theme, 'to jobs across the city', 6, EXIT.y + 7, 'left', false, 8.5)

  // Places
  for (const b of PLACES) {
    const closed = b.kind === 'clinic' && !chestCenterOpen
    g.fillStyle = theme.building
    g.strokeStyle = b.kind === 'shelter' || b.kind === 'clinic' ? theme.labelStrong : theme.buildingStroke
    g.lineWidth = b.kind === 'shelter' || b.kind === 'clinic' ? 1.6 : 1.2
    if (closed) g.setLineDash([5, 4])
    roundRect(g, b.x, b.y, b.w, b.h, 8 * theme.corner)
    g.fill()
    g.stroke()
    g.setLineDash([])
    label(g, theme, b.label, b.x + 9, b.y + 6, 'left', true)
    const bi = b.kind === 'building' || b.kind === 'shelter' ? BUILDING_RECTS.findIndex((r) => r.x === b.x && r.y === b.y) : -1
    const sub = bi >= 0 ? `${minutesToCare(BUILDINGS[bi], chestCenterOpen)} min to a chest center` : b.sub
    if (sub) label(g, theme, closed ? 'Closed in this plan' : sub, b.x + 9, b.y + 19, 'left', false, 9)
  }

  // Chest center: a cross, staff and patient areas
  const clinic = byId('clinic')
  g.fillStyle = chestCenterOpen ? theme.states[ST.T] : theme.label
  const cx = clinic.x + clinic.w - 16
  const cy = clinic.y + 13
  g.fillRect(cx - 6, cy - 2, 12, 4)
  g.fillRect(cx - 2, cy - 6, 4, 12)
  const { staff, patients } = clinicAreas()
  g.strokeStyle = theme.room
  g.lineWidth = 1
  for (const r of [staff, patients]) {
    roundRect(g, r.x, r.y, r.w, r.h, 4 * theme.corner)
    g.stroke()
  }
  label(g, theme, 'Staff', staff.x + 4, staff.y + staff.h - 13, 'left', false, 9)
  label(g, theme, 'Patients', patients.x + 4, patients.y + patients.h - 13, 'left', false, 9)
  if (!chestCenterOpen) {
    label(g, theme, 'Next chest center:', clinic.x + 8, clinic.y + 44, 'left', true, 9.5)
    label(g, theme, `${CLOSURE_EXTRA_MINUTES} more minutes`, clinic.x + 8, clinic.y + 58, 'left', false, 9)
    label(g, theme, 'by subway', clinic.x + 8, clinic.y + 70, 'left', false, 9)
  }

  // Shelter: dormitory rooms and the day room
  const { dayRoom } = shelterAreas()
  g.strokeStyle = theme.room
  roundRect(g, dayRoom.x, dayRoom.y, dayRoom.w, dayRoom.h, 4 * theme.corner)
  g.stroke()
  label(g, theme, 'Day room', dayRoom.x + 6, dayRoom.y + 3, 'left', false, 9)

  // Far side of the expressway

  // Not a real place
  label(g, theme, 'Illustrative neighborhood · not to scale', W - 12, H - 13, 'right', false, 9, true)

  // Apartments and dormitory rooms
  g.fillStyle = theme.building
  g.strokeStyle = theme.room
  g.lineWidth = 1
  for (const r of unitRects()) {
    roundRect(g, r.x, r.y, r.w, r.h, 2 * theme.corner)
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
  g.font = `${italic ? 'italic ' : ''}${strong ? 600 : 500} ${size * theme.labelScale}px ${theme.font}`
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

/** A lit window in many apartments at night; most go out late at night. */
export function drawWindowLights(g: CanvasRenderingContext2D, theme: Theme, night: number, hour: number) {
  if (night <= 0.05) return
  const late = hour >= 23 || hour < 5.5
  g.globalAlpha = night
  g.fillStyle = theme.windowLight
  unitRects().forEach((r, i) => {
    if (late ? i % 5 !== 0 : i % 2 !== 0) return
    g.fillRect(r.x + r.w - 4, r.y + 1.5, 2.5, 2.5)
  })
  g.globalAlpha = 1
}
