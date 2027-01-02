import { useState } from 'react'
import { ArrowLeft, Check, ChevronRight, Pencil, Play, RotateCcw, Trash2 } from 'lucide-react'
import { EarlierInterventionData } from '../components/EarlierData'
import { InterventionModal, suggestedEvaluation } from '../components/InterventionModal'
import { DateBadge, InterventionBadge } from '../components/ui'
import { formatFullDate, toIsoDate } from '../domain/dates'
import { nextDate, scopeLabel, scopeStudentIds, startIntervention } from '../domain/interventions'
import type { CaseItem, Goal, Intervention, Student } from '../domain/types'

type Props = {
  intervention: Intervention
  students: Student[]
  goals: Goal[]
  cases: CaseItem[]
  backLabel: string
  onBack: () => void
  onSelectStudent: (id: string) => void
  onSelectCase: (id: string) => void
  onFinish: () => void
  onSave: (i: Intervention, message: string) => void
  onDelete: (i: Intervention) => void
}

export function InterventionDetail({ intervention: i, students, goals, cases, backLabel, onBack, onSelectStudent, onSelectCase, onFinish, onSave, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const ended = i.status === 'Avslutad'
  const next = nextDate(i)
  const scopeStudents = scopeStudentIds(i.scope).flatMap((id) => students.find((s) => s.id === id) ?? [])
  const linkedCase = cases.find((c) => c.id === i.caseId)

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div>
          <div className="eyebrow">Stödinsats · {i.scope.level}</div><h1>{i.title}</h1><p className="lead">{scopeLabel(i.scope, students)}</p>
          <div className="badge-row"><InterventionBadge status={i.status} />{next && <DateBadge {...next} />}</div>
        </div>
        <div className="detail-actions">
          <button className="btn secondary" onClick={() => setEditing(true)}><Pencil size={14} /> Ändra</button>
          {i.status === 'Planerad' && <button className="btn primary" onClick={() => onSave(startIntervention(i, toIsoDate(new Date())), 'Insatsen startade')}><Play size={15} /> Starta nu</button>}
          {i.status === 'Pågår' && <button className="btn primary" onClick={onFinish}><Check size={15} /> Utvärderad</button>}
          {ended && <button className="btn secondary" onClick={() => onSave({ ...i, status: 'Pågår', followUpDate: suggestedEvaluation() }, 'Insatsen återupptogs, med ny utvärdering om sex veckor')}><RotateCcw size={14} /> Återuppta</button>}
        </div>
      </div>

      <div className="detail-grid">
        <section className="panel">
          <h2>Datum och ansvar</h2>
          <dl className="plan-list">
            <dt>Start</dt><dd>{i.startDate ? formatFullDate(i.startDate) : 'Inte bestämd'}</dd>
            {!ended && <><dt>Utvärderas</dt><dd>{i.followUpDate ? formatFullDate(i.followUpDate) : 'Inte bestämt'}</dd></>}
            <dt>Ansvarig</dt><dd>{i.responsible}</dd>
          </dl>
          <p className="muted">Syfte, mål och utvärdering dokumenteras i Prorenata.</p>
        </section>
        {(scopeStudents.length > 0 || linkedCase) && (
          <section className="panel link-panel">
            <h2>Hör ihop med</h2>
            {scopeStudents.map((s) => <button className="simple-case" key={s.id} onClick={() => onSelectStudent(s.id)}><div><b>{s.alias}</b><span>{s.grade}</span></div><ChevronRight size={15} aria-hidden="true" /></button>)}
            {linkedCase && <button className="simple-case" onClick={() => onSelectCase(linkedCase.id)}><div><b>{linkedCase.title}</b><span>{linkedCase.id}</span></div><ChevronRight size={15} aria-hidden="true" /></button>}
          </section>
        )}
      </div>
      <EarlierInterventionData intervention={i} goals={goals} students={students} />
      <button className="text-btn danger-link" onClick={() => onDelete(i)}><Trash2 size={14} /> Ta bort insatsen</button>

      {editing && <InterventionModal intervention={i} students={students} cases={cases} onClose={() => setEditing(false)} onSave={(x) => { onSave(x, 'Insatsen sparades'); setEditing(false) }} />}
    </div>
  )
}
