import { dueState, type DueState } from './dates'
import { scopeLabel } from './interventions'
import type { IsoDate, ReminderLink, Workspace } from './types'

export type ReminderItem = {
  key: string
  title: string
  /** Vad det gäller, t.ex. ärendet eller eleven. */
  context: string
  dueDate: IsoDate
  state: Exclude<DueState, 'planned'>
  link: ReminderLink | null
  /** Satt bara för egna påminnelser, som går att bocka av. */
  ownId: string | null
}

/** Allt som kräver uppmärksamhet nu: försenat först, sedan närmast i tid. */
export function collectReminders(w: Workspace, now: Date = new Date()): ReminderItem[] {
  const items: Omit<ReminderItem, 'state'>[] = []

  for (const c of w.cases) {
    if (c.status !== 'Avslutat' && c.followUpDate) {
      items.push({ key: `case:${c.id}`, title: c.next || c.title, context: `${c.id} · ${c.title}`, dueDate: c.followUpDate, link: { kind: 'case', id: c.id }, ownId: null })
    }
  }
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  for (const i of w.interventions) {
    if (i.status === 'Avslutad' || (i.scope.level === 'Individ' && archived.has(i.scope.studentId))) continue
    // En insats som aldrig startar går inte att utvärdera, så starten bevakas först.
    const starting = i.status === 'Planerad' && i.startDate !== null
    const dueDate = starting ? i.startDate : i.followUpDate
    if (dueDate) items.push({ key: `intervention:${i.id}`, title: `${starting ? 'Starta' : 'Utvärdera'}: ${i.title}`, context: `Insats · ${scopeLabel(i.scope, w.students)}`, dueDate, link: { kind: 'intervention', id: i.id }, ownId: null })
  }
  for (const g of w.goals) {
    if (g.status === 'Aktivt' && g.targetDate && !archived.has(g.studentId)) {
      items.push({ key: `goal:${g.id}`, title: `Stäm av mål: ${g.description}`, context: `Mål · ${w.students.find((s) => s.id === g.studentId)?.alias ?? 'Okänd elev'}`, dueDate: g.targetDate, link: { kind: 'student', id: g.studentId }, ownId: null })
    }
  }
  for (const r of w.reminders) {
    if (!r.done) items.push({ key: `reminder:${r.id}`, title: r.title, context: 'Egen påminnelse', dueDate: r.dueDate, link: r.link, ownId: r.id })
  }

  return items
    .flatMap((item) => {
      const state = dueState(item.dueDate, now)
      return state === 'planned' ? [] : [{ ...item, state }]
    })
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}
