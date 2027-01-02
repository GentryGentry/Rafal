import { daysUntil } from './dates'
import { nextDate, scopeLabel, scopeStudentIds } from './interventions'
import { collectDated, type DatedItem } from './reminders'
import type { ReminderLink, Student, Workspace } from './types'

export type Agenda = { overdue: DatedItem[]; today: DatedItem[]; week: DatedItem[]; later: DatedItem[] }

/** Allt som återstår att göra, i den ordning det ska göras. */
export function collectTodo(w: Workspace, now: Date = new Date()): DatedItem[] {
  return collectDated(w, now).filter((i) => !i.done)
}

export function groupAgenda(items: DatedItem[], now: Date = new Date()): Agenda {
  const between = (from: number, to: number) => items.filter((i) => { const d = daysUntil(i.dueDate, now); return d >= from && d <= to })
  return { overdue: between(-Infinity, -1), today: between(0, 0), week: between(1, 7), later: between(8, Infinity) }
}

export type Undated = { link: ReminderLink; title: string; context: string }

/** Pågående arbete utan datum. Det syns inte i datumlistan och skulle annars glömmas. */
export function collectUndated(w: Workspace): Undated[] {
  const student = (id: string | null) => w.students.find((s) => s.id === id)
  const cases = w.cases
    .filter((c) => c.status !== 'Avslutat' && !c.followUpDate)
    .map((c): Undated => ({ link: { kind: 'case', id: c.id }, title: c.title, context: [student(c.studentId)?.alias, c.id].filter(Boolean).join(' · ') }))
  const interventions = w.interventions
    .filter((i) => i.status !== 'Avslutad' && !nextDate(i) && !(i.scope.level === 'Individ' && student(i.scope.studentId)?.archived))
    .map((i): Undated => ({ link: { kind: 'intervention', id: i.id }, title: i.title, context: `Insats · ${scopeLabel(i.scope, w.students)}` }))
  return [...cases, ...interventions]
}

export type StudentOverview = { student: Student; openCases: number; interventions: number; next: DatedItem | null }

/** Alla elever med det som pågår. Den som har närmast datum kommer först, den som saknar datum sist. */
export function collectStudents(w: Workspace, now: Date = new Date()): StudentOverview[] {
  const todo = collectTodo(w, now)
  return w.students
    .map((student) => ({
      student,
      openCases: w.cases.filter((c) => c.studentId === student.id && c.status !== 'Avslutat').length,
      interventions: w.interventions.filter((i) => i.status !== 'Avslutad' && scopeStudentIds(i.scope).includes(student.id)).length,
      next: todo.find((i) => i.studentIds.includes(student.id)) ?? null,
    }))
    .sort((a, b) => (a.next?.dueDate ?? '9999').localeCompare(b.next?.dueDate ?? '9999') || a.student.alias.localeCompare(b.student.alias, 'sv', { numeric: true }))
}
