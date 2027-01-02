import type { Intervention, InterventionScope, IsoDate, Student } from './types'

/** Eleverna insatsen gäller. Tom lista på organisationsnivå. */
export function scopeStudentIds(scope: InterventionScope): string[] {
  switch (scope.level) {
    case 'Individ': return [scope.studentId]
    case 'Grupp': return scope.studentIds
    case 'Organisation': return []
  }
}

/** Vem insatsen gäller, i klartext. */
export function scopeLabel(scope: InterventionScope, students: Student[]): string {
  switch (scope.level) {
    case 'Individ': return students.find((s) => s.id === scope.studentId)?.alias ?? 'Okänd elev'
    case 'Grupp': return scope.group || 'Namnlös grupp'
    case 'Organisation': return scope.unit || 'Hela skolan'
  }
}

export function interventionsForStudent(studentId: string, interventions: Intervention[]): Intervention[] {
  return interventions.filter((i) => scopeStudentIds(i.scope).includes(studentId))
}

/** Pågående först, sedan planerade och avslutade. Inom varje grupp närmast uppföljning först. */
export function sortInterventions(list: Intervention[]): Intervention[] {
  const rank = { Pågår: 0, Planerad: 1, Avslutad: 2 }
  return [...list].sort((a, b) => rank[a.status] - rank[b.status] || (a.followUpDate ?? '9999').localeCompare(b.followUpDate ?? '9999'))
}

/** Datumet som gäller härnäst: starten för en planerad insats, annars utvärderingen. */
export function nextDate(i: Intervention): { date: IsoDate; label: 'Start' | 'Utvärdering' } | null {
  if (i.status === 'Avslutad') return null
  if (i.status === 'Planerad' && i.startDate) return { date: i.startDate, label: 'Start' }
  return i.followUpDate ? { date: i.followUpDate, label: 'Utvärdering' } : null
}

/** Startar insatsen. Ett startdatum som redan har passerat står kvar. */
export function startIntervention(i: Intervention, on: IsoDate): Intervention {
  return { ...i, status: 'Pågår', startDate: i.startDate && i.startDate < on ? i.startDate : on }
}

/** Insatsen är utvärderad i Prorenata: nästa datum sätts här, eller null när den är klar. */
export function finishIntervention(i: Intervention, nextFollowUp: IsoDate | null): Intervention {
  return { ...i, status: nextFollowUp ? 'Pågår' : 'Avslutad', followUpDate: nextFollowUp }
}
