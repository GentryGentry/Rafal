import { describe, expect, it } from 'vitest'
import { composePrompt, summarize } from './prompt'
import { createSeedWorkspace } from './seed'
import { newRecord } from './records'
import type { Workspace } from './types'

function workspace(): Workspace {
  const w = createSeedWorkspace()
  const [a, b] = w.students
  const student = { ...a, alias: 'Elev A', currentState: 'Elev A tappar instruktioner', strengths: 'Förklarar muntligt' }
  const item = { ...w.cases[0], studentId: a.id, title: 'Läsning', notes: 'Satt med Elev B, inte Elev AB', next: 'Ring hem' }
  const base = { ...newRecord(), purpose: '', frequency: '', status: 'Pågår' as const, startDate: null, followUpDate: null, goalIds: [], sessions: [], evaluations: [], responsible: 'Karin Läraresson' }
  return {
    cases: [item, { ...w.cases[1], studentId: b.id, title: 'Annans ärende' }, { ...w.cases[2], id: 'X-2', studentId: a.id, title: 'Matematik' }],
    students: [student, { ...b, alias: 'Elev B' }],
    goals: [], measurements: [],
    interventions: [
      { ...base, id: 'i1', title: 'Lästräning', caseId: item.id, scope: { level: 'Grupp', group: 'Tigrarna', studentIds: [a.id, b.id] } },
      { ...base, id: 'i2', title: 'Annans insats', caseId: null, scope: { level: 'Individ', studentId: b.id } },
    ],
    reminders: [{ ...newRecord(), title: 'Boka möte om elev a', dueDate: '2027-02-01', done: false, link: { kind: 'student', id: a.id } }],
  }
}

describe('sammanställningen till ChatGPT', () => {
  it('har med allt om eleven och inget om andra elever', () => {
    const w = workspace()
    const text = summarize(w, { student: w.students[0] })
    for (const part of ['eleven tappar instruktioner', 'Förklarar muntligt', 'Läsning', 'Matematik', 'Ring hem', 'Lästräning, i grupp', 'Boka möte om eleven']) expect(text).toContain(part)
    expect(text).not.toContain('Annans')
  })

  it('avslöjar inte benämningar, nummer, gruppnamn eller ansvariga', () => {
    const w = workspace()
    const text = summarize(w, { student: w.students[0] })
    expect(text).toContain('Satt med en annan elev, inte Elev AB')
    for (const secret of ['Elev A ', 'Elev B', w.cases[0].id, 'Tigrarna', 'Karin']) expect(text).not.toContain(secret)
  })

  it('tar bara med ärendet när man utgår från det', () => {
    const w = workspace()
    const text = summarize(w, { item: w.cases[0] })
    expect(text).toContain('eleven tappar instruktioner')
    expect(text).toContain('Lästräning')
    expect(text).not.toContain('Matematik')
  })

  it('börjar med det man vill ha hjälp med', () => {
    const prompt = composePrompt('mote', ' Vad frågar jag hemmet? ', 'Behov\nLäsning')
    expect(prompt).toContain('förbereda ett möte')
    expect(prompt).toContain('Jag undrar särskilt: Vad frågar jag hemmet?')
    expect(prompt.endsWith('Underlag:\n\nBehov\nLäsning')).toBe(true)
    expect(composePrompt('mote', '', 'x')).not.toContain('Jag undrar')
  })
})
