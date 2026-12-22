import { dueState } from './dates'
import { measurementsFor, numericPoints } from './students'
import type { Evaluation, Goal, Intervention, InterventionLevel, InterventionScope, IsoDate, Measurement, Session, Student } from './types'

/** Eleverna insatsen gäller. Tom lista på organisationsnivå. */
export function scopeStudentIds(scope: InterventionScope): string[] {
  switch (scope.level) {
    case 'Individ': return [scope.studentId]
    case 'Grupp': return scope.studentIds
    case 'Organisation': return []
  }
}

/** Vem insatsen gäller, i klartext. */
export function scopeLabel(scope: InterventionScope, students: Student[]): string {
  switch (scope.level) {
    case 'Individ': return students.find((s) => s.id === scope.studentId)?.alias ?? 'Okänd elev'
    case 'Grupp': return scope.group || 'Namnlös grupp'
    case 'Organisation': return scope.unit || 'Hela skolan'
  }
}

export function interventionsForStudent(studentId: string, interventions: Intervention[]): Intervention[] {
  return interventions.filter((i) => scopeStudentIds(i.scope).includes(studentId))
}

/** Pågående först, sedan planerade och avslutade. Inom varje grupp närmast uppföljning först. */
export function sortInterventions(list: Intervention[]): Intervention[] {
  const rank = { Pågår: 0, Planerad: 1, Avslutad: 2 }
  return [...list].sort((a, b) => rank[a.status] - rank[b.status] || (a.followUpDate ?? '9999').localeCompare(b.followUpDate ?? '9999'))
}

/** Datumet som gäller härnäst: starten för en planerad insats, annars utvärderingen. */
export function nextDate(i: Intervention): { date: IsoDate; label: 'Start' | 'Utvärdering' } | null {
  if (i.status === 'Avslutad') return null
  if (i.status === 'Planerad' && i.startDate) return { date: i.startDate, label: 'Start' }
  return i.followUpDate ? { date: i.followUpDate, label: 'Utvärdering' } : null
}

export type LevelSummary = { planned: number; ongoing: number; toEvaluate: number }

export function summarizeLevel(level: InterventionLevel, interventions: Intervention[], now: Date = new Date()): LevelSummary {
  const own = interventions.filter((i) => i.scope.level === level)
  const ongoing = own.filter((i) => i.status === 'Pågår')
  return {
    planned: own.filter((i) => i.status === 'Planerad').length,
    ongoing: ongoing.length,
    toEvaluate: ongoing.filter((i) => i.followUpDate && dueState(i.followUpDate, now) !== 'planned').length,
  }
}

export type SessionCount = { done: number; total: number }

/** Räknar tillfällen efter datumet, eller alla om inget datum anges. */
export function countSessions(sessions: Session[], after: IsoDate | null = null): SessionCount {
  const counted = after ? sessions.filter((s) => s.date > after) : sessions
  return { done: counted.filter((s) => s.done).length, total: counted.length }
}

export function lastEvaluation(i: Intervention): Evaluation | null {
  return i.evaluations.reduce<Evaluation | null>((last, e) => (!last || e.date >= last.date ? e : last), null)
}

/** Startar insatsen. Ett startdatum som redan har passerat står kvar. */
export function startIntervention(i: Intervention, on: IsoDate): Intervention {
  return { ...i, status: 'Pågår', startDate: i.startDate && i.startDate < on ? i.startDate : on }
}

/** Ett loggat tillfälle som blev av betyder att en planerad insats har startat. */
export function logSession(i: Intervention, session: Session): Intervention {
  const sessions = i.sessions.some((s) => s.id === session.id) ? i.sessions.map((s) => (s.id === session.id ? session : s)) : [...i.sessions, session]
  const updated = { ...i, sessions }
  return i.status === 'Planerad' && session.done ? startIntervention(updated, session.date) : updated
}

/** Beslutet styr vad som händer: avsluta stänger insatsen, annars sätts nästa utvärdering. */
export function addEvaluation(i: Intervention, evaluation: Evaluation, nextFollowUp: IsoDate | null): Intervention {
  const ended = evaluation.decision === 'Avsluta'
  return { ...i, evaluations: [...i.evaluations, evaluation], status: ended ? 'Avslutad' : 'Pågår', followUpDate: ended ? null : nextFollowUp }
}

export type GoalChange = { from: number; to: number; unit: string }

/**
 * Hur målets värde har ändrats sedan insatsen startade. Utgår från sista mätningen före start,
 * annars målets nuläge. null när inget har mätts sedan starten.
 */
export function goalChange(i: Intervention, goal: Goal, measurements: Measurement[]): GoalChange | null {
  const start = i.startDate
  if (!goal.metric || !start) return null
  const points = numericPoints(measurementsFor(goal.id, measurements))
  const latest = points.at(-1)
  if (!latest || latest.date <= start) return null
  return { from: points.filter((p) => p.date <= start).at(-1)?.value ?? goal.metric.baseline, to: latest.value, unit: goal.metric.unit }
}
