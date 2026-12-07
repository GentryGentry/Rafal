import { daysUntil } from './dates'
import type { CaseItem, Priority, Status } from './types'

/** Hur många dagar innan uppföljningsdatum som en påminnelse ska börja synas. */
export const REMINDER_LEAD_DAYS = 14

export type FollowUpState = 'overdue' | 'due-soon' | 'planned' | 'none'

export function followUpState(c: CaseItem, now: Date = new Date()): FollowUpState {
  if (c.status === 'Avslutat' || !c.followUpDate) return 'none'
  const d = daysUntil(c.followUpDate, now)
  if (d < 0) return 'overdue'
  if (d <= REMINDER_LEAD_DAYS) return 'due-soon'
  return 'planned'
}

/** Ärenden som kräver uppmärksamhet: försenade först, sedan närmast förfallodatum. */
export function upcomingFollowUps(cases: CaseItem[], now: Date = new Date()): CaseItem[] {
  return cases
    .filter((c) => {
      const s = followUpState(c, now)
      return s === 'overdue' || s === 'due-soon'
    })
    .sort((a, b) => a.followUpDate!.localeCompare(b.followUpDate!))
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
