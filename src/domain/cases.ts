import { addDays, dueState, formatFullDate, toIsoDate, type DueState } from './dates'
import type { CaseItem, FollowUp, IsoDate, Priority, Status } from './types'

export type FollowUpState = DueState | 'none'

export function followUpState(c: CaseItem, now: Date = new Date()): FollowUpState {
  if (c.status === 'Avslutat' || !c.followUpDate) return 'none'
  return dueState(c.followUpDate, now)
}

/** Fyra veckor framåt är förvalt. Går alltid att byta. */
export const suggestedCaseFollowUp = (from: Date = new Date()): IsoDate => toIsoDate(addDays(from, 28))

/** Lägger till en daterad anteckning sist. Rubriken säger vad det är, om det inte är en vanlig anteckning. */
export function appendNote(notes: string, text: string, now: Date = new Date(), heading?: string): string {
  const stamp = [formatFullDate(toIsoDate(now)), heading].filter(Boolean).join(' · ')
  return [notes, [stamp, text].filter(Boolean).join('\n')].filter(Boolean).join('\n\n')
}

/** Uppföljningen sparas i anteckningarna. Flyttas datumet syns det också, så att en försening aldrig försvinner utan spår. */
export function recordFollowUp(c: CaseItem, { outcome, next, nextDate }: FollowUp, now: Date = new Date()): CaseItem {
  let notes = c.notes
  if (outcome) notes = appendNote(notes, outcome, now, 'Uppföljning')
  else if (nextDate !== c.followUpDate && nextDate) {
    notes = appendNote(notes, '', now, c.followUpDate ? `Uppföljningen flyttades från ${formatFullDate(c.followUpDate)} till ${formatFullDate(nextDate)}` : `Uppföljning planerades till ${formatFullDate(nextDate)}`)
  }
  // "Behöver följas upp" är inte längre sant när uppföljningen är gjord.
  const status = outcome && c.status === 'Behöver följas upp' ? 'Pågår' : c.status
  return { ...c, notes, status, next, followUpDate: nextDate, updatedAt: now.toISOString() }
}

export function nextCaseId(cases: CaseItem[]): string {
  const max = Math.max(0, ...cases.map((c) => Number(c.id.split('-')[1]) || 0))
  return 'SP-' + String(max + 1).padStart(3, '0')
}

export type CaseFilter = { query: string; status: Status | 'Alla'; area?: string }

export function filterCases(cases: CaseItem[], f: CaseFilter): CaseItem[] {
  const q = f.query.trim().toLowerCase()
  return cases.filter((c) => {
    if (f.area && c.area !== f.area) return false
    if (f.status !== 'Alla' && c.status !== f.status) return false
    if (!q) return true
    return [c.title, c.id, c.area, c.grade, c.next].join(' ').toLowerCase().includes(q)
  })
}

export const SORTS = {
  updated: 'Senast ändrad',
  followUp: 'Uppföljningsdatum',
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
