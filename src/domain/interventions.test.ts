import { describe, expect, it } from 'vitest'
import { finishIntervention, interventionsForStudent, nextDate, scopeLabel, sortInterventions, startIntervention } from './interventions'
import { sanitizeWorkspace } from './sanitize'
import { createSeedWorkspace } from './seed'
import { withEarlierData } from './testdata'

const NOW = new Date(2026, 11, 7, 22, 30)
const seed = createSeedWorkspace(NOW)
const [reading, group, structure] = seed.interventions

describe('vem insatsen gäller', () => {
  it('visar elev, grupp eller enhet', () => {
    expect([reading, group, structure].map((i) => scopeLabel(i.scope, seed.students))).toEqual(['Elev A', 'Årskurs 2, läsgrupp', 'Arbetslag 4–6'])
  })
  it('tar med gruppinsatser på elevens sida', () => {
    expect(interventionsForStudent('demo-elev-b', seed.interventions)).toEqual([group])
  })
  it('sorterar pågående före planerade', () => {
    expect(sortInterventions(seed.interventions)).toEqual([reading, structure, group])
  })
})

describe('datum', () => {
  it('behåller ett startdatum som redan har passerat', () => {
    expect(startIntervention(group, '2026-12-07').startDate).toBe('2026-12-07')
    expect(startIntervention({ ...group, startDate: '2026-11-02' }, '2026-12-07').startDate).toBe('2026-11-02')
  })
  it('bevakar starten först och utvärderingen sedan', () => {
    expect(nextDate(group)?.label).toBe('Start')
    expect(nextDate(reading)?.label).toBe('Utvärdering')
    expect(nextDate({ ...reading, status: 'Avslutad' })).toBeNull()
  })
  it('får nytt datum eller avslutas, och behåller det som skrevs tidigare', () => {
    const old = withEarlierData(seed).interventions[0]
    expect(finishIntervention(old, '2027-01-10')).toEqual({ ...old, status: 'Pågår', followUpDate: '2027-01-10' })
    expect(finishIntervention(old, null)).toEqual({ ...old, status: 'Avslutad', followUpDate: null })
  })
})

it('läser insatser som sparades innan tillfällen fanns', () => {
  const { sessions: _s, frequency: _f, ...old } = reading
  const w = sanitizeWorkspace({ ...seed, interventions: [old] }, NOW)!
  expect(w.interventions[0]).toEqual({ ...reading, sessions: [], frequency: '' })
})
