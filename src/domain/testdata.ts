import { LOCAL_OWNERSHIP, type Workspace } from './types'

const base = (id: string) => ({ ...LOCAL_OWNERSHIP, id, createdAt: '2026-09-28T10:00:00.000Z', updatedAt: '2026-12-07T10:00:00.000Z' })

/** En arbetsyta som den såg ut i version 3, när mål, mätningar och utvärderingar skrevs i DASH. Bara för tester. */
export function withEarlierData(w: Workspace): Workspace {
  return {
    ...w,
    students: w.students.map((s) => (s.id === 'demo-elev-a' ? { ...s, currentState: 'Tappar flyt', strengths: 'Nyfiken', developmentAreas: ['Läsflyt'] } : s)),
    goals: [
      { ...base('mal-1'), studentId: 'demo-elev-a', area: 'Läs och skriv', description: 'Läsa en okänd text', status: 'Aktivt', targetDate: '2026-12-10', metric: { unit: 'ord per minut', baseline: 62, target: 85 } },
      { ...base('mal-2'), studentId: 'demo-elev-b', area: 'Läs och skriv', description: 'Läsa vanliga ord', status: 'Uppnått', targetDate: '2026-12-11', metric: null },
      { ...base('mal-3'), studentId: 'demo-elev-b', area: 'Läs och skriv', description: 'Utan datum', status: 'Aktivt', targetDate: null, metric: null },
    ],
    measurements: [
      { ...base('matt-1'), goalId: 'mal-1', date: '2026-10-12', value: 64, observation: 'Lugn miljö' },
      { ...base('matt-2'), goalId: 'mal-1', date: '2026-11-09', value: 70, observation: '' },
      { ...base('matt-3'), goalId: 'mal-1', date: '2026-11-30', value: 73, observation: '' },
    ],
    interventions: w.interventions.map((i) => (i.id === 'demo-insats-1' ? {
      ...i, purpose: 'Öka läsflytet', frequency: '3 pass', goalIds: ['mal-1'], sessions: [{ id: 't1', date: '2026-11-25', done: false, note: 'Vikarie' }],
      evaluations: [{ date: '2026-11-26', fidelity: 'Delvis', effect: 'Bättre', decision: 'Fortsätt' }],
    } : i)),
  }
}
