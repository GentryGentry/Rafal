import { useState } from 'react'
import { Archive, ArchiveRestore, ArrowLeft, ChevronRight, Pencil, Plus, ShieldCheck, Target, Trash2 } from 'lucide-react'
import { ProgressChart } from '../components/ProgressChart'
import { GoalModal, MeasurementModal } from '../components/StudentForms'
import { InterventionPanel } from '../components/InterventionList'
import { DueBadge, Empty, PersonalNumberError, StatusBadge } from '../components/ui'
import { formatFullDate } from '../domain/dates'
import { containsPersonalNumber, describeProgress, formatNumber, measurementsFor, MIN_POINTS_FOR_TREND, numericPoints } from '../domain/students'
import type { CaseItem, Goal, Intervention, Measurement, Student } from '../domain/types'

type Props = {
  student: Student
  goals: Goal[]
  measurements: Measurement[]
  cases: CaseItem[]
  /** Insatser som gäller eleven, själv eller i grupp. */
  interventions: Intervention[]
  students: Student[]
  backLabel: string
  onBack: () => void
  onSelectCase: (id: string) => void
  onSelectIntervention: (id: string) => void
  onNewIntervention: () => void
  onNewCase: () => void
  onSaveStudent: (s: Student) => void
  onSaveGoal: (g: Goal) => void
  onSaveMeasurement: (m: Measurement) => void
  onDeleteMeasurement: (m: Measurement) => void
}

type Dialog = { kind: 'goal'; goal?: Goal } | { kind: 'measurement'; goal: Goal; measurement?: Measurement } | null

const goalOrder = { Aktivt: 0, Uppnått: 1, Avslutat: 2 }

export function StudentDetail({ student, goals, measurements, cases, interventions, students, backLabel, onBack, onSelectCase, onSelectIntervention, onNewIntervention, onNewCase, onSaveStudent, onSaveGoal, onSaveMeasurement, onDeleteMeasurement }: Props) {
  const [dialog, setDialog] = useState<Dialog>(null)
  const close = () => setDialog(null)
  const ordered = [...goals].sort((a, b) => goalOrder[a.status] - goalOrder[b.status])

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div><div className="eyebrow">Elevprofil{student.archived && ' · Arkiverad'}</div><h1>{student.alias}</h1><p className="lead">{student.grade}</p></div>
        <div className="detail-actions">
          <button className="btn secondary" onClick={() => onSaveStudent({ ...student, archived: !student.archived })}>
            {student.archived ? <><ArchiveRestore size={15} /> Återställ</> : <><Archive size={15} /> Arkivera</>}
          </button>
          <button className="btn primary" onClick={() => setDialog({ kind: 'goal' })}><Plus size={16} /> Nytt mål</button>
        </div>
      </div>

      <div className="detail-grid student-grid">
        <div className="goal-list">
          {ordered.map((g) => (
            <GoalCard key={g.id} goal={g} measurements={measurementsFor(g.id, measurements)}
              onEdit={() => setDialog({ kind: 'goal', goal: g })}
              onAdd={() => setDialog({ kind: 'measurement', goal: g })}
              onEditMeasurement={(m) => setDialog({ kind: 'measurement', goal: g, measurement: m })}
              onDeleteMeasurement={onDeleteMeasurement} />
          ))}
          {!goals.length && <section className="panel"><Empty icon={Target} title="Inga mål än" text="Sätt ett mål med ett tydligt nuläge, så går utvecklingen att följa." action={{ label: 'Nytt mål', onClick: () => setDialog({ kind: 'goal' }) }} /></section>}
        </div>

        <aside className="student-side">
          <section className="panel">
            <h2>Profil</h2>
            <DraftField label="Nuläge" multiline value={student.currentState} placeholder="Vad ser vi idag, och i vilka situationer?" onSave={(currentState) => onSaveStudent({ ...student, currentState })} />
            <DraftField label="Styrkor och intressen" multiline value={student.strengths} placeholder="Vad fungerar redan bra?" onSave={(strengths) => onSaveStudent({ ...student, strengths })} />
            <DraftField label="Utvecklingsområden, med komma emellan" value={student.developmentAreas.join(', ')} placeholder="Ex. Läsflyt, Uthållighet"
              onSave={(text) => onSaveStudent({ ...student, developmentAreas: [...new Set(text.split(',').map((a) => a.trim()).filter(Boolean))] })} />
            <DraftField label="Årskurs / grupp" value={student.grade} placeholder="Ex. Årskurs 4" onSave={(grade) => onSaveStudent({ ...student, grade: grade || 'Ej angiven' })} />
          </section>
          <InterventionPanel interventions={interventions} students={students} emptyText="Inga insatser för eleven än." onSelect={onSelectIntervention} onNew={onNewIntervention} />
          <section className="panel">
            <div className="section-heading"><div><h2>Ärenden</h2></div><button className="text-btn" onClick={onNewCase}><Plus size={14} /> Nytt ärende</button></div>
            {cases.map((c) => (
              <button className="simple-case" key={c.id} onClick={() => onSelectCase(c.id)}>
                <div><b>{c.title}</b><span>{c.id}</span></div><DueBadge item={c} /><StatusBadge status={c.status} /><ChevronRight size={15} aria-hidden="true" />
              </button>
            ))}
            {!cases.length && <p className="muted">Inga kopplade ärenden.</p>}
          </section>
        </aside>
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Siffrorna beskriver utvecklingen. De förklarar inte orsaken och ersätter inte professionell bedömning.</div>

      {dialog?.kind === 'goal' && <GoalModal studentId={student.id} goal={dialog.goal} onClose={close} onSave={(g) => { onSaveGoal(g); close() }} />}
      {dialog?.kind === 'measurement' && <MeasurementModal goal={dialog.goal} measurement={dialog.measurement} onClose={close} onSave={(m) => { onSaveMeasurement(m); close() }} />}
    </div>
  )
}

