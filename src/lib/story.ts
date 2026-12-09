import { type AgentEvent, type AgentInfo, type Room, ST, type StateCode } from '../model/abm.ts'
import { buildTown, HOODS, WORKPLACES } from '../model/setting.ts'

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
  /** e.g. "Infected in their home on day 41 → active TB day 230 → diagnosed day 262 → treated" */
  summary: string
  current: StateCode
}

/** One line about who someone is: job, neighbourhood, household, and their access to care. */
export function describeAgent(a: AgentInfo): string {
  const job =
    a.role === 'worker'
      ? `Works at the ${WORKPLACES[a.workplace].toLowerCase()}`
      : a.role === 'trader'
        ? 'Market trader'
        : a.role === 'farmer'
          ? 'Farmer'
          : a.role === 'clinic'
            ? 'Clinic nurse'
            : 'Mostly at home'
  const hood = HOODS[a.hood]
  const size = buildTown().households[a.household]?.size ?? 1
  const home = size === 1 ? 'lives alone' : `household of ${size}`
  const parts = [job, `${hood.name}, ${hood.distanceKm} km from the clinic`, home]
  if (a.costBurden) parts.push('TB would cost a fifth of household income or more')
  return parts.join(' · ')
}

/** Short place name for the arrow summary: "their home", "the sawmill", "the market". */
function shortPlace(room: Room | undefined): string {
  if (!room || room.kind === 'mixed') return 'town'
  if (room.kind === 'home') return 'their home'
  return room.label
}

export function buildStory(a: AgentInfo, events: AgentEvent[], rooms: Room[], uptoDay = Infinity): Story {
  const steps: StoryStep[] = []
  const first = events[0]
  if (first.to === ST.L) steps.push({ day: 0, state: ST.L, text: 'Already carried a dormant (latent) TB infection when the simulation began.', short: 'latent at start' })
  if (first.to === ST.I) steps.push({ day: 0, state: ST.I, text: 'Already had active TB that had not been diagnosed when the simulation began.', short: 'had undiagnosed TB at the start' })

  for (const e of events.slice(1)) {
    if (e.day > uptoDay) break
    const place = e.room !== undefined ? rooms[e.room] : undefined
    switch (e.kind) {
      case 'infected':
        steps.push({ day: e.day, state: ST.E, text: `Breathed in TB bacteria in ${placeLong(place)} and became infected.`, short: `infected in ${shortPlace(place)} on day ${e.day}` })
        break
      case 'reinfected':
        steps.push({ day: e.day, state: ST.E, text: `Infected again in ${placeLong(place)}.`, short: `reinfected day ${e.day}` })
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
        steps.push({ day: e.day, state: ST.T, text: 'Diagnosed at the clinic and started treatment, staying home for the first two weeks while still infectious.', short: `diagnosed day ${e.day}` })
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
  return {
    who: describeAgent(a),
    steps,
    summary,
    current,
  }
}

/** Full place name for the step list: "their home in Riverside", "the sawmill". */
function placeLong(room: Room | undefined): string {
  if (!room || room.kind === 'mixed') return 'town'
  if (room.kind === 'home') return `their home (${room.label.replace(/^Home \d+ in /, '')})`
  return room.label
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}
