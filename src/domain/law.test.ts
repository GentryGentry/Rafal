import { describe, expect, it } from 'vitest'
import { caseContext, composeQuestion, instructions } from './assistant'
import { currentSections, searchLaw, sectionLabel, splitReferences, upcomingVersions, type Law } from './law'
import { createSeedWorkspace } from './seed'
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

  it('delar upp hänvisningar i text', () => {
    expect(splitReferences('Se 3 kap. 12 a § och 2 a kap. 5 §.')).toEqual([
      'Se ', { label: '3 kap. 12 a §', chapter: '3', number: '12 a' }, ' och ', { label: '2 a kap. 5 §', chapter: '2 a', number: '5' }, '.',
    ])
  })
})

describe('det som skickas till AI-stödet', () => {
  it('har med reglerna om stöd och kommande ändringar', () => {
    const text = instructions(law, today)
    expect(text).toContain('3 kap. 9 § (Åtgärdsprogram)')
    expect(text).toContain('[Ändras 2028-07-01.')
    expect(text).toContain('[NY, gäller först från 2028-07-01]')
    expect(text).not.toContain('3 kap. 12 a § (')
  })

  it('har med paragrafer som frågan rör', () => {
    expect(composeQuestion('Vad gäller vid frånvaro?', '', law, today)).toContain('7 kap. 19 a §')
    expect(composeQuestion('Hej', '', law, today)).toBe('Hej')
    expect(composeQuestion('Vad bör jag undersöka först?', '', law, today)).toBe('Vad bör jag undersöka först?')
    expect(composeQuestion('Har eleven rätt till studiehandledning?', '', law, today)).toContain('3 kap. 12 i §')
    expect(composeQuestion('Vad måste skolan göra vid kränkande behandling?', '', law, today)).toContain('6 kap. 10 §')
  })

  it('lämnar kvar benämning, ärendenummer och anteckningar i appen', () => {
    const w = createSeedWorkspace()
    const student = { ...w.students[0], alias: 'Elev A' }
    const item = { ...w.cases[0], studentId: student.id, title: 'Läsning för Elev A', next: 'Ring hem till elev a, inte Elev AB', notes: 'hemlig anteckning' }
    const text = caseContext(item, w.interventions, [student])
    expect(text).toContain('Läsning för eleven')
    expect(text).toContain('Ring hem till eleven, inte Elev AB')
    expect(text).not.toContain('hemlig')
    expect(text).not.toContain(item.id)
  })
})
