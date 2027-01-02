import { scopeLabel } from './interventions'
import type { ReminderLink, Workspace } from './types'

export type SearchHit = { link: ReminderLink; title: string; context: string }

export const MAX_HITS = 12

/** Letar i elever, ärenden och insatser. Alla ord måste finnas. Träff i rubriken kommer före träff i texten. */
export function searchWorkspace(w: Workspace, query: string): SearchHit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return []
  const alias = (id: string | null) => w.students.find((s) => s.id === id)?.alias

  const candidates: { hit: SearchHit; text: (string | undefined)[] }[] = [
    ...w.students.map((s) => ({
      hit: { link: { kind: 'student' as const, id: s.id }, title: s.alias, context: `Elev · ${s.grade}${s.archived ? ' · Arkiverad' : ''}` },
      text: [...s.developmentAreas, s.currentState, s.strengths, ...w.goals.filter((g) => g.studentId === s.id).map((g) => g.description)],
    })),
    ...w.cases.map((c) => ({
      hit: { link: { kind: 'case' as const, id: c.id }, title: c.title, context: ['Ärende', alias(c.studentId), c.id, c.status].filter(Boolean).join(' · ') },
      text: [c.area, c.next, c.notes, alias(c.studentId)],
    })),
    ...w.interventions.map((i) => ({
      hit: { link: { kind: 'intervention' as const, id: i.id }, title: i.title, context: `Insats · ${scopeLabel(i.scope, w.students)} · ${i.status}` },
      text: [i.purpose, i.frequency, i.responsible],
    })),
  ]

  const has = (text: string) => words.every((word) => text.toLowerCase().includes(word))
  const inTitle = candidates.filter(({ hit }) => has(hit.title))
  const inText = candidates.filter((c) => !inTitle.includes(c) && has([c.hit.title, c.hit.context, ...c.text].join(' ')))
  return [...inTitle, ...inText].map(({ hit }) => hit)
}
