import { formatFullDate } from '../domain/dates'
import { formatNumber, measurementsFor } from '../domain/students'
import { STAGES, type CaseItem, type Goal, type Intervention, type Measurement, type Student } from '../domain/types'

type Entry = { label: string; lines: string[] }

/** Det som skrevs i DASH innan dokumentationen flyttade till Prorenata. Går att läsa, inte att ändra. Syns bara om det finns något. */
function EarlierData({ entries }: { entries: Entry[] }) {
  const filled = entries.map((e) => ({ ...e, lines: e.lines.filter(Boolean) })).filter((e) => e.lines.length)
  if (!filled.length) return null
  return (
    <details className="panel earlier-data">
      <summary>Tidigare uppgifter</summary>
      <p className="muted">Dokumenteras numera i Prorenata. Det du redan har skrivit finns kvar här och i säkerhetskopian.</p>
      <dl>{filled.map((e, n) => <div key={n}><dt>{e.label}</dt>{e.lines.map((l, i) => <dd key={i}>{l}</dd>)}</div>)}</dl>
    </details>
  )
}

const join = (...parts: (string | false | null)[]) => parts.filter(Boolean).join(' · ')

export function EarlierStudentData({ student, goals, measurements }: { student: Student; goals: Goal[]; measurements: Measurement[] }) {
  return (
    <EarlierData entries={[
      { label: 'Nuläge', lines: [student.currentState] },
      { label: 'Styrkor och intressen', lines: [student.strengths] },
      { label: 'Utvecklingsområden', lines: [student.developmentAreas.join(', ')] },
      ...goals.filter((g) => g.studentId === student.id).map((g) => ({
        label: `Mål: ${g.description}`,
        lines: [
          join(g.area, g.status, g.targetDate && `stäms av ${formatFullDate(g.targetDate)}`, g.metric && `från ${formatNumber(g.metric.baseline)} till ${formatNumber(g.metric.target)} ${g.metric.unit}`),
          ...measurementsFor(g.id, measurements).map((m) => join(formatFullDate(m.date), m.value !== null && `${formatNumber(m.value)} ${g.metric?.unit ?? ''}`.trim(), m.observation)),
        ],
      })),
    ]} />
  )
}

export function EarlierInterventionData({ intervention: i, goals, students }: { intervention: Intervention; goals: Goal[]; students: Student[] }) {
  return (
    <EarlierData entries={[
      { label: 'Syfte', lines: [i.purpose] },
      { label: 'Omfattning', lines: [i.frequency] },
      { label: 'Mål', lines: goals.filter((g) => i.goalIds.includes(g.id)).map((g) => `${students.find((s) => s.id === g.studentId)?.alias ?? 'Okänd elev'}: ${g.description}`) },
      { label: 'Tillfällen', lines: [...i.sessions].sort((a, b) => a.date.localeCompare(b.date)).map((s) => join(formatFullDate(s.date), s.done ? 'Blev av' : 'Blev inte av', s.note)) },
      { label: 'Utvärderingar', lines: i.evaluations.map((e) => join(formatFullDate(e.date), e.decision, `genomförande: ${e.fidelity.toLowerCase()}`, e.effect)) },
    ]} />
  )
}

export function EarlierCaseData({ item }: { item: CaseItem }) {
  return <EarlierData entries={[{ label: 'Steg i processen', lines: [item.phase > 0 ? STAGES[item.phase] : ''] }]} />
}
