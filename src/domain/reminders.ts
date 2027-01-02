import { dueState, type DueState } from './dates'
import { scopeLabel, scopeStudentIds } from './interventions'
import type { CaseItem, IsoDate, ReminderLink, Workspace } from './types'

/** Något med ett datum: ett ärende, en insats eller en egen påminnelse. */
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
  /** Hur det blir klart. null för egna påminnelser, som bockas av. */
  action: 'finish' | 'start' | null
  /** Eleverna det gäller. */
  studentIds: string[]
  /** Ärendet har hög prioritet. Avgör ordningen mellan saker som har samma datum. */
  high: boolean
  /** Bara egna påminnelser kan vara klara. Övriga försvinner när ärendet eller insatsen avslutas. */
  done: boolean
}

/** Allt med datum, tidigast först och hög prioritet först samma dag. Avbockade påminnelser är med, för kalendern. */
export function collectDated(w: Workspace, now: Date = new Date()): DatedItem[] {
  const items: Omit<DatedItem, 'state' | 'done'>[] = []
  const caseById = (id: string | null) => w.cases.find((c) => c.id === id)
  const isHigh = (c: CaseItem | undefined) => c?.priority === 'Hög'
  const aliasOf = (id: string | null) => w.students.find((s) => s.id === id)?.alias
  const finished = new Set(w.reminders.filter((r) => r.done).map((r) => r.id))

  for (const c of w.cases) {
    if (c.status !== 'Avslutat' && c.followUpDate) {
      items.push({ key: `case:${c.id}`, title: c.next || c.title, context: [aliasOf(c.studentId), c.next && c.title, c.id].filter(Boolean).join(' · '), dueDate: c.followUpDate, link: { kind: 'case', id: c.id }, ownId: null, action: 'finish', studentIds: c.studentId ? [c.studentId] : [], high: isHigh(c) })
    }
  }
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  for (const i of w.interventions) {
    if (i.status === 'Avslutad' || (i.scope.level === 'Individ' && archived.has(i.scope.studentId))) continue
    // En insats som aldrig startar går inte att utvärdera, så starten bevakas först.
    const starting = i.status === 'Planerad' && i.startDate !== null
    const dueDate = starting ? i.startDate : i.followUpDate
    if (dueDate) items.push({ key: `intervention:${i.id}`, title: `${starting ? 'Starta' : 'Utvärdera'}: ${i.title}`, context: `Insats · ${scopeLabel(i.scope, w.students)}`, dueDate, link: { kind: 'intervention', id: i.id }, ownId: null, action: starting ? 'start' : 'finish', studentIds: scopeStudentIds(i.scope), high: isHigh(caseById(i.caseId)) })
  }
  for (const r of w.reminders) {
    items.push({ key: `reminder:${r.id}`, title: r.title, context: ['Egen påminnelse', r.link && linkLabel(r.link, w)].filter(Boolean).join(' · '), dueDate: r.dueDate, link: r.link, ownId: r.id, action: null, studentIds: linkStudentIds(r.link, w), high: r.link?.kind === 'case' && isHigh(caseById(r.link.id)) })
  }

  return items
    .map((item) => ({ ...item, state: dueState(item.dueDate, now), done: item.ownId !== null && finished.has(item.ownId) }))
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate) || Number(b.high) - Number(a.high))
}

function linkStudentIds(link: ReminderLink | null, w: Workspace): string[] {
  switch (link?.kind) {
    case 'student': return [link.id]
    case 'case': return w.cases.flatMap((c) => (c.id === link.id && c.studentId ? [c.studentId] : []))
    case 'intervention': return w.interventions.flatMap((i) => (i.id === link.id ? scopeStudentIds(i.scope) : []))
    case undefined: return []
  }
}

/** Namnet på det en länk pekar på. */
export function linkLabel({ kind, id }: ReminderLink, w: Workspace): string {
  switch (kind) {
    case 'case': return id
    case 'student': return w.students.find((s) => s.id === id)?.alias ?? 'Okänd elev'
    case 'intervention': return w.interventions.find((i) => i.id === id)?.title ?? 'Okänd insats'
  }
}
