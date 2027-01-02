import { addDays, dueState, formatFullDate, toIsoDate, type DueState } from './dates'
import type { CaseItem, FollowUp, IsoDate, Priority, Status, Student } from './types'

export type FollowUpState = DueState | 'none'

export function followUpState(c: CaseItem, now: Date = new Date()): FollowUpState {
  if (c.status === 'Avslutat' || !c.followUpDate) return 'none'
  return dueState(c.followUpDate, now)
}

/** Fyra veckor framåt är förvalt. Går alltid att byta. */
export const CASE_FOLLOW_UP_DAYS = 28
export const suggestedCaseFollowUp = (from: Date = new Date()): IsoDate => toIsoDate(addDays(from, CASE_FOLLOW_UP_DAYS))

/** Lägger till en daterad anteckning sist. Rubriken säger vad det är, om det inte är en vanlig anteckning. */
export function appendNote(notes: string, text: string, now: Date = new Date(), heading?: string): string {
  const stamp = [formatFullDate(toIsoDate(now)), heading].filter(Boolean).join(' · ')
  return [notes, [stamp, text].filter(Boolean).join('\n')].filter(Boolean).join('\n\n')
}

/** Ärendets uppföljning är gjord. Datumbytet syns i anteckningarna, så att en försening aldrig försvinner utan spår. */
export function recordFollowUp(c: CaseItem, { note, next, nextDate }: FollowUp, now: Date = new Date()): CaseItem {
  const from = c.followUpDate ? `, var ${formatFullDate(c.followUpDate)}` : ''
  const heading = nextDate ? `Nytt datum ${formatFullDate(nextDate)}${from}` : 'Ärendet avslutades'
  const status = !nextDate ? 'Avslutat' : c.status === 'Behöver följas upp' ? 'Pågår' : c.status
  return { ...c, notes: appendNote(c.notes, note, now, heading), status, next, followUpDate: nextDate, updatedAt: now.toISOString() }
}

export function nextCaseId(cases: CaseItem[]): string {
  const max = Math.max(0, ...cases.map((c) => Number(c.id.split('-')[1]) || 0))
  return 'SP-' + String(max + 1).padStart(3, '0')
}

/** "Öppna" är allt utom avslutade. */
export type StatusFilter = Status | 'Öppna' | 'Alla'
export type CaseFilter = { query: string; status: StatusFilter }

export function filterCases(cases: CaseItem[], f: CaseFilter, students: Student[] = []): CaseItem[] {
  const q = f.query.trim().toLowerCase()
  return cases.filter((c) => {
    if (f.status === 'Öppna' ? c.status === 'Avslutat' : f.status !== 'Alla' && c.status !== f.status) return false
    if (!q) return true
    return [c.title, c.id, c.area, c.grade, c.next, students.find((s) => s.id === c.studentId)?.alias].join(' ').toLowerCase().includes(q)
  })
}

export const SORTS = {
  followUp: 'Närmaste datum',
  updated: 'Senast ändrad',
  priority: 'Prioritet',
} as const
export type SortKey = keyof typeof SORTS

const priorityRank: Record<Priority, number> = { Hög: 0, Normal: 1, Låg: 2 }

export function sortCases(cases: CaseItem[], key: SortKey): CaseItem[] {
  const copy = [...cases]
  switch (key) {
    case 'updated':
      return copy.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    case 'followUp':
      // Ärenden utan datum hamnar sist.
      return copy.sort((a, b) => (a.followUpDate ?? '9999').localeCompare(b.followUpDate ?? '9999'))
    case 'priority':
      return copy.sort((a, b) => priorityRank[a.priority] - priorityRank[b.priority] || b.updatedAt.localeCompare(a.updatedAt))
  }
}
