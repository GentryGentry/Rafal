import { describe, expect, it } from 'vitest'
import { searchWorkspace } from './search'
import { createSeedWorkspace } from './seed'
import { parseBackup, serializeWorkspace } from './storage'
import { withEarlierData } from './testdata'

const NOW = new Date(2026, 11, 7, 22, 30)
const seed = withEarlierData(createSeedWorkspace(NOW))
const ids = (query: string) => searchWorkspace(seed, query).map((h) => h.link.id)

describe('sökning', () => {
  it('hittar elever, ärenden och insatser', () => {
    expect(ids('elev a')[0]).toBe('demo-elev-a')
    expect(ids('sp-022')).toEqual(['SP-022'])
    expect(ids('upprepad')).toEqual(['demo-insats-1'])
  })
  it('letar i mål och anteckningar, men visar träff i rubriken först', () => {
    expect(ids('okänd text')).toEqual(['demo-elev-a'])
    expect(ids('LÄS')[0]).toBe('SP-022')
  })
  it('kräver alla ord och ger inget på tom sökning', () => {
    expect(ids('upprepad banan')).toEqual([])
    expect(ids('  ')).toEqual([])
  })
})

describe('säkerhetskopia', () => {
  it('går att läsa in utan att något ändras', () => {
    expect(parseBackup(serializeWorkspace(seed), NOW)).toEqual({ workspace: seed, incomplete: false })
  })
  it('avvisar andra filer', () => {
    expect(parseBackup('hej', NOW)).toBeNull()
    expect(parseBackup('{"a":1}', NOW)).toBeNull()
  })
  it('säger till när något inte gick att läsa', () => {
    const broken = JSON.stringify({ ...JSON.parse(serializeWorkspace(seed)), students: [...seed.students, { id: 1 }] })
    expect(parseBackup(broken, NOW)).toMatchObject({ incomplete: true })
  })
})
