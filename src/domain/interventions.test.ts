import { describe, expect, it } from 'vitest'
import { addEvaluation, countSessions, goalChange, interventionsForStudent, lastEvaluation, logSession, nextDate, scopeLabel, sortInterventions, startIntervention, summarizeLevel } from './interventions'
import { sanitizeWorkspace } from './sanitize'
import { createSeedWorkspace } from './seed'
import type { Evaluation, Session } from './types'

const NOW = new Date(2026, 11, 7, 22, 30)
const seed = createSeedWorkspace(NOW)
const [reading, group, structure] = seed.interventions
const session = (id: string, date: string, done = true): Session => ({ id, date, done, note: '' })
const evaluation = (decision: Evaluation['decision'], date = '2026-12-07'): Evaluation => ({ date, fidelity: 'Enligt plan', effect: '', decision })

describe('vem insatsen gäller', () => {
  it('visar elev, grupp eller enhet', () => {
    expect([reading, group, structure].map((i) => scopeLabel(i.scope, seed.students))).toEqual(['Elev A', 'Årskurs 2, läsgrupp', 'Arbetslag 4–6'])
  })
  it('tar med gruppinsatser på elevens profil', () => {
    expect(interventionsForStudent('demo-elev-b', seed.interventions)).toEqual([group])
  })
  it('summerar per nivå', () => {
    expect(summarizeLevel('Individ', seed.interventions, NOW)).toEqual({ planned: 0, ongoing: 1, toEvaluate: 1 })
    expect(summarizeLevel('Grupp', seed.interventions, NOW)).toEqual({ planned: 1, ongoing: 0, toEvaluate: 0 })
  })
  it('sorterar pågående före planerade', () => {
    expect(sortInterventions(seed.interventions)).toEqual([reading, structure, group])
  })
})

describe('genomförande', () => {
  it('räknar tillfällen, även bara dem sedan senaste utvärderingen', () => {
    const sessions = [session('a', '2026-11-01'), session('b', '2026-11-10'), session('c', '2026-11-11', false)]
    expect(countSessions(sessions)).toEqual({ done: 2, total: 3 })
    expect(countSessions(sessions, '2026-11-01')).toEqual({ done: 1, total: 2 })
  })
  it('startar en planerad insats vid första genomförda tillfället', () => {
    expect(logSession(group, session('a', '2026-12-07', false)).status).toBe('Planerad')
    expect(logSession(group, session('a', '2026-12-07'))).toMatchObject({ status: 'Pågår', startDate: '2026-12-07' })
  })
  it('behåller ett startdatum som redan har passerat', () => {
    expect(startIntervention(group, '2026-12-07').startDate).toBe('2026-12-07')
    expect(startIntervention({ ...group, startDate: '2026-11-02' }, '2026-12-07').startDate).toBe('2026-11-02')
  })
  it('ersätter ett tillfälle som ändras', () => {
    const once = logSession(structure, session('a', '2026-12-01'))
    expect(logSession(once, session('a', '2026-12-02')).sessions).toEqual([session('a', '2026-12-02')])
  })
  it('bevakar starten först och utvärderingen sedan', () => {
    expect(nextDate(group)?.label).toBe('Start')
    expect(nextDate(reading)?.label).toBe('Utvärdering')
    expect(nextDate({ ...reading, status: 'Avslutad' })).toBeNull()
  })
})

describe('utvärdering', () => {
  it('låter beslutet styra status och nästa datum', () => {
    expect(addEvaluation(reading, evaluation('Avsluta'), '2027-01-10')).toMatchObject({ status: 'Avslutad', followUpDate: null })
    expect(addEvaluation(group, evaluation('Justera'), '2027-01-10')).toMatchObject({ status: 'Pågår', followUpDate: '2027-01-10' })
  })
  it('hittar den senaste efter datum', () => {
    expect(lastEvaluation({ ...reading, evaluations: [evaluation('Avsluta'), evaluation('Justera', '2026-01-01')] })?.decision).toBe('Avsluta')
    expect(lastEvaluation(group)).toBeNull()
  })
  it('jämför målet med sista mätningen före start', () => {
    const [goal, textGoal] = seed.goals
    // Mätt 64 före start, därefter 70 och 73.
    expect(goalChange(reading, goal, seed.measurements)).toEqual({ from: 64, to: 73, unit: 'ord per minut' })
    expect(goalChange({ ...reading, startDate: '2026-01-01' }, goal, seed.measurements)?.from).toBe(62)
    expect(goalChange({ ...reading, startDate: '2026-12-07' }, goal, seed.measurements)).toBeNull()
    expect(goalChange(reading, textGoal, seed.measurements)).toBeNull()
  })
})

it('läser insatser som sparades innan tillfällen fanns', () => {
  const { sessions: _s, frequency: _f, ...old } = reading
  const w = sanitizeWorkspace({ ...seed, interventions: [old, { ...group, sessions: [session('ok', '2026-12-01'), { id: 'x', date: '2026-12-01' }] }] }, NOW)!
  expect(w.interventions[0]).toEqual({ ...reading, sessions: [], frequency: '' })
  expect(w.interventions[1].sessions.map((s) => s.id)).toEqual(['ok'])
})
