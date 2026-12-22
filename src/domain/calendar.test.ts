import { describe, expect, it } from 'vitest'
import { monthWeeks, shiftMonth, weekNumber } from './calendar'
import { collectDated, collectReminders } from './reminders'
import { createSeedWorkspace } from './seed'

const NOW = new Date(2026, 11, 7, 22, 30)

describe('kalendern', () => {
  it('räknar veckor som i svenska almanackor', () => {
    expect(['2026-12-22', '2026-12-31', '2027-01-03', '2027-01-04', '2024-12-30', '2026-03-29', '2026-10-26'].map(weekNumber)).toEqual([52, 53, 53, 1, 1, 13, 44])
  })
  it('visar hela veckor från måndag', () => {
    const weeks = monthWeeks('2026-12-15')
    expect(weeks.map((w) => w.number)).toEqual([49, 50, 51, 52, 53])
    expect([weeks[0].days[0], weeks.at(-1)!.days[6]]).toEqual(['2026-11-30', '2027-01-03'])
    // Februari 2027 börjar på en måndag och har exakt fyra veckor.
    expect(monthWeeks('2027-02-01')).toHaveLength(4)
  })
  it('ger varje dag en gång även när klockan ställs om', () => {
    for (const month of ['2026-03-01', '2026-10-01']) {
      const days = monthWeeks(month).flatMap((w) => w.days)
      expect(new Set(days).size).toBe(days.length)
    }
  })
  it('byter månad över årsskiftet', () => {
    expect([shiftMonth('2026-12-31', 1), shiftMonth('2027-01-31', -1), shiftMonth('2027-01-31', 1)]).toEqual(['2027-01-01', '2026-12-01', '2027-02-01'])
  })
})

describe('det som har datum', () => {
  it('tar med det som ligger långt fram, vilket påminnelserna inte gör', () => {
    const w = createSeedWorkspace(NOW)
    const later = collectDated(w, NOW).filter((i) => i.state === 'planned').map((i) => i.key)
    expect(later).toEqual(['intervention:demo-insats-3', 'case:SP-020', 'goal:demo-mal-1', 'goal:demo-mal-2'])
    expect(collectReminders(w, NOW).some((i) => later.includes(i.key))).toBe(false)
  })
  it('behåller avbockade påminnelser i kalendern men påminner inte om dem', () => {
    const w = createSeedWorkspace(NOW)
    w.reminders = w.reminders.map((r) => ({ ...r, done: true }))
    const key = 'reminder:demo-paminnelse-1'
    expect(collectDated(w, NOW).find((i) => i.key === key)).toMatchObject({ done: true, context: 'Egen påminnelse · Elev A' })
    expect(collectReminders(w, NOW).some((i) => i.key === key)).toBe(false)
  })
})
