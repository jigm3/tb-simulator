import type { Controls } from './controls.ts'
import type { ParamValues } from './params.ts'

/**
 * The illustrative boarding school. These numbers describe the setting, not the
 * disease; they are invented for illustration (see DECISIONS.md), and the
 * disease parameters that act on them all come from params.ts.
 */
export const SCHOOL = {
  dorms: 4,
  studentsPerDorm: 100,
  yearGroups: 4,
  classesPerYear: 4,
  /** 4 year groups × 4 classes × 25 = 400 students */
  classSize: 25,
  staff: { teachers: 16, dormParents: 4, kitchen: 8, clinic: 4, admin: 8 },
  hours: {
    /** Bedroom, 22:00–07:00 */
    night: 9,
    /** Dorm common room, evenings on weekdays */
    commonWeekday: 2,
    /** Dorm common room on weekend days */
    commonWeekend: 6,
    /** Classroom, weekdays */
    classes: 6,
    /** Three 30-minute meals in the dining hall, one sitting per year group */
    meals: 1.5,
    /** Clinic staff time in the isolation room per day */
    clinicVisit: 2,
  },
  weekdaysPerWeek: 5,
} as const

export const N_STUDENTS = SCHOOL.dorms * SCHOOL.studentsPerDorm
export const N_STAFF =
  SCHOOL.staff.teachers + SCHOOL.staff.dormParents + SCHOOL.staff.kitchen + SCHOOL.staff.clinic + SCHOOL.staff.admin
export const N_TOTAL = N_STUDENTS + N_STAFF

/**
 * Time-averaged 1/ACH for a room whose windows are open a given share of the
 * time. Wells-Riley exposure is proportional to 1/Q, so this is the right average.
 */
export function inverseAch(p: ParamValues, openShare: number): number {
  return openShare / p.achWindowsOpen + (1 - openShare) / p.achWindowsClosed
}

/**
 * Daily infection hazard that one untreated case of average infectiousness
 * gives to one person sharing air in a room: q·p·h / (ACH·V).
 */
export function roomHazard(p: ParamValues, hours: number, volume: number, invAch: number): number {
  return (p.quantaPerHour * p.breathingRate * hours * invAch) / volume
}

/**
 * Transmission coefficient β (per day) for the homogeneous ODE: the expected
 * number of effective exposures one infectious student generates per day,
 * summed over every room they share, averaged over the week. In the ODE the
 * force of infection is λ = β · I_eff / N.
 */
export function betaFromSetting(p: ParamValues, c: Controls): number {
  const h = SCHOOL.hours
  const weekdayShare = SCHOOL.weekdaysPerWeek / 7
  const dayInv = inverseAch(p, p.dayWindowsOpenShare)
  const nightInv = inverseAch(p, c.nightWindowsOpenShare)
  const commonHours = weekdayShare * h.commonWeekday + (1 - weekdayShare) * h.commonWeekend

  const bedroom = (c.studentsPerBedroom - 1) * roomHazard(p, h.night, p.bedroomVolume, nightInv)
  const common = SCHOOL.studentsPerDorm * roomHazard(p, commonHours, p.commonRoomVolume, dayInv)
  const classroom = SCHOOL.classSize * weekdayShare * roomHazard(p, h.classes, p.classroomVolume, dayInv)
  const sitting = N_STUDENTS / SCHOOL.yearGroups
  const dining = sitting * roomHazard(p, h.meals, p.diningVolume, dayInv)
  return bedroom + common + classroom + dining
}
