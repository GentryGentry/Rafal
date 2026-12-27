import { describe, expect, it } from 'vitest'
import { isIsoDate } from './dates'
import { newRecord } from './records'
import { collectReminders } from './reminders'
import { sanitizeWorkspace } from './sanitize'
import { createSeedWorkspace } from './seed'
import { BACKUP_KEY, loadWorkspace, saveWorkspace, SCHEMA_VERSION, STORAGE_KEY } from './storage'

const NOW = new Date(2026, 11, 7, 22, 30)

function memoryStorage(init: Record<string, string> = {}, failWrites = false) {
  const data = new Map(Object.entries(init))
  return {
    get length() { return data.size },
    clear: () => data.clear(),
    getItem: (k: string) => data.get(k) ?? null,
    key: (i: number) => [...data.keys()][i] ?? null,
    removeItem: (k: string) => void data.delete(k),
    setItem: (k: string, v: string) => {
      if (failWrites) throw new Error('QuotaExceededError')
      data.set(k, v)
    },
  }
}

const v2Case = {
  id: 'SP-007', title: 'Mitt ärende', area: 'Matematik', grade: 'Årskurs 4', status: 'Väntar på underlag', priority: 'Låg', owner: 'Jag',
  updatedAt: '2026-12-01T08:00:00.000Z', followUpDate: '2026-12-20', next: 'Ring', phase: 3, notes: 'rad 1\nC:\\ny mapp', questions: ['Varför?'],
}

describe('arbetsytan', () => {
  it('sparas och läses tillbaka utan att något ändras', () => {
    const storage = memoryStorage()
    const original = createSeedWorkspace(NOW)
    expect(saveWorkspace(original, storage)).toBe(true)
    expect(loadWorkspace(storage, NOW)).toEqual(original)
    expect(storage.getItem(BACKUP_KEY)).toBeNull()
  })

  it('tar med alla fält från version 2 och lägger till ägare', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 2, cases: [v2Case] }) })
    const w = loadWorkspace(storage, NOW)
    expect(w.cases).toEqual([{ ...v2Case, questionsDone: [], studentId: null, orgId: 'local-org', ownerId: 'local-user' }])
    expect(w.students).toEqual([])
    expect(storage.getItem(BACKUP_KEY)).toBeNull()
  })

  it('behåller en tom ärendelista i stället för att visa exempeldata', () => {
    const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ version: 2, cases: [] }) })
    expect(loadWorkspace(storage, NOW).cases).toEqual([])
  })
})

describe('skydd mot dataförlust', () => {
  it.each([
    ['trasig JSON', '{trasig'],
    ['fel format', '{"cases":"nej"}'],
    ['en oläsbar post', JSON.stringify({ version: 2, cases: [v2Case, { title: 'utan id' }] })],
    ['en nyare version', JSON.stringify({ version: SCHEMA_VERSION + 1, cases: [v2Case] })],
  ])('säkerhetskopierar vid %s', (_, stored) => {
    const storage = memoryStorage({ [STORAGE_KEY]: stored })
    loadWorkspace(storage, NOW)
    expect(storage.getItem(BACKUP_KEY)).toBe(stored)
  })

  it('behåller 1.0-data när den nya inte går att spara', () => {
    const storage = memoryStorage({ 'sph-cases': JSON.stringify([v2Case]) }, true)
    expect(loadWorkspace(storage, NOW).cases).toHaveLength(1)
    expect(storage.getItem('sph-cases')).not.toBeNull()
  })

  it('startar med exempeldata när webbläsaren nekar lagring', () => {
    expect(loadWorkspace(null, NOW).cases).toHaveLength(6)
    expect(saveWorkspace(createSeedWorkspace(NOW), null)).toBe(false)
  })

  it('säger till när det inte går att spara', () => {
    expect(saveWorkspace(createSeedWorkspace(NOW), memoryStorage({}, true))).toBe(false)
  })
})

describe('kopplingar', () => {
  it('rensar det som pekar på en elev som inte finns', () => {
    const seed = createSeedWorkspace(NOW)
    const w = sanitizeWorkspace({ ...seed, students: seed.students.filter((s) => s.id !== 'demo-elev-a') }, NOW)!
    expect(w.goals.map((g) => g.id)).toEqual(['demo-mal-2'])
    expect(w.measurements.map((m) => m.id)).toEqual(['demo-matt-4'])
    expect(w.interventions.map((i) => i.id)).toEqual(['demo-insats-2', 'demo-insats-3'])
    expect(w.cases).toHaveLength(6)
    expect(w.cases.find((c) => c.id === 'SP-023')!.studentId).toBeNull()
    expect(w.reminders[0].link).toBeNull()
  })

  it('avvisar individinsats utan elev och hittar inte på en bedömning', () => {
    const seed = createSeedWorkspace(NOW)
    const [first] = seed.interventions
    const w = sanitizeWorkspace({ ...seed, interventions: [
      { ...first, id: 'utan-elev', scope: { level: 'Individ' } },
      { ...first, id: 'halv-utvärdering', evaluations: [{ date: '2026-12-01', effect: 'x' }] },
    ] }, NOW)!
    expect(w.interventions.map((i) => i.id)).toEqual(['halv-utvärdering'])
    expect(w.interventions[0].evaluations).toEqual([])
  })
})

describe('påminnelser', () => {
  it('samlar ärenden, insatser och egna påminnelser i datumordning', () => {
    expect(collectReminders(createSeedWorkspace(NOW), NOW).map((r) => r.key)).toEqual([
      'case:SP-023', 'case:SP-021', 'reminder:demo-paminnelse-1', 'case:SP-024', 'intervention:demo-insats-1', 'intervention:demo-insats-2', 'case:SP-022',
    ])
  })

  it('tar med mål men hoppar över klart, avslutat och arkiverat', () => {
    const w = createSeedWorkspace(NOW)
    w.cases = []
    w.interventions = w.interventions.map((i) => ({ ...i, status: 'Avslutad' }))
    w.reminders = w.reminders.map((r) => ({ ...r, done: true }))
    w.goals = w.goals.map((g) => ({ ...g, targetDate: '2026-12-10' }))
    w.students = w.students.map((s) => ({ ...s, archived: s.id === 'demo-elev-b' }))
    expect(collectReminders(w, NOW).map((r) => r.key)).toEqual(['goal:demo-mal-1'])
  })
})

describe('poster', () => {
  it('får unika id och ägare', () => {
    const [a, b] = [newRecord(NOW), newRecord(NOW)]
    expect(a.id).not.toBe(b.id)
    expect(a).toMatchObject({ orgId: 'local-org', ownerId: 'local-user', createdAt: NOW.toISOString() })
  })
  it('godkänner bara datum som finns', () => {
    expect(isIsoDate('2026-02-28')).toBe(true)
    expect(isIsoDate('2026-02-31')).toBe(false)
    expect(isIsoDate('2026-13-01')).toBe(false)
  })
})
