import { createSeedCases } from './seed'
import { PRIORITIES, STAGES, STATUSES, type CaseItem } from './types'

export const STORAGE_KEY = 'sph-data'
const LEGACY_KEY = 'sph-cases'
export const SCHEMA_VERSION = 2

type StoredData = { version: number; cases: CaseItem[] }

function isString(v: unknown): v is string {
  return typeof v === 'string'
}

/** Validerar ett ärende och fyller i rimliga standardvärden. Returnerar null om posten är oanvändbar. */
export function sanitizeCase(raw: unknown, now: Date = new Date()): CaseItem | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  if (!isString(r.id) || !isString(r.title)) return null
  const phase = typeof r.phase === 'number' ? Math.min(Math.max(Math.round(r.phase), 0), STAGES.length - 1) : 0
  return {
    id: r.id,
    title: r.title,
    area: isString(r.area) ? r.area : 'Kartläggning',
    grade: isString(r.grade) ? r.grade : 'Ej angiven',
    status: (STATUSES as readonly string[]).includes(r.status as string) ? (r.status as CaseItem['status']) : 'Pågår',
    priority: (PRIORITIES as readonly string[]).includes(r.priority as string) ? (r.priority as CaseItem['priority']) : 'Normal',
    owner: isString(r.owner) ? r.owner : 'Jag',
    // Version 1 sparade "Idag"/"28 nov" som text – det går inte att tolka säkert, så vi sätter migreringstidpunkten.
    updatedAt: isString(r.updatedAt) && !Number.isNaN(Date.parse(r.updatedAt)) ? r.updatedAt : now.toISOString(),
    followUpDate: isString(r.followUpDate) && /^\d{4}-\d{2}-\d{2}$/.test(r.followUpDate) ? r.followUpDate : null,
    next: isString(r.next) ? r.next : '',
    phase,
    // Version 1 skrev bokstavligt "\n" i stället för radbrytning.
    notes: isString(r.notes) ? r.notes.replaceAll('\\n', '\n') : '',
    questions: Array.isArray(r.questions) ? r.questions.filter(isString) : [],
  }
}

function sanitizeList(raw: unknown, now: Date): CaseItem[] | null {
  if (!Array.isArray(raw)) return null
  return raw.map((c) => sanitizeCase(c, now)).filter((c): c is CaseItem => c !== null)
}

export function loadCases(storage: Storage = localStorage, now: Date = new Date()): CaseItem[] {
  try {
    const current = storage.getItem(STORAGE_KEY)
    if (current) {
      const parsed = JSON.parse(current) as Partial<StoredData>
      const cases = sanitizeList(parsed.cases, now)
      if (cases) return cases
    }
    const legacy = storage.getItem(LEGACY_KEY)
    if (legacy) {
      const cases = sanitizeList(JSON.parse(legacy), now)
      if (cases) {
        saveCases(cases, storage)
        storage.removeItem(LEGACY_KEY)
        return cases
      }
    }
  } catch {
    // Trasig JSON: fall tillbaka på exempeldata i stället för att krascha appen.
  }
  return createSeedCases(now)
}

export function saveCases(cases: CaseItem[], storage: Storage = localStorage): void {
  const data: StoredData = { version: SCHEMA_VERSION, cases }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data))
  } catch {
    // Kvoten full eller privat läge – appen ska fortsätta fungera i minnet.
  }
}
