import { sanitizeWorkspace } from './sanitize'
import { createSeedWorkspace } from './seed'
import type { Reminder, Workspace } from './types'

export { sanitizeCase } from './sanitize'

export const STORAGE_KEY = 'sph-data'
export const BACKUP_KEY = 'sph-data-backup'
const LEGACY_KEY = 'sph-cases'

/** 1: lista med ärenden under LEGACY_KEY. 2: { cases }. 3: hela arbetsytan. 4: måldatum är egna påminnelser. */
export const SCHEMA_VERSION = 4

/** Själva åtkomsten kan kasta fel, t.ex. när kakor är blockerade eller appen visas inbäddad. */
function browserStorage(): Storage | null {
  try {
    return localStorage
  } catch {
    return null
  }
}

function read(storage: Storage | null, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null
  } catch {
    return null
  }
}

function write(storage: Storage | null, key: string, value: string): boolean {
  if (!storage) return false
  try {
    storage.setItem(key, value)
    return true
  } catch {
    // Kvoten full eller privat läge – appen ska fortsätta fungera i minnet.
    return false
  }
}

function parse(json: string): unknown {
  try {
    return JSON.parse(json)
  } catch {
    return undefined
  }
}

/** Version 1 skrev bokstavligt "\n" i stället för radbrytning i anteckningar. */
function upgradeLegacy(raw: unknown): unknown {
  if (!Array.isArray(raw)) return undefined
  return {
    cases: raw.map((c) => (typeof c?.notes === 'string' ? { ...c, notes: c.notes.replaceAll('\\n', '\n') } : c)),
  }
}

/** Mål går inte längre att öppna. Datum som var satta på dem blir påminnelser, så att ingen avstämning försvinner. */
function keepGoalDates(raw: unknown, w: Workspace): Workspace {
  if (Number((raw as Record<string, unknown>).version ?? 0) >= 4) return w
  const archived = new Set(w.students.filter((s) => s.archived).map((s) => s.id))
  const added = w.goals.flatMap(({ id, studentId, description, status, targetDate, orgId, ownerId, createdAt, updatedAt }): Reminder[] =>
    status === 'Aktivt' && targetDate && !archived.has(studentId)
      ? [{ id: `mal-${id}`, orgId, ownerId, createdAt, updatedAt, title: `Stäm av mål: ${description}`, dueDate: targetDate, done: false, link: { kind: 'student', id: studentId } }]
      : [])
  return { ...w, reminders: [...w.reminders, ...added] }
}

const LISTS = ['cases', 'students', 'goals', 'measurements', 'interventions', 'reminders'] as const

/** Sant om kontrollen tog bort hela poster, eller om datan kommer från en nyare version av appen. */
function lostData(raw: unknown, result: Workspace): boolean {
  const r = raw as Record<string, unknown>
  if (typeof r.version === 'number' && r.version > SCHEMA_VERSION) return true
  return LISTS.some((key) => Array.isArray(r[key]) && r[key].length > result[key].length)
}

export function loadWorkspace(storage: Storage | null = browserStorage(), now: Date = new Date()): Workspace {
  const current = read(storage, STORAGE_KEY)
  if (current) {
    const raw = parse(current)
    const workspace = sanitizeWorkspace(raw, now)
    // Appen sparar direkt efter start och skriver då över originalet, så kopian måste tas här.
    if (!workspace || lostData(raw, workspace)) write(storage, BACKUP_KEY, current)
    if (workspace) return keepGoalDates(raw, workspace)
  }

  const legacy = read(storage, LEGACY_KEY)
  if (legacy) {
    const raw = upgradeLegacy(parse(legacy))
    const workspace = sanitizeWorkspace(raw, now)
    const intact = workspace !== null && !lostData(raw, workspace)
    // Den gamla nyckeln tas bara bort när allt i den är sparat i det nya formatet.
    if (workspace && saveWorkspace(workspace, storage) && intact) storage?.removeItem(LEGACY_KEY)
    if (workspace) return workspace
  }
  return createSeedWorkspace(now)
}

/** Returnerar false om webbläsaren inte kunde spara. */
export function saveWorkspace(workspace: Workspace, storage: Storage | null = browserStorage()): boolean {
  return write(storage, STORAGE_KEY, serializeWorkspace(workspace))
}

/** Samma format i webbläsaren och i säkerhetskopian, så att en kopia alltid går att läsa in. */
export function serializeWorkspace(workspace: Workspace): string {
  return JSON.stringify({ version: SCHEMA_VERSION, ...workspace })
}

/** incomplete: något i filen gick inte att läsa och följer inte med. null om det inte är en säkerhetskopia. */
export function parseBackup(json: string, now: Date = new Date()): { workspace: Workspace; incomplete: boolean } | null {
  const raw = parse(json)
  const workspace = sanitizeWorkspace(raw, now)
  return workspace && { workspace: keepGoalDates(raw, workspace), incomplete: lostData(raw, workspace) }
}
