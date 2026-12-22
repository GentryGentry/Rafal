import { describe, expect, it } from 'vitest'
import { createSeedWorkspace } from './seed'
import { containsPersonalNumber, describeProgress, measurementsFor, nextAlias, parseDecimal, summarizeStudent, upsert } from './students'

const NOW = new Date(2026, 11, 7)
const seed = createSeedWorkspace(NOW)

describe('elever', () => {
  it('föreslår nästa lediga benämning', () => {
    expect(nextAlias([])).toBe('Elev A')
    expect(nextAlias(seed.students)).toBe('Elev C')
    expect(nextAlias([{ ...seed.students[0], alias: 'elev b' }])).toBe('Elev A')
  })
  it('känner igen personnummer men inte vanliga tal', () => {
    for (const s of ['160203-1234', '20160203-1234', 'Elev 201602031234', '1602031234']) expect(containsPersonalNumber(s)).toBe(true)
    for (const s of ['Elev A', '2026-12-07', 'Årskurs 4', '12345']) expect(containsPersonalNumber(s)).toBe(false)
  })
  it('sammanfattar mål och senaste mätning', () => {
    expect(summarizeStudent('demo-elev-a', seed.goals, seed.measurements)).toEqual({ activeGoals: 1, lastMeasured: '2026-11-30' })
    expect(summarizeStudent('finns-inte', seed.goals, seed.measurements)).toEqual({ activeGoals: 0, lastMeasured: null })
  })
})

describe('mätningar', () => {
  it('sorteras på datum och bara för rätt mål', () => {
    expect(measurementsFor('demo-mal-1', [...seed.measurements].reverse()).map((m) => m.value)).toEqual([64, 70, 73])
  })
  it('tolkar svenska decimaltal', () => {
    expect(parseDecimal(' 72,5 ')).toBe(72.5)
    expect(parseDecimal('0')).toBe(0)
    for (const s of ['', 'abc', '1,2,3', '12 ord']) expect(parseDecimal(s)).toBeNull()
  })
  it('ersätter post med samma id, annars läggs den till', () => {
    expect(upsert([{ id: 'a', n: 1 }], { id: 'a', n: 2 })).toEqual([{ id: 'a', n: 2 }])
    expect(upsert([{ id: 'a' }], { id: 'b' })).toHaveLength(2)
  })
})

describe('progression', () => {
  const up = { unit: 'ord', baseline: 60, target: 80 }
  const down = { unit: 'fel', baseline: 20, target: 5 }
  it('beskriver vägen mot målet', () => {
    expect(describeProgress(up, 70)).toBe('50 % av vägen till målet')
    expect(describeProgress(up, 60)).toBe('Samma nivå som vid start')
    expect(describeProgress(up, 55)).toBe('Längre från målet än vid start')
    expect(describeProgress(up, 79.99)).toBe('99 % av vägen till målet')
    expect(describeProgress(up, 85)).toBe('Målvärdet är nått')
  })
  it('klarar mål där lägre är bättre', () => {
    expect(describeProgress(down, 5)).toBe('Målvärdet är nått')
    expect(describeProgress(down, 25)).toBe('Längre från målet än vid start')
  })
  it('klarar att start och mål är samma', () => {
    expect(describeProgress({ unit: '', baseline: 5, target: 5 }, 5)).toBe('Målvärdet är nått')
    expect(describeProgress({ unit: '', baseline: 5, target: 5 }, 4)).toBe('Avviker från målvärdet')
  })
})
