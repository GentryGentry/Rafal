import { describe, expect, it } from 'vitest'
import { createSeedWorkspace } from './seed'
import { withEarlierData } from './testdata'
import { containsPersonalNumber, measurementsFor, nextAlias, upsert } from './students'

const NOW = new Date(2026, 11, 7)
const seed = createSeedWorkspace(NOW)

describe('elever', () => {
  it('föreslår nästa lediga benämning', () => {
    expect(nextAlias([])).toBe('Elev A')
    expect(nextAlias(seed.students)).toBe('Elev G')
    expect(nextAlias([{ ...seed.students[0], alias: 'elev b' }])).toBe('Elev A')
  })
  it('känner igen personnummer men inte vanliga tal', () => {
    for (const s of ['160203-1234', '20160203-1234', 'Elev 201602031234', '1602031234']) expect(containsPersonalNumber(s)).toBe(true)
    for (const s of ['Elev A', '2026-12-07', 'Årskurs 4', '12345']) expect(containsPersonalNumber(s)).toBe(false)
  })
})

describe('mätningar', () => {
  it('sorteras på datum och bara för rätt mål', () => {
    expect(measurementsFor('mal-1', [...withEarlierData(seed).measurements].reverse()).map((m) => m.value)).toEqual([64, 70, 73])
  })
  it('ersätter post med samma id, annars läggs den till', () => {
    expect(upsert([{ id: 'a', n: 1 }], { id: 'a', n: 2 })).toEqual([{ id: 'a', n: 2 }])
    expect(upsert([{ id: 'a' }], { id: 'b' })).toHaveLength(2)
  })
})
