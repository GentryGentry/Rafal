import { dueState, type DueState } from './dates'
import type { IsoDate, ReminderLink, Workspace } from './types'

export type ReminderItem = {
  key: string
  title: string
  dueDate: IsoDate
  state: Exclude<DueState, 'planned'>
  link: ReminderLink | null
}

/** Allt som kräver uppmärksamhet nu: försenat först, sedan närmast i tid. */
export function collectReminders(w: Workspace, now: Date = new Date()): ReminderItem[] {
  const items: Omit<ReminderItem, 'state'>[] = []

  for (const c of w.cases) {
    if (c.status !== 'Avslutat' && c.followUpDate) {
      items.push({ key: `case:${c.id}`, title: c.next || c.title, dueDate: c.followUpDate, link: { kind: 'case', id: c.id } })
    }
  }
  for (const i of w.interventions) {
    if (i.status !== 'Avslutad' && i.followUpDate) {
      items.push({ key: `intervention:${i.id}`, title: `Utvärdera: ${i.title}`, dueDate: i.followUpDate, link: { kind: 'intervention', id: i.id } })
    }
  }
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  for (const g of w.goals) {
    if (g.status === 'Aktivt' && g.targetDate && !archived.has(g.studentId)) {
      items.push({ key: `goal:${g.id}`, title: `Stäm av mål: ${g.description}`, dueDate: g.targetDate, link: { kind: 'student', id: g.studentId } })
    }
  }
  for (const r of w.reminders) {
    if (!r.done) items.push({ key: `reminder:${r.id}`, title: r.title, dueDate: r.dueDate, link: r.link })
  }

  return items
    .flatMap((item) => {
      const state = dueState(item.dueDate, now)
      return state === 'planned' ? [] : [{ ...item, state }]
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}
