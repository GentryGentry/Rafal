import { isIsoDate } from './dates'
import {
  DECISIONS, FIDELITIES, GOAL_STATUSES, INTERVENTION_STATUSES, LOCAL_OWNERSHIP, PRIORITIES, STAGES, STATUSES,
  type CaseItem, type Evaluation, type Goal, type GoalMetric, type Intervention, type InterventionScope, type IsoDate,
  type Measurement, type Ownership, type RecordBase, type Reminder, type ReminderLink, type Session, type Student, type Workspace,
} from './types'

/*
 * Kontroll av sparad data. Varje funktion returnerar null när posten är oanvändbar
 * och fyller annars i rimliga standardvärden.
 */

type Raw = Record<string, unknown>

const isRaw = (v: unknown): v is Raw => typeof v === 'object' && v !== null && !Array.isArray(v)
const isString = (v: unknown): v is string => typeof v === 'string'
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)
const text = (v: unknown, fallback = ''): string => (isString(v) ? v : fallback)
const strings = (v: unknown): string[] => (Array.isArray(v) ? v.filter(isString) : [])
const date = (v: unknown): IsoDate | null => (isIsoDate(v) ? v : null)
const timestamp = (v: unknown, now: Date): string => (isString(v) && !Number.isNaN(Date.parse(v)) ? v : now.toISOString())

function oneOf<T extends string>(options: readonly T[], v: unknown, fallback: T): T {
  return options.find((o) => o === v) ?? fallback
}

function ownership(r: Raw): Ownership {
  return { orgId: text(r.orgId, LOCAL_OWNERSHIP.orgId), ownerId: text(r.ownerId, LOCAL_OWNERSHIP.ownerId) }
}

function recordBase(r: Raw, id: string, now: Date): RecordBase {
  return { ...ownership(r), id, createdAt: timestamp(r.createdAt, now), updatedAt: timestamp(r.updatedAt, now) }
}

export function sanitizeCase(raw: unknown, now: Date = new Date()): CaseItem | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.title)) return null
  return {
    ...ownership(raw),
    id: raw.id,
    studentId: isString(raw.studentId) ? raw.studentId : null,
    title: raw.title,
    area: text(raw.area, 'Kartläggning'),
    grade: text(raw.grade, 'Ej angiven'),
    status: oneOf(STATUSES, raw.status, 'Pågår'),
    priority: oneOf(PRIORITIES, raw.priority, 'Normal'),
    owner: text(raw.owner, 'Jag'),
    // Version 1 sparade "Idag"/"28 nov" som text – det går inte att tolka säkert, så vi sätter migreringstidpunkten.
    updatedAt: timestamp(raw.updatedAt, now),
    followUpDate: date(raw.followUpDate),
    next: text(raw.next),
    phase: isNumber(raw.phase) ? Math.min(Math.max(Math.round(raw.phase), 0), STAGES.length - 1) : 0,
    notes: text(raw.notes),
    questions: strings(raw.questions),
    questionsDone: strings(raw.questionsDone),
  }
}

function sanitizeStudent(raw: unknown, now: Date): Student | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.alias)) return null
  return {
    ...recordBase(raw, raw.id, now),
    alias: raw.alias,
    grade: text(raw.grade, 'Ej angiven'),
    developmentAreas: strings(raw.developmentAreas),
    strengths: text(raw.strengths),
    currentState: text(raw.currentState),
    archived: raw.archived === true,
  }
}

function sanitizeMetric(raw: unknown): GoalMetric | null {
  if (!isRaw(raw) || !isNumber(raw.baseline) || !isNumber(raw.target)) return null
  return { unit: text(raw.unit), baseline: raw.baseline, target: raw.target }
}

function sanitizeGoal(raw: unknown, now: Date): Goal | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.studentId) || !isString(raw.description)) return null
  return {
    ...recordBase(raw, raw.id, now),
    studentId: raw.studentId,
    area: text(raw.area),
    description: raw.description,
    status: oneOf(GOAL_STATUSES, raw.status, 'Aktivt'),
    targetDate: date(raw.targetDate),
    metric: sanitizeMetric(raw.metric),
  }
}

function sanitizeMeasurement(raw: unknown, now: Date): Measurement | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.goalId) || !isIsoDate(raw.date)) return null
  return {
    ...recordBase(raw, raw.id, now),
    goalId: raw.goalId,
    date: raw.date,
    value: isNumber(raw.value) ? raw.value : null,
    observation: text(raw.observation),
  }
}

function sanitizeScope(raw: unknown): InterventionScope | null {
  if (!isRaw(raw)) return null
  switch (raw.level) {
    case 'Individ':
      return isString(raw.studentId) ? { level: 'Individ', studentId: raw.studentId } : null
    case 'Grupp':
      return { level: 'Grupp', group: text(raw.group), studentIds: strings(raw.studentIds) }
    case 'Organisation':
      return { level: 'Organisation', unit: text(raw.unit) }
    default:
      return null
  }
}

