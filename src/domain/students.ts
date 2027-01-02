import type { Measurement, Student } from './types'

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

export function formatNumber(n: number): string {
  return n.toLocaleString('sv-SE', { maximumFractionDigits: 2 })
}

/** Målets mättillfällen, äldst först. */
export function measurementsFor(goalId: string, measurements: Measurement[]): Measurement[] {
  return measurements
    .filter((m) => m.goalId === goalId)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt))
}

/** Lägger till posten, eller ersätter den som har samma id. */
export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item]
}
