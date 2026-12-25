import { addDays, parseIsoDate, toIsoDate } from './dates'
import type { IsoDate } from './types'

export type CalendarWeek = { number: number; days: IsoDate[] }

/** ISO-vecka, som i svenska almanackor: veckan tillhör det år där torsdagen ligger. */
export function weekNumber(iso: IsoDate): number {
  const date = parseIsoDate(iso)
  const thursday = addDays(date, 3 - ((date.getDay() + 6) % 7))
  const firstOfYear = new Date(thursday.getFullYear(), 0, 1)
  // Avrundningen tar hand om dygn på 23 och 25 timmar vid tidsomställningen.
  const dayOfYear = Math.round((thursday.getTime() - firstOfYear.getTime()) / 86_400_000)
  return Math.floor(dayOfYear / 7) + 1
}

/** Månadens veckor från måndag till söndag, med dagarna runt om så att varje vecka är hel. */
export function monthWeeks(month: IsoDate): CalendarWeek[] {
  const first = parseIsoDate(startOfMonth(month))
  const last = new Date(first.getFullYear(), first.getMonth() + 1, 0)
  const weeks: CalendarWeek[] = []
  for (let monday = addDays(first, -((first.getDay() + 6) % 7)); monday <= last; monday = addDays(monday, 7)) {
    const days = Array.from({ length: 7 }, (_, n) => toIsoDate(addDays(monday, n)))
    weeks.push({ number: weekNumber(days[0]), days })
  }
  return weeks
}

export function startOfMonth(iso: IsoDate): IsoDate {
  return `${iso.slice(0, 7)}-01`
}

export function shiftMonth(month: IsoDate, by: number): IsoDate {
  const d = parseIsoDate(startOfMonth(month))
  return toIsoDate(new Date(d.getFullYear(), d.getMonth() + by, 1))
}