function sanitizeEvaluation(raw: unknown): Evaluation | null {
  if (!isRaw(raw) || !isIsoDate(raw.date)) return null
  const fidelity = FIDELITIES.find((f) => f === raw.fidelity)
  const decision = DECISIONS.find((d) => d === raw.decision)
  // Inget standardvärde här: appen får inte hitta på en bedömning.
  if (!fidelity || !decision) return null
  return { date: raw.date, fidelity, effect: text(raw.effect), decision }
}

function sanitizeSession(raw: unknown): Session | null {
  // Utan ett tydligt ja eller nej vet vi inte om tillfället blev av.
  if (!isRaw(raw) || !isString(raw.id) || !isIsoDate(raw.date) || typeof raw.done !== 'boolean') return null
  return { id: raw.id, date: raw.date, done: raw.done, note: text(raw.note) }
}

function sanitizeIntervention(raw: unknown, now: Date): Intervention | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.title)) return null
  const scope = sanitizeScope(raw.scope)
  if (!scope) return null
  return {
    ...recordBase(raw, raw.id, now),
    title: raw.title,
    purpose: text(raw.purpose),
    frequency: text(raw.frequency),
    scope,
    status: oneOf(INTERVENTION_STATUSES, raw.status, 'Planerad'),
    responsible: text(raw.responsible, 'Jag'),
    startDate: date(raw.startDate),
    followUpDate: date(raw.followUpDate),
    caseId: isString(raw.caseId) ? raw.caseId : null,
    goalIds: strings(raw.goalIds),
    sessions: Array.isArray(raw.sessions) ? raw.sessions.map(sanitizeSession).filter((s) => s !== null) : [],
    evaluations: Array.isArray(raw.evaluations) ? raw.evaluations.map(sanitizeEvaluation).filter((e) => e !== null) : [],
  }
}

function sanitizeLink(raw: unknown): ReminderLink | null {
  if (!isRaw(raw) || !isString(raw.id)) return null
  const kind = (['case', 'student', 'intervention'] as const).find((k) => k === raw.kind)
  return kind ? { kind, id: raw.id } : null
}

function sanitizeReminder(raw: unknown, now: Date): Reminder | null {
  if (!isRaw(raw) || !isString(raw.id) || !isString(raw.title) || !isIsoDate(raw.dueDate)) return null
  return { ...recordBase(raw, raw.id, now), title: raw.title, dueDate: raw.dueDate, done: raw.done === true, link: sanitizeLink(raw.link) }
}

/** Tar bort poster och länkar som pekar på något som inte finns. */
function resolveReferences(w: Workspace): Workspace {
  const ids = (list: { id: string }[]) => new Set(list.map((x) => x.id))
  const students = ids(w.students)
  const cases = ids(w.cases)
  const goals = w.goals.filter((g) => students.has(g.studentId))
  const goalIds = ids(goals)
  const interventions = w.interventions
    .filter((i) => i.scope.level !== 'Individ' || students.has(i.scope.studentId))
    .map((i) => ({
      ...i,
      scope: i.scope.level === 'Grupp' ? { ...i.scope, studentIds: i.scope.studentIds.filter((id) => students.has(id)) } : i.scope,
      caseId: i.caseId && cases.has(i.caseId) ? i.caseId : null,
      goalIds: i.goalIds.filter((id) => goalIds.has(id)),
    }))
  const linkTargets = { case: cases, student: students, intervention: ids(interventions) }
  return {
    cases: w.cases.map((c) => (c.studentId && !students.has(c.studentId) ? { ...c, studentId: null } : c)),
    students: w.students,
    goals,
    measurements: w.measurements.filter((m) => goalIds.has(m.goalId)),
    interventions,
    reminders: w.reminders.map((r) => (r.link && !linkTargets[r.link.kind].has(r.link.id) ? { ...r, link: null } : r)),
  }
}

/** Returnerar null om det inte är en arbetsyta alls. Listor som saknas (version 2) blir tomma. */
export function sanitizeWorkspace(raw: unknown, now: Date): Workspace | null {
  if (!isRaw(raw) || !Array.isArray(raw.cases)) return null
  function list<T>(v: unknown, sanitize: (item: unknown, now: Date) => T | null): T[] {
    return Array.isArray(v) ? v.map((item) => sanitize(item, now)).filter((item) => item !== null) : []
  }
  return resolveReferences({
    cases: list(raw.cases, sanitizeCase),
    students: list(raw.students, sanitizeStudent),
    goals: list(raw.goals, sanitizeGoal),
    measurements: list(raw.measurements, sanitizeMeasurement),
    interventions: list(raw.interventions, sanitizeIntervention),
    reminders: list(raw.reminders, sanitizeReminder),
  })
}
