import { type Controls, DEFAULT_CONTROLS } from '../model/controls.ts'

export interface TourStop {
  title: string
  /** What to look at; plain language, no numbers that depend on the run */
  body: string
  /** What the plan is set to at this stop */
  plan: Controls
  /** Where the timeline jumps to (days) */
  day: number
}

/** Three preset scenarios, each set on the same run so the differences come from the plan. */
export const TOUR: TourStop[] = [
  {
    title: 'No extra measures',
    body:
      'One student arrives with TB that has not been diagnosed. Ordinary care-seeking takes about three months on average, and dorm windows stay shut at night. Watch the bedrooms at night: that is where most infections happen, because people share the same air for hours.',
    plan: DEFAULT_CONTROLS,
    day: 0,
  },
  {
    title: 'Find cases sooner',
    body:
      'Chest X-ray screening of the whole school every 3 months, faster diagnosis (30 days), and preventive treatment offered to roommates and classmates of each case. Infectious people spend less time sharing air, and the people they did infect are protected before they fall ill.',
    plan: {
      ...DEFAULT_CONTROLS,
      screeningEnabled: true,
      screeningMethod: 'cxr',
      screeningIntervalDays: 90,
      diagnosisDelayDays: 30,
      tptEnabled: true,
    },
    day: 0,
  },
  {
    title: 'Fresher air, more space',
    body:
      'Nothing about diagnosis changes. Windows are open on most nights and bedrooms hold 4 students instead of 8. The same infectious person now shares less air with fewer people. Room sizes and window habits here are assumptions, so treat the size of this effect with care.',
    plan: { ...DEFAULT_CONTROLS, nightWindowsOpenShare: 0.8, studentsPerBedroom: 4 },
    day: 0,
  },
]
