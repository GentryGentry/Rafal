import { formatFullDate } from './dates'
import { interventionsForStudent, nextDate, sortInterventions } from './interventions'
import { sectionLabel, type Section } from './law'
import { formatNumber, measurementsFor } from './students'
import type { CaseItem, Intervention, Student, Workspace } from './types'

/** Vad man vill ha hjälp med. Blir första stycket i prompten. */
export const HELP_CHOICES = [
  { id: 'insatser', label: 'Förslag på insatser', ask: 'Föreslå pedagogiska insatser på individ-, grupp- och organisationsnivå. Utgå från elevens behov och styrkor, och ta hänsyn till vad som redan är prövat. Beskriv kort hur varje insats genomförs och hur jag märker om den fungerar.' },
  { id: 'undervisning', label: 'Anpassa undervisningen', ask: 'Föreslå hur lärarna kan anpassa undervisningen så att eleven kommer igång, förstår och kan visa vad hen kan. Ge konkreta exempel som går att pröva nästa lektion.' },
  { id: 'mote', label: 'Förbereda ett möte', ask: 'Hjälp mig att förbereda ett möte om eleven. Sammanfatta läget i några korta punkter, föreslå vad mötet behöver komma fram till och ge öppna frågor att ställa.' },
  { id: 'resonera', label: 'Resonera om ärendet', ask: 'Var mitt bollplank. Skilj på vad som är observerat, vad som är en hypotes och vad som behöver undersökas vidare. Börja med de två frågor som är viktigast att få svar på.' },
] as const
export type HelpId = (typeof HELP_CHOICES)[number]['id']

const ROLE = 'Jag är specialpedagog i svensk skola. Svara på svenska, kort och konkret.'
const LIMITS = 'Ställ ingen diagnos och fatta inga beslut om stöd. Säg till om något viktigt saknas i underlaget i stället för att gissa.'

const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Byter ut alla elevers benämningar. Namn som står i fritext går inte att känna igen, därför visas texten innan den kopieras. */
function hideAliases(text: string, students: Student[], own: string | undefined): string {
  return [...students]
    .filter((s) => s.alias.trim())
    .sort((a, b) => b.alias.length - a.alias.length)
    .reduce((t, s) => t.replace(new RegExp(`(?<![\\p{L}\\d])${escape(s.alias.trim())}(?![\\p{L}\\d])`, 'giu'), s.id === own ? 'eleven' : 'en annan elev'), text)
}

const line = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(', ')
const section = (title: string, lines: (string | false | null | undefined)[]) => {
  const filled = lines.filter(Boolean)
  return filled.length ? `${title}\n${filled.join('\n')}` : ''
}

function describeCase(c: CaseItem): string {
  return [
    `- ${line(c.title, c.area, c.status.toLowerCase())}`,
    c.status !== 'Avslutat' && c.next && `  Nästa steg: ${c.next}${c.followUpDate ? ` (${formatFullDate(c.followUpDate)})` : ''}`,
    c.notes.trim() && `  Mina anteckningar: ${c.notes.trim().replace(/\n+/g, '\n  ')}`,
  ].filter(Boolean).join('\n')
}

function describeIntervention(i: Intervention): string {
  const done = i.sessions.filter((s) => s.done).length
  const next = nextDate(i)
  return [
    `- ${line(i.title, i.scope.level === 'Individ' ? 'enskilt' : i.scope.level === 'Grupp' ? 'i grupp' : 'hela skolan eller enheten', i.status.toLowerCase(), i.startDate && i.status !== 'Planerad' && `startade ${formatFullDate(i.startDate)}`, next && `${next.label.toLowerCase()} ${formatFullDate(next.date)}`)}`,
    i.purpose && `  Syfte: ${i.purpose}`,
    i.frequency && `  Omfattning: ${i.frequency}`,
    i.sessions.length > 0 && `  Genomfört: ${done} av ${i.sessions.length} tillfällen`,
    ...i.sessions.filter((s) => s.note).map((s) => `  ${formatFullDate(s.date)}: ${s.note}`),
    ...i.evaluations.map((e) => `  Utvärdering ${formatFullDate(e.date)}: ${[e.effect, `genomförande ${e.fidelity.toLowerCase()}`, `beslut ${e.decision.toLowerCase()}`].filter(Boolean).join(', ')}`),
  ].filter(Boolean).join('\n')
}

/** Allt som finns i DASH om eleven, eller bara det som hör till ett ärende. Utan benämningar, ärendenummer och ansvarigas namn. */
export function summarize(w: Workspace, target: { student?: Student; item?: CaseItem }): string {
  const { item } = target
  const student = target.student ?? w.students.find((s) => s.id === item?.studentId)
  const cases = item ? [item] : w.cases.filter((c) => c.studentId === student?.id)
  const interventions = sortInterventions(item ? w.interventions.filter((i) => i.caseId === item.id) : student ? interventionsForStudent(student.id, w.interventions) : [])
  const goals = student && !item ? w.goals.filter((g) => g.studentId === student.id) : []
  const linked = new Set([...cases, ...interventions, ...(student && !item ? [student] : [])].map((x) => x.id))
  const reminders = w.reminders.filter((r) => !r.done && r.link && linked.has(r.link.id)).sort((a, b) => a.dueDate.localeCompare(b.dueDate))

  const text = [
    section('Årskurs eller grupp', [student?.grade ?? item?.grade]),
    section('Behov', [student?.currentState.trim(), student && student.developmentAreas.length > 0 && `Utvecklingsområden: ${student.developmentAreas.join(', ')}`]),
    section('Styrkor och det som fungerar', [student?.strengths.trim()]),
    section('Ärenden', cases.map(describeCase)),
    section('Insatser', interventions.map(describeIntervention)),
    section('Mål', goals.flatMap((g) => [
      `- ${line(g.description, g.status.toLowerCase(), g.metric && `från ${formatNumber(g.metric.baseline)} till ${formatNumber(g.metric.target)} ${g.metric.unit}`)}`,
      ...measurementsFor(g.id, w.measurements).map((m) => `  ${formatFullDate(m.date)}: ${line(m.value !== null && `${formatNumber(m.value)} ${g.metric?.unit ?? ''}`.trim(), m.observation)}`),
    ])),
    section('Att göra', reminders.map((r) => `- ${r.title} (${formatFullDate(r.dueDate)})`)),
  ].filter(Boolean).join('\n\n')
  return hideAliases(text, w.students, student?.id)
}

export function composePrompt(help: HelpId, question: string, summary: string): string {
  const ask = HELP_CHOICES.find((h) => h.id === help)!.ask
  return [`${ROLE} ${ask}`, question.trim() && `Jag undrar särskilt: ${question.trim()}`, LIMITS, `Underlag:\n\n${summary.trim()}`].filter(Boolean).join('\n\n')
}

/** Lagtexten följer med ordagrant, så att svaret inte bygger på vad ChatGPT minns. */
export function lawPrompt(s: Section, amendedThrough: string, coming: Section[]): string {
  return [
    `${ROLE} Förklara vad paragrafen nedan innebär i praktiken för mig. Skilj på vad lagen säger och vad som är din tolkning. Hänvisa inte till andra paragrafer utan att säga att jag behöver kontrollera dem.`,
    `Skollag (2010:800) ${sectionLabel(s)}, ${s.heading}, i lydelse till och med SFS ${amendedThrough}${s.from ? `, gäller från ${s.from}` : ''}:\n\n${s.text}`,
    ...coming.map((c) => `Ny lydelse från ${c.from}:\n\n${c.text}`),
  ].join('\n\n')
}