/** Sparar när fältet lämnas, som "Nästa steg" på ärendet. */
function DraftField({ label, value, placeholder, multiline = false, onSave }: { label: string; value: string; placeholder: string; multiline?: boolean; onSave: (v: string) => void }) {
  const [draft, setDraft] = useState(value)
  const personalNumber = containsPersonalNumber(draft)
  const props = {
    value: draft,
    'aria-invalid': personalNumber,
    placeholder,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft(e.target.value),
    onBlur: () => { if (!personalNumber && draft.trim() !== value) onSave(draft.trim()) },
  }
  return <label className="field-label">{label}{multiline ? <textarea rows={4} {...props} /> : <input {...props} />}{personalNumber && <PersonalNumberError hint="Fältet sparas inte förrän det är borta." />}</label>
}

type GoalCardProps = { goal: Goal; measurements: Measurement[]; onEdit: () => void; onAdd: () => void; onEditMeasurement: (m: Measurement) => void; onDeleteMeasurement: (m: Measurement) => void }

function GoalCard({ goal, measurements, onEdit, onAdd, onEditMeasurement, onDeleteMeasurement }: GoalCardProps) {
  const { metric } = goal
  const points = numericPoints(measurements)
  const latest = points.at(-1)
  // Mätningar från en enda dag visar ingen utveckling över tid.
  const spansTime = points[0]?.date !== latest?.date

  return (
    <section className="panel goal-card">
      <div className="section-heading">
        <div>
          <h2>{goal.description}</h2>
          <p>{[goal.area, goal.status, goal.targetDate && `stäms av ${formatFullDate(goal.targetDate)}`].filter(Boolean).join(' · ')}</p>
        </div>
        <button className="icon-btn" onClick={onEdit} aria-label={`Ändra målet ${goal.description}`} title="Ändra mål"><Pencil size={15} /></button>
      </div>

      {metric && latest && (
        <>
          <p className="goal-latest"><b>{formatNumber(latest.value)}</b> {metric.unit}<span>{describeProgress(metric, latest.value)}</span></p>
          {spansTime && <ProgressChart metric={metric} points={points} />}
          {points.length < MIN_POINTS_FOR_TREND && <p className="muted">Minst {MIN_POINTS_FOR_TREND} mättillfällen behövs för att skilja utveckling från dagsform.</p>}
        </>
      )}
      {metric && !latest && <p className="muted">Start {formatNumber(metric.baseline)}, mål {formatNumber(metric.target)} {metric.unit}. Inget resultat är registrerat än.</p>}

      {measurements.length > 0 && (
        <table className="measure-table">
          <thead><tr><th>Datum</th>{metric && <th className="num">Resultat</th>}<th>Observation</th><th><span className="sr-only">Åtgärder</span></th></tr></thead>
          <tbody>
            {[...measurements].reverse().map((m) => (
              <tr key={m.id}>
                <td className="date">{formatFullDate(m.date)}</td>
                {metric && <td className="num">{m.value === null ? '–' : formatNumber(m.value)}</td>}
                <td>{m.observation || '–'}</td>
                <td className="actions">
                  <button className="icon-btn" onClick={() => onEditMeasurement(m)} aria-label={`Ändra mättillfället ${formatFullDate(m.date)}`} title="Ändra"><Pencil size={14} /></button>
                  <button className="icon-btn" onClick={() => onDeleteMeasurement(m)} aria-label={`Ta bort mättillfället ${formatFullDate(m.date)}`} title="Ta bort"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <button className="btn secondary" onClick={onAdd}><Plus size={15} /> Nytt mättillfälle</button>
    </section>
  )
}
