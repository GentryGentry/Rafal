import { dueState, type DueState } from './dates'
import { scopeLabel } from './interventions'
import type { IsoDate, ReminderLink, Workspace } from './types'

/** Något med ett datum: ett ärende, en insats, ett mål eller en egen påminnelse. */
export type DatedItem = {
  key: string
  title: string
  /** Vad det gäller, t.ex. ärendet eller eleven. */
  context: string
  dueDate: IsoDate
  state: DueState
  link: ReminderLink | null
  /** Satt bara för egna påminnelser, som går att bocka av. */
  ownId: string | null
  /** Hur det blir klart. null för egna påminnelser, som bockas av, och för mål, som stäms av på elevens sida. */
  action: 'followUp' | 'evaluate' | 'start' | null
  /** Bara egna påminnelser kan vara klara. Övriga försvinner när ärendet, insatsen eller målet avslutas. */
  done: boolean
}

/** Allt med datum, tidigast först. Avbockade påminnelser är med, för kalendern. */
export function collectDated(w: Workspace, now: Date = new Date()): DatedItem[] {
  const items: Omit<DatedItem, 'state' | 'done'>[] = []
  const finished = new Set(w.reminders.filter((r) => r.done).map((r) => r.id))

  for (const c of w.cases) {
    if (c.status !== 'Avslutat' && c.followUpDate) {
      items.push({ key: `case:${c.id}`, title: c.next || c.title, context: `${c.id} · ${c.title}`, dueDate: c.followUpDate, link: { kind: 'case', id: c.id }, ownId: null, action: 'followUp' })
    }
  }
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  for (const i of w.interventions) {
    if (i.status === 'Avslutad' || (i.scope.level === 'Individ' && archived.has(i.scope.studentId))) continue
    // En insats som aldrig startar går inte att utvärdera, så starten bevakas först.
    const starting = i.status === 'Planerad' && i.startDate !== null
    const dueDate = starting ? i.startDate : i.followUpDate
    if (dueDate) items.push({ key: `intervention:${i.id}`, title: `${starting ? 'Starta' : 'Utvärdera'}: ${i.title}`, context: `Insats · ${scopeLabel(i.scope, w.students)}`, dueDate, link: { kind: 'intervention', id: i.id }, ownId: null, action: starting ? 'start' : 'evaluate' })
  }
  for (const g of w.goals) {
    if (g.status === 'Aktivt' && g.targetDate && !archived.has(g.studentId)) {
      items.push({ key: `goal:${g.id}`, title: `Stäm av mål: ${g.description}`, context: `Mål · ${w.students.find((s) => s.id === g.studentId)?.alias ?? 'Okänd elev'}`, dueDate: g.targetDate, link: { kind: 'student', id: g.studentId }, ownId: null, action: null })
    }
  }
  for (const r of w.reminders) {
    items.push({ key: `reminder:${r.id}`, title: r.title, context: ['Egen påminnelse', r.link && linkLabel(r.link, w)].filter(Boolean).join(' · '), dueDate: r.dueDate, link: r.link, ownId: r.id, action: null })
  }

  return items
    .map((item) => ({ ...item, state: dueState(item.dueDate, now), done: item.ownId !== null && finished.has(item.ownId) }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
}

/** Det som kräver uppmärksamhet nu: försenat först, sedan närmast i tid. */
export function collectReminders(w: Workspace, now: Date = new Date()): DatedItem[] {
  return collectDated(w, now).filter((item) => !item.done && item.state !== 'planned')
}

/** Namnet på det en länk pekar på. */
export function linkLabel({ kind, id }: ReminderLink, w: Workspace): string {
  switch (kind) {
    case 'case': return id
    case 'student': return w.students.find((s) => s.id === id)?.alias ?? 'Okänd elev'
    case 'intervention': return w.interventions.find((i) => i.id === id)?.title ?? 'Okänd insats'
  }
}
