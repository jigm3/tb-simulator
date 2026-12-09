import { type AgentEvent, type AgentInfo, className, DORM_NAMES, type Room, ST, type StateCode } from '../model/abm.ts'

export interface StoryStep {
  day: number
  text: string
  /** Short form for the one-line arrow summary */
  short: string
  state: StateCode
}

export interface Story {
  who: string
  steps: StoryStep[]
  /** e.g. "Infected in Dorm B on day 41 → active TB day 230 → diagnosed day 262 → treated" */
  summary: string
  current: StateCode
}

const ROLE_LABEL: Record<AgentInfo['role'], string> = {
  student: 'Student',
  teacher: 'Teacher',
  dormParent: 'Dorm parent',
  kitchen: 'Kitchen staff',
  clinic: 'Clinic nurse',
  admin: 'Office staff',
}

export function describeAgent(a: AgentInfo, rooms: Room[], bedroomRoomIndex?: number): string {
  const role = ROLE_LABEL[a.role]
  if (a.role === 'student') {
    const bed = bedroomRoomIndex !== undefined ? rooms[bedroomRoomIndex]?.label.replace(/^Dorm \w, /, '') : null
    return `${role} · Year ${a.year + 1} · Dorm ${DORM_NAMES[a.dorm]}${bed ? `, ${bed}` : ''} · Class ${className(a.klass)}`
  }
  if (a.role === 'teacher') return `${role} · Class ${className(a.klass)}`
  if (a.role === 'dormParent') return `${role} · Dorm ${DORM_NAMES[a.dorm]}`
  return role
}

/** Short place name for the arrow summary: "Dorm B", "Classroom 2C", "the dining hall". */
function shortPlace(room: Room | undefined): string {
  if (!room) return 'school'
  if (room.kind === 'bedroom' || room.kind === 'common') return room.label.split(',')[0]
  if (room.kind === 'dining') return 'the dining hall'
  if (room.kind === 'clinic') return 'the clinic'
  if (room.kind === 'mixed') return 'school'
  return room.label
}

export function buildStory(a: AgentInfo, events: AgentEvent[], rooms: Room[], uptoDay = Infinity): Story {
  const steps: StoryStep[] = []
  const first = events[0]
  if (first.to === ST.L) steps.push({ day: 0, state: ST.L, text: 'Already carried a dormant (latent) TB infection when the simulation began.', short: 'latent at start' })
  if (first.to === ST.I) steps.push({ day: 0, state: ST.I, text: 'Arrived with active TB that had not yet been diagnosed. This is the case that starts the outbreak.', short: 'arrived with active TB' })

  for (const e of events.slice(1)) {
    if (e.day > uptoDay) break
    const place = e.room !== undefined ? rooms[e.room] : undefined
    switch (e.kind) {
      case 'infected':
        steps.push({ day: e.day, state: ST.E, text: `Breathed in TB bacteria in ${place?.label ?? 'school'} and became infected.`, short: `infected in ${shortPlace(place)} on day ${e.day}` })
        break
      case 'reinfected':
        steps.push({ day: e.day, state: ST.E, text: `Infected again in ${place?.label ?? 'school'}.`, short: `reinfected day ${e.day}` })
        break
      case 'stabilized':
        steps.push({ day: e.day, state: ST.L, text: 'The infection settled into a dormant (late latent) state.', short: `dormant day ${e.day}` })
        break
      case 'active':
        steps.push({ day: e.day, state: ST.I, text: 'Developed active TB and became infectious.', short: `active TB day ${e.day}` })
        break
      case 'relapse':
        steps.push({ day: e.day, state: ST.I, text: 'TB came back (relapse) after treatment.', short: `relapse day ${e.day}` })
        break
      case 'diagnosed':
        steps.push({ day: e.day, state: ST.T, text: 'Diagnosed at the clinic and started treatment, isolated for the first two weeks.', short: `diagnosed day ${e.day}` })
        break
      case 'screened':
        steps.push({ day: e.day, state: ST.T, text: 'Found by a screening campaign and started treatment.', short: `found by screening day ${e.day}` })
        break
      case 'treatment-complete':
        steps.push({ day: e.day, state: ST.R, text: 'Completed six months of treatment.', short: 'treated' })
        break
      case 'treatment-stopped':
        steps.push({ day: e.day, state: ST.R, text: 'Stopped treatment early, which raises the risk of relapse.', short: `stopped treatment day ${e.day}` })
        break
      case 'self-cured':
        steps.push({ day: e.day, state: ST.R, text: 'Recovered without treatment, as a minority of people do.', short: `recovered day ${e.day}` })
        break
      case 'died':
        steps.push({ day: e.day, state: ST.D, text: 'Died of TB.', short: `died day ${e.day}` })
        break
      case 'tpt-started':
        steps.push({ day: e.day, state: e.to, text: 'Offered preventive treatment as a contact of a diagnosed case.', short: `preventive treatment day ${e.day}` })
        break
      case 'tpt-cleared':
        steps.push({ day: e.day, state: ST.R, text: 'Preventive treatment as a contact cleared the latent infection.', short: `cleared by preventive treatment day ${e.day}` })
        break
      default:
        break
    }
  }

  let current = first.to
  for (const e of events) if (e.day <= uptoDay) current = e.to
  const summary = steps.length
    ? capitalise(steps.map((s) => s.short).join(' → '))
    : 'Never infected so far.'
  const bedroomRoom = rooms.findIndex((r) => r.kind === 'bedroom')
  return {
    who: describeAgent(a, rooms, a.bedroom >= 0 ? bedroomRoom + a.bedroom : undefined),
    steps,
    summary,
    current,
  }
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
