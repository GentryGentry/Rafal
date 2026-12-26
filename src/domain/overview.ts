import { daysUntil } from './dates'
import { scopeLabel } from './interventions'
import { collectReminders, type DatedItem } from './reminders'
import { measurementsFor, numericPoints } from './students'
import type { Goal, Measurement, ReminderLink, Student, Workspace } from './types'

/** Så länge får ett ärende ligga orört innan översikten lyfter det. */
export const IDLE_CASE_DAYS = 30
/** Fyra veckor utan mätning: då vet man inte längre om målet är på väg att nås. */
export const STALE_GOAL_DAYS = 28

export type Agenda = { overdue: DatedItem[]; week: DatedItem[]; later: DatedItem[] }

/** Delar upp det som behöver göras: försenat, de närmaste sju dagarna och resten av påminnelsetiden. */
export function groupAgenda(items: DatedItem[], now: Date = new Date()): Agenda {
  return {
    overdue: items.filter((i) => i.state === 'overdue'),
    week: items.filter((i) => i.state !== 'overdue' && daysUntil(i.dueDate, now) <= 7),
    later: items.filter((i) => i.state !== 'overdue' && daysUntil(i.dueDate, now) > 7),
  }
}

export type AtRisk = { link: ReminderLink; title: string; context: string; reason: string }

/** Pågående arbete som inget datum bevakar, eller som har legat orört länge. Det som redan syns i "Att göra nu" är inte med. */
export function collectAtRisk(w: Workspace, now: Date = new Date()): AtRisk[] {
  const listed = new Set(collectReminders(w, now).map((i) => i.key))
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  const idleDays = (updatedAt: string) => -daysUntil(updatedAt, now)

  const cases = w.cases
    .filter((c) => c.status !== 'Avslutat' && !listed.has(`case:${c.id}`))
    .filter((c) => !c.followUpDate || idleDays(c.updatedAt) >= IDLE_CASE_DAYS)
    .sort((a, b) => a.updatedAt.localeCompare(b.updatedAt))
    .map((c): AtRisk => {
      const idle = idleDays(c.updatedAt)
      const reasons = [!c.followUpDate && 'Ingen uppföljning planerad', idle >= IDLE_CASE_DAYS && `Inte ändrat på ${idle} dagar`]
      return { link: { kind: 'case', id: c.id }, title: c.title, context: c.id, reason: reasons.filter(Boolean).join(' · ') }
    })
  const interventions = w.interventions
    .filter((i) => i.status === 'Pågår' && !i.followUpDate && !(i.scope.level === 'Individ' && archived.has(i.scope.studentId)))
    .map((i): AtRisk => ({ link: { kind: 'intervention', id: i.id }, title: i.title, context: `Insats · ${scopeLabel(i.scope, w.students)}`, reason: 'Ingen utvärdering planerad' }))
  return [...cases, ...interventions]
}

export type GoalCheck = { goal: Goal; student: Student; latest: number | null; lastMeasured: Measurement['date'] | null; stale: boolean }

/** Aktiva mål, de som väntat längst på en mätning först. Ordningen säger inget om hur det går för eleven. */
export function collectGoalChecks(w: Workspace, now: Date = new Date()): GoalCheck[] {
  return w.goals
    .flatMap((goal) => {
      const student = w.students.find((s) => s.id === goal.studentId)
      if (goal.status !== 'Aktivt' || !student || student.archived) return []
      const measured = measurementsFor(goal.id, w.measurements)
      const lastMeasured = measured.at(-1)?.date ?? null
      const since = lastMeasured ?? goal.createdAt
      return [{ since: since.slice(0, 10), check: { goal, student, lastMeasured, latest: numericPoints(measured).at(-1)?.value ?? null, stale: -daysUntil(since, now) >= STALE_GOAL_DAYS } }]
    })
    .sort((a, b) => a.since.localeCompare(b.since))
    .map((x) => x.check)
}
