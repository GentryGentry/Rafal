import type { IsoDate } from './types'

const DAY = 24 * 60 * 60 * 1000

/** Lokalt datum som YYYY-MM-DD (inte UTC, annars blir det fel dag sent på kvällen). */
export function toIsoDate(d: Date): IsoDate {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function addDays(d: Date, days: number): Date {
  const copy = new Date(d)
  copy.setDate(copy.getDate() + days)
  return copy
}

function startOfDay(d: Date): number {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime()
}

export function parseIsoDate(iso: IsoDate): Date {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Sant bara för datum som finns, så "2026-02-31" avvisas. */
export function isIsoDate(v: unknown): v is IsoDate {
  return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && toIsoDate(parseIsoDate(v)) === v
}

/** Hur många dagar innan ett datum som en påminnelse ska börja synas. */
export const REMINDER_LEAD_DAYS = 14

export type DueState = 'overdue' | 'due-soon' | 'planned'

export function dueState(iso: IsoDate, now: Date = new Date()): DueState {
  const d = daysUntil(iso, now)
  if (d < 0) return 'overdue'
  return d <= REMINDER_LEAD_DAYS ? 'due-soon' : 'planned'
}

/** Antal hela dagar från idag till datumet. Negativt = passerat. */
export function daysUntil(iso: IsoDate, now: Date = new Date()): number {
  return Math.round((startOfDay(parseIsoDate(iso)) - startOfDay(now)) / DAY)
}

export function formatLongDate(d: Date): string {
  return d.toLocaleDateString('sv-SE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}

export function formatShortDate(iso: IsoDate): string {
  return parseIsoDate(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short' })
}

/** Med årtal, för historik som sträcker sig över läsår. */
export function formatFullDate(iso: IsoDate): string {
  return parseIsoDate(iso).toLocaleDateString('sv-SE', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** "Idag", "Igår", "3 dagar sedan" eller kort datum. */
export function formatRelative(isoTimestamp: string, now: Date = new Date()): string {
  const diff = -daysUntil(isoTimestamp, now)
  if (diff <= 0) return 'Idag'
  if (diff === 1) return 'Igår'
  if (diff < 7) return `${diff} dagar sedan`
  return formatShortDate(isoTimestamp)
}

export function formatDue(iso: IsoDate, now: Date = new Date()): string {
  const d = daysUntil(iso, now)
  if (d < -1) return `${-d} dagar försenad`
  if (d === -1) return '1 dag försenad'
  if (d === 0) return 'Idag'
  if (d === 1) return 'Imorgon'
  if (d < 14) return `Om ${d} dagar`
  return formatShortDate(iso)
}
