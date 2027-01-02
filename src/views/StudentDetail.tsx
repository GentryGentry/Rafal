import { useState } from 'react'
import { Archive, ArchiveRestore, ArrowLeft, CheckCircle2, ChevronRight, Plus } from 'lucide-react'
import { DatedRow, type RowAction } from '../components/DatedRow'
import { EarlierStudentData } from '../components/EarlierData'
import { InterventionPanel } from '../components/InterventionList'
import { DueBadge, PersonalNumberError, StatusBadge } from '../components/ui'
import type { DatedItem } from '../domain/reminders'
import { containsPersonalNumber } from '../domain/students'
import type { CaseItem, Goal, Intervention, Measurement, Student } from '../domain/types'

type Props = {
  student: Student
  goals: Goal[]
  measurements: Measurement[]
  cases: CaseItem[]
  /** Insatser som gäller eleven, själv eller i grupp. */
  interventions: Intervention[]
  students: Student[]
  /** Elevens datum, närmast först. */
  todo: DatedItem[]
  backLabel: string
  onBack: () => void
  onSelectCase: (id: string) => void
  onSelectIntervention: (id: string) => void
  onNewIntervention: () => void
  onNewCase: () => void
  onOpenItem: (item: DatedItem) => void
  onToggleReminder: (id: string) => void
  actionFor: (item: DatedItem) => RowAction | undefined
  onSaveStudent: (s: Student) => void
}

export function StudentDetail({ student, goals, measurements, cases, interventions, students, todo, backLabel, onBack, onSelectCase, onSelectIntervention, onNewIntervention, onNewCase, onOpenItem, onToggleReminder, actionFor, onSaveStudent }: Props) {
  const [grade, setGrade] = useState(student.grade)
  const badGrade = containsPersonalNumber(grade)

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div><div className="eyebrow">Elev{student.archived && ' · Arkiverad'}</div><h1>{student.alias}</h1><p className="lead">{student.grade}</p></div>
        <div className="detail-actions">
          <button className="btn secondary" onClick={() => onSaveStudent({ ...student, archived: !student.archived })}>
            {student.archived ? <><ArchiveRestore size={15} /> Återställ</> : <><Archive size={15} /> Arkivera</>}
          </button>
          <button className="btn primary" onClick={onNewCase}><Plus size={16} /> Nytt ärende</button>
        </div>
      </div>

      <div className="detail-grid student-grid">
        <div className="overview-main">
        <section className="panel agenda">
          <div className="section-heading"><div><h2>Att göra, i datumordning</h2></div></div>
          {todo.map((item) => <DatedRow key={item.key} item={item} onOpen={onOpenItem} onToggle={onToggleReminder} action={actionFor(item)} />)}
          {!todo.length && <div className="all-clear"><CheckCircle2 size={16} aria-hidden="true" /> Inget har ett datum.</div>}
        </section>
        </div>
        <aside className="student-side">
          <section className="panel">
            <div className="section-heading"><div><h2>Ärenden</h2></div></div>
            {cases.map((c) => (
              <button className="simple-case" key={c.id} onClick={() => onSelectCase(c.id)}>
                <div><b>{c.title}</b><span>{c.id}</span></div><DueBadge item={c} /><StatusBadge status={c.status} /><ChevronRight size={15} aria-hidden="true" />
              </button>
            ))}
            {!cases.length && <p className="muted">Inga kopplade ärenden.</p>}
          </section>
          <InterventionPanel interventions={interventions} students={students} emptyText="Inga insatser för eleven än." onSelect={onSelectIntervention} onNew={onNewIntervention} />
          <section className="panel">
            <label className="field-label">Årskurs / grupp
              <input value={grade} placeholder="Ex. Årskurs 4" aria-invalid={badGrade} onChange={(e) => setGrade(e.target.value)}
                onBlur={() => { if (!badGrade && grade.trim() !== student.grade) onSaveStudent({ ...student, grade: grade.trim() || 'Ej angiven' }) }} />
            </label>
            {badGrade && <PersonalNumberError hint="Fältet sparas inte förrän det är borta." />}
          </section>
          <EarlierStudentData student={student} goals={goals} measurements={measurements} />
        </aside>
      </div>
    </div>
  )
}
