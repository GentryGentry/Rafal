import type { Goal, GoalMetric, Measurement, Student } from './types'

/** Under tre mättillfällen går det inte att skilja utveckling från dagsform. */
export const MIN_POINTS_FOR_TREND = 3

/** Elev A–Z, därefter Elev 27 och uppåt. Hoppar över benämningar som redan används. */
export function nextAlias(students: Student[]): string {
  const taken = new Set(students.map((s) => s.alias.trim().toLowerCase()))
  for (let n = 1; ; n++) {
    const alias = `Elev ${n <= 26 ? String.fromCharCode(64 + n) : n}`
    if (!taken.has(alias.toLowerCase())) return alias
  }
}

/** Fångar ÅÅMMDD-NNNN och ÅÅÅÅMMDDNNNN. Namn går inte att känna igen, bara personnummer. */
export function containsPersonalNumber(text: string): boolean {
  return /(?<!\d)(\d{2})?\d{6}[-+ ]?\d{4}(?!\d)/.test(text)
}

/** Tolkar "72,5" och "72.5". null om det inte är ett tal. */
export function parseDecimal(text: string): number | null {
  const normalized = text.trim().replace(',', '.')
  return /^-?\d+(\.\d+)?$/.test(normalized) ? Number(normalized) : null
}

export function formatNumber(n: number): string {
  return n.toLocaleString('sv-SE', { maximumFractionDigits: 2 })
}

/** Målets mättillfällen, äldst först. */
export function measurementsFor(goalId: string, measurements: Measurement[]): Measurement[] {
  return measurements
    .filter((m) => m.goalId === goalId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
}

export type Point = { id: string; date: string; value: number }

export function numericPoints(measurements: Measurement[]): Point[] {
  return measurements.flatMap(({ id, date, value }) => (value === null ? [] : [{ id, date, value }]))
}

/** Andel av vägen från start till mål. Negativt = längre från målet än vid start. null om start och mål är lika. */
export function progressShare(metric: GoalMetric, value: number): number | null {
  const distance = metric.target - metric.baseline
  return distance === 0 ? null : (value - metric.baseline) / distance
}

/** En mening om var eleven är. Beskriver avståndet, bedömer inte orsaken. */
export function describeProgress(metric: GoalMetric, value: number): string {
  const share = progressShare(metric, value)
  if (share === null) return value === metric.target ? 'Målvärdet är nått' : 'Avviker från målvärdet'
  if (share >= 1) return 'Målvärdet är nått'
  if (share < 0) return 'Längre från målet än vid start'
  if (share === 0) return 'Samma nivå som vid start'
  return `${Math.max(1, Math.floor(share * 100))} % av vägen till målet`
}

export type StudentSummary = { activeGoals: number; lastMeasured: string | null }

export function summarizeStudent(studentId: string, goals: Goal[], measurements: Measurement[]): StudentSummary {
  const own = goals.filter((g) => g.studentId === studentId)
  const ids = new Set(own.map((g) => g.id))
  const dates = measurements.filter((m) => ids.has(m.goalId)).map((m) => m.date).sort()
  return { activeGoals: own.filter((g) => g.status === 'Aktivt').length, lastMeasured: dates.at(-1) ?? null }
}

/** Lägger till posten, eller ersätter den som har samma id. */
export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
}
