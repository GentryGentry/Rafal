import { describe, expect, it } from 'vitest'
import { filterCases, followUpState, nextCaseId, sortCases } from './cases'
import { daysUntil, formatDue, toIsoDate } from './dates'
import { createSeedCases, createSeedWorkspace } from './seed'
import { loadWorkspace, sanitizeCase, STORAGE_KEY } from './storage'
import type { CaseItem } from './types'

const NOW = new Date(2026, 11, 7, 22, 30) // sen kväll: fångar UTC-buggar

function memoryStorage(init: Record<string, string> = {}): Storage {
  const data = new Map(Object.entries(init))
  return {
    get length() { return data.size },
    clear: () => data.clear(),
    getItem: (k) => data.get(k) ?? null,
    key: (i) => [...data.keys()][i] ?? null,
    removeItem: (k) => void data.delete(k),
    setItem: (k, v) => void data.set(k, v),
  }
}

const base = (over: Partial<CaseItem>): CaseItem => ({ ...createSeedCases(NOW)[0], ...over })

describe('datum', () => {
  it('använder lokalt datum, inte UTC', () => {
    expect(toIsoDate(NOW)).toBe('2026-12-07')
  })
  it('räknar dagar till och från', () => {
    expect(daysUntil('2026-12-07', NOW)).toBe(0)
    expect(daysUntil('2026-12-10', NOW)).toBe(3)
    expect(daysUntil('2026-12-05', NOW)).toBe(-2)
    expect(formatDue('2026-12-05', NOW)).toBe('2 dagar försenad')
    expect(formatDue('2026-12-08', NOW)).toBe('Imorgon')
  })
})

describe('uppföljning', () => {
  it('klassar försenade, snart och planerade', () => {
    expect(followUpState(base({ followUpDate: '2026-12-01' }), NOW)).toBe('overdue')
    expect(followUpState(base({ followUpDate: '2026-12-20' }), NOW)).toBe('due-soon')
    expect(followUpState(base({ followUpDate: '2027-02-01' }), NOW)).toBe('planned')
    expect(followUpState(base({ followUpDate: null }), NOW)).toBe('none')
  })
  it('ignorerar avslutade ärenden', () => {
    expect(followUpState(base({ followUpDate: '2026-12-01', status: 'Avslutat' }), NOW)).toBe('none')
  })
})

describe('ärenden', () => {
  const cases = createSeedCases(NOW)
  it('skapar nästa id', () => {
    expect(nextCaseId(cases)).toBe('SP-025')
    expect(nextCaseId([])).toBe('SP-001')
  })
  it('filtrerar på status, elev och fritext', () => {
    const students = createSeedWorkspace(NOW).students
    expect(filterCases(cases, { query: 'elev c', status: 'Alla' }, students).map((c) => c.id)).toEqual(['SP-024'])
    const closed = cases.map((c) => (c.id === 'SP-024' ? { ...c, status: 'Avslutat' as const } : c))
    expect(filterCases(closed, { query: '', status: 'Öppna' })).toHaveLength(5)
    expect(filterCases(cases, { query: 'läsflyt', status: 'Alla' })).toHaveLength(0)
    expect(filterCases(cases, { query: 'sp-02', status: 'Pågår' }).every((c) => c.status === 'Pågår')).toBe(true)
  })
  it('sorterar på uppföljning med odaterade sist', () => {
    const sorted = sortCases(cases, 'followUp')
    expect(sorted[0].id).toBe('SP-023')
    expect(sorted.at(-1)!.id).toBe('SP-019')
  })
})

describe('lagring', () => {
  it('ger exempeldata vid tom eller trasig lagring', () => {
    expect(loadWorkspace(memoryStorage(), NOW).cases).toHaveLength(6)
    expect(loadWorkspace(memoryStorage({ [STORAGE_KEY]: '{trasig' }), NOW).cases).toHaveLength(6)
  })
  it('migrerar version 1-data och lagar bokstavliga \\n', () => {
    const v1 = [{ id: 'SP-001', title: 'Gammalt', status: 'Pågår', priority: 'Hög', updated: 'Idag', phase: 99, notes: 'a\\n\\nb', questions: [] }]
    const storage = memoryStorage({ 'sph-cases': JSON.stringify(v1) })
    const [c] = loadWorkspace(storage, NOW).cases
    expect(c.notes).toBe('a\n\nb')
    expect(c.phase).toBe(7)
    expect(c.followUpDate).toBeNull()
    expect(storage.getItem('sph-cases')).toBeNull()
    expect(storage.getItem(STORAGE_KEY)).not.toBeNull()
  })
  it('kastar poster utan id', () => {
    expect(sanitizeCase({ title: 'x' })).toBeNull()
  })
})
