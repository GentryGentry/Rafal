import { describe, expect, it } from 'vitest'
import { parseHash, toHash } from '../routing'
import { recordFollowUp } from './cases'
import { addDays, toIsoDate } from './dates'
import { collectAtRisk, collectGoalChecks, groupAgenda } from './overview'
import { collectReminders } from './reminders'
import { createSeedWorkspace } from './seed'
import type { CaseItem } from './types'

const NOW = new Date(2026, 11, 7, 22, 30)
const day = (n: number) => toIsoDate(addDays(NOW, n))
const seed = () => createSeedWorkspace(NOW)
const caseWith = (patch: Partial<CaseItem>): CaseItem => ({ ...seed().cases[0], ...patch })

describe('Att göra nu', () => {
  it('delar upp allt utan att tappa eller dubblera något', () => {
    const items = collectReminders(seed(), NOW)
    const { overdue, week, later } = groupAgenda(items, NOW)
    expect([...overdue, ...week, ...later]).toEqual(items)
    expect(overdue.map((i) => i.link?.id)).toEqual(['SP-023'])
    expect(later.every((i) => i.dueDate > day(7))).toBe(true)
  })
})

describe('Riskerar att glömmas', () => {
  const risk = (patch: Partial<CaseItem>) => collectAtRisk({ ...seed(), cases: [caseWith(patch)], interventions: [] }, NOW)

  it('lyfter ärendet i exempeldatan som saknar datum', () => {
    expect(collectAtRisk(seed(), NOW).map((r) => r.link.id)).toEqual(['SP-019'])
  })

  it.each([
    ['utan datum', { followUpDate: null }, 1],
    ['orört i 30 dagar med datum långt fram', { followUpDate: day(60), updatedAt: addDays(NOW, -30).toISOString() }, 1],
    ['orört i 29 dagar med datum långt fram', { followUpDate: day(60), updatedAt: addDays(NOW, -29).toISOString() }, 0],
    ['orört länge men redan i Att göra nu', { followUpDate: day(3), updatedAt: addDays(NOW, -90).toISOString() }, 0],
    ['avslutat', { followUpDate: null, status: 'Avslutat' }, 0],
  ] as [string, Partial<CaseItem>, number][])('%s', (_, patch, count) => {
    expect(risk(patch)).toHaveLength(count)
  })
})

describe('Elevernas mål', () => {
  it('visar det som väntat längst på mätning först, och hoppar över arkiverade elever', () => {
    const w = seed()
    expect(collectGoalChecks(w, NOW).map((g) => [g.goal.id, g.latest, g.stale])).toEqual([['demo-mal-2', null, false], ['demo-mal-1', 73, false]])
    expect(collectGoalChecks(w, addDays(NOW, 14)).map((g) => g.stale)).toEqual([true, false])
    expect(collectGoalChecks({ ...w, students: w.students.map((s) => ({ ...s, archived: true })) }, NOW)).toEqual([])
  })
})

describe('uppföljning', () => {
  const before = caseWith({ notes: 'Tidigare', status: 'Behöver följas upp', followUpDate: day(-2) })

  it('sparar vad som kom fram och tar bort den manuella flaggan', () => {
    const after = recordFollowUp(before, { outcome: 'Fungerar bättre', next: 'Ring', nextDate: day(28) }, NOW)
    expect(after).toMatchObject({ status: 'Pågår', next: 'Ring', followUpDate: day(28) })
    expect(after.notes).toBe('Tidigare\n\n7 dec. 2026 · Uppföljning\nFungerar bättre')
  })

  it('lämnar spår när datumet bara flyttas, och ändrar inte status', () => {
    const after = recordFollowUp(before, { outcome: '', next: before.next, nextDate: day(5) }, NOW)
    expect(after.status).toBe('Behöver följas upp')
    expect(after.notes).toBe('Tidigare\n\n7 dec. 2026 · Uppföljningen flyttades från 5 dec. 2026 till 12 dec. 2026')
  })
})

describe('adresser', () => {
  it('klarar tur och retur för sidor med å, ä, ö och öppna poster', () => {
    const route = { nav: 'Läs och skriv', trail: [{ kind: 'case' as const, id: 'SP-022' }, { kind: 'student' as const, id: 'a/b ö' }] }
    expect(toHash(route)).toBe('#/las-och-skriv/arende/SP-022/elev/a%2Fb%20%C3%B6')
    expect(parseHash(toHash(route))).toEqual(route)
  })

  it.each(['', '#/', '#/finns-inte/arende/1'])('leder %s till översikten', (hash) => {
    expect(parseHash(hash)).toEqual({ nav: 'Översikt', trail: [] })
  })

  it('tål trasiga adresser', () => {
    expect(parseHash('#/elever/elev/%E0%A4%A').trail).toEqual([])
  })
})
