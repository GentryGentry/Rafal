import { describe, expect, it } from 'vitest'
import { parseHash, toHash } from '../routing'
import { recordFollowUp } from './cases'
import { addDays, toIsoDate } from './dates'
import { collectStudents, collectTodo, collectUndated, groupAgenda } from './overview'
import { createSeedWorkspace } from './seed'
import type { CaseItem } from './types'

const NOW = new Date(2026, 11, 7, 22, 30)
const day = (n: number) => toIsoDate(addDays(NOW, n))
const seed = () => createSeedWorkspace(NOW)
const caseWith = (patch: Partial<CaseItem>): CaseItem => ({ ...seed().cases[0], ...patch })

describe('Att göra, i datumordning', () => {
  it('visar allt med datum en gång, tidigast först', () => {
    const items = collectTodo(seed(), NOW)
    expect(items.map((i) => i.key)).toEqual([
      'case:SP-023', 'case:SP-021', 'reminder:demo-paminnelse-1', 'case:SP-024', 'intervention:demo-insats-1', 'intervention:demo-insats-2', 'case:SP-022', 'intervention:demo-insats-3', 'case:SP-020',
    ])
    const { overdue, today, week, later } = groupAgenda(items, NOW)
    expect([...overdue, ...today, ...week, ...later]).toEqual(items)
  })

  it('delar upp vid rätt dag', () => {
    const w = { ...seed(), interventions: [], reminders: [], cases: [-1, 0, 1, 7, 8].map((n) => caseWith({ id: `c${n}`, followUpDate: day(n) })) }
    const groups = groupAgenda(collectTodo(w, NOW), NOW)
    expect(Object.values(groups).map((g) => g.map((i) => i.link?.id))).toEqual([['c-1'], ['c0'], ['c1', 'c7'], ['c8']])
  })

  it('sätter hög prioritet först samma dag, men aldrig före ett tidigare datum', () => {
    const w = { ...seed(), interventions: [], reminders: [], cases: [
      caseWith({ id: 'normal', priority: 'Normal', followUpDate: day(2) }), caseWith({ id: 'hög', priority: 'Hög', followUpDate: day(2) }), caseWith({ id: 'tidig', priority: 'Låg', followUpDate: day(1) }),
    ] }
    expect(collectTodo(w, NOW).map((i) => i.link?.id)).toEqual(['tidig', 'hög', 'normal'])
  })

  it('säger vilken elev det gäller', () => {
    expect(collectTodo(seed(), NOW)[0]).toMatchObject({ context: 'Elev A · Uppföljning av stödinsatser · SP-023', studentIds: ['demo-elev-a'] })
  })
})

describe('Saknar datum', () => {
  it('fångar det som annars inte syns i listan', () => {
    const w = seed()
    expect(collectUndated(w).map((u) => u.link.id)).toEqual(['SP-019'])
    w.cases = [caseWith({ followUpDate: null, status: 'Avslutat' })]
    w.interventions = w.interventions.map((i) => ({ ...i, startDate: null, followUpDate: null }))
    expect(collectUndated(w).map((u) => u.link.id)).toEqual(['demo-insats-1', 'demo-insats-2', 'demo-insats-3'])
  })

  it('allt som pågår finns antingen i datumlistan eller här', () => {
    const w = seed()
    const keys = [...collectTodo(w, NOW), ...collectUndated(w)].map((x) => x.link?.id)
    for (const x of [...w.cases, ...w.interventions]) expect(keys).toContain(x.id)
  })
})

describe('Alla elever', () => {
  it('visar varje elev en gång, närmast datum först', () => {
    expect(collectStudents(seed(), NOW).map((s) => [s.student.alias, s.openCases, s.interventions, s.next?.key])).toEqual([
      ['Elev A', 1, 1, 'case:SP-023'], ['Elev C', 1, 0, 'case:SP-024'], ['Elev B', 1, 1, 'intervention:demo-insats-2'], ['Elev D', 1, 0, 'case:SP-020'], ['Elev E', 1, 0, undefined], ['Elev F', 0, 0, undefined],
    ])
  })
})

describe('när något är gjort', () => {
  const before = caseWith({ notes: 'Tidigare', status: 'Behöver följas upp', followUpDate: day(-2) })

  it('sätter nytt datum och lämnar spår av det gamla', () => {
    const after = recordFollowUp(before, { note: '', next: 'Ring', nextDate: day(28) }, NOW)
    expect(after).toMatchObject({ status: 'Pågår', next: 'Ring', followUpDate: day(28) })
    expect(after.notes).toBe('Tidigare\n\n7 dec. 2026 · Nytt datum 4 jan. 2027, var 5 dec. 2026')
  })

  it('avslutar ärendet utan nytt datum', () => {
    const after = recordFollowUp(before, { note: 'Klart', next: '', nextDate: null }, NOW)
    expect(after).toMatchObject({ status: 'Avslutat', followUpDate: null })
    expect(after.notes).toBe('Tidigare\n\n7 dec. 2026 · Ärendet avslutades\nKlart')
  })
})

describe('adresser', () => {
  it('klarar tur och retur för sidor med å, ä, ö och öppna poster', () => {
    const route = { nav: 'Ärenden', trail: [{ kind: 'case' as const, id: 'SP-022' }, { kind: 'student' as const, id: 'a/b ö' }] }
    expect(toHash(route)).toBe('#/arenden/arende/SP-022/elev/a%2Fb%20%C3%B6')
    expect(parseHash(toHash(route))).toEqual(route)
  })

  it.each(['', '#/', '#/finns-inte/arende/1', '#/matematik'])('leder %s till översikten', (hash) => {
    expect(parseHash(hash)).toEqual({ nav: 'Översikt', trail: [] })
  })

  it('tål trasiga adresser', () => {
    expect(parseHash('#/elever/elev/%E0%A4%A').trail).toEqual([])
  })
})
