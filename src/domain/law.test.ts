import { describe, expect, it } from 'vitest'
import { currentSections, searchLaw, sectionLabel, upcomingVersions, type Law } from './law'
import skollag from './skollag.json'

const law: Law = skollag
const today = '2027-01-02'
const now = currentSections(law, today)
const top = (q: string, n = 5) => searchLaw(now, q).slice(0, n).map(sectionLabel)

describe('skollagen', () => {
  it('har en enda lydelse per paragraf varje dag', () => {
    for (const day of [today, '2027-07-01', '2028-07-01', '2028-07-02']) {
      const ids = currentSections(law, day).map(sectionLabel)
      expect(new Set(ids).size).toBe(ids.length)
    }
  })

  it('byter lydelse när en ändring börjar gälla', () => {
    const text = (day: string) => currentSections(law, day).find((s) => s.chapter === '3' && s.number === '7')!.text
    expect(text('2028-06-30')).toContain('extra anpassningar')
    expect(text('2028-07-01')).toContain('betyget E')
    expect(text('2028-07-02')).toContain('betyget 4')
    expect(upcomingVersions(law, { chapter: '3', number: '7' }, today)).toHaveLength(2)
  })

  it('hittar på böjda ord, paragraf och kapitel', () => {
    expect(top('åtgärdsprogrammet')).toContain('3 kap. 9 §')
    expect(top('anpassad studiegång', 2)).toContain('3 kap. 12 §')
    expect(top('elevhälsan')).toContain('2 kap. 25 §')
    expect(top('3 kap. 7 §')).toEqual(['3 kap. 7 §'])
    expect(top('3 kap 12 a')).toEqual(['3 kap. 12 a §'])
    expect(searchLaw(now, '5 kap.').every((s) => s.chapter === '5')).toBe(true)
    expect(searchLaw(now, 'xylofon')).toEqual([])
  })
})
