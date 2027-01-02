import { useState } from 'react'
import { addDays, toIsoDate } from '../domain/dates'
import { scopeStudentIds } from '../domain/interventions'
import { newRecord } from '../domain/records'
import { containsPersonalNumber } from '../domain/students'
import { INTERVENTION_LEVELS, type CaseItem, type Intervention, type InterventionLevel, type InterventionScope, type IsoDate, type Student } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

/** Sex veckor: långt nog för att se en effekt, kort nog för att hinna ändra. Går alltid att byta. */
export const EVALUATION_DAYS = 42
export const suggestedEvaluation = (from: Date = new Date()): IsoDate => toIsoDate(addDays(from, EVALUATION_DAYS))

/** Förval när insatsen skapas från en elev eller ett ärende. */
export type InterventionPreset = { studentId?: string | null; caseId?: string | null }

type Props = {
  intervention?: Intervention
  preset?: InterventionPreset
  students: Student[]
  cases: CaseItem[]
  onClose: () => void
  onSave: (i: Intervention) => void
}

const LEVEL_LABELS: Record<InterventionLevel, string> = { Individ: 'En elev', Grupp: 'En grupp', Organisation: 'Arbetslag eller skola' }

export function InterventionModal({ intervention, preset, students, cases, onClose, onSave }: Props) {
  const scope = intervention?.scope
  const [title, setTitle] = useState(intervention?.title ?? '')
  const [level, setLevel] = useState<InterventionLevel>(scope?.level ?? (preset?.caseId && !preset.studentId ? 'Organisation' : 'Individ'))
  const [studentId, setStudentId] = useState(scope?.level === 'Individ' ? scope.studentId : preset?.studentId ?? '')
  const [group, setGroup] = useState(scope?.level === 'Grupp' ? scope.group : '')
  const [groupStudents, setGroupStudents] = useState(scope?.level === 'Grupp' ? scope.studentIds : preset?.studentId ? [preset.studentId] : [])
  const [unit, setUnit] = useState(scope?.level === 'Organisation' ? scope.unit : '')
  const [responsible, setResponsible] = useState(intervention?.responsible ?? 'Jag')
  const [startDate, setStartDate] = useState(intervention ? intervention.startDate ?? '' : toIsoDate(new Date()))
  const [followUpDate, setFollowUpDate] = useState(intervention ? intervention.followUpDate ?? '' : suggestedEvaluation())
  const [caseId, setCaseId] = useState(intervention?.caseId ?? preset?.caseId ?? '')

  const next: InterventionScope =
    level === 'Individ' ? { level, studentId } : level === 'Grupp' ? { level, group: group.trim(), studentIds: groupStudents } : { level, unit: unit.trim() }
  const selectable = students.filter((s) => !s.archived || (scope && scopeStudentIds(scope).includes(s.id)))
  const ended = intervention?.status === 'Avslutad'
  const badOrder = startDate !== '' && followUpDate !== '' && followUpDate < startDate
  const personalNumber = [title, group, unit, responsible].some(containsPersonalNumber)
  const scopeOk = level === 'Individ' ? studentId !== '' : level === 'Grupp' ? group.trim() !== '' : unit.trim() !== ''
  const ok = title.trim() !== '' && scopeOk && (followUpDate !== '' || ended) && !badOrder && !personalNumber

  function save() {
    // En insats som redan har börjat ska inte behöva startas en gång till.
    const status = startDate !== '' && startDate <= toIsoDate(new Date()) ? 'Pågår' : 'Planerad'
    onSave({
      ...(intervention ?? { ...newRecord(), status, purpose: '', frequency: '', goalIds: [], sessions: [], evaluations: [] }),
      title: title.trim(), scope: next, responsible: responsible.trim() || 'Jag', startDate: startDate || null, followUpDate: followUpDate || null, caseId: caseId || null,
    })
  }

  return (
    <Modal title={intervention ? 'Ändra insats' : 'Ny insats'} submitLabel="Spara insats" disabled={!ok} onClose={onClose} onSubmit={save}>
      <label>Vad ska göras?<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Upprepad läsning" /></label>
      <label>Vem gäller den?<select value={level} onChange={(e) => setLevel(e.target.value as InterventionLevel)}>{INTERVENTION_LEVELS.map((l) => <option key={l} value={l}>{LEVEL_LABELS[l]}</option>)}</select></label>
      {level === 'Individ' && (
        <label>Elev
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Välj elev</option>
            {selectable.map((s) => <option key={s.id} value={s.id}>{s.alias} · {s.grade}</option>)}
          </select>
        </label>
      )}
      {level === 'Grupp' && (
        <>
          <label>Gruppens namn<input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Ex. Läsgrupp årskurs 2" /></label>
          <fieldset className="checklist">
            <legend>Elever i gruppen</legend>
            {selectable.map((s) => (
              <label className="check-row" key={s.id}>
                <input type="checkbox" checked={groupStudents.includes(s.id)} onChange={(e) => setGroupStudents(e.target.checked ? [...groupStudents, s.id] : groupStudents.filter((id) => id !== s.id))} /> {s.alias}
              </label>
            ))}
            {!selectable.length && <p className="muted">Inga elever är tillagda än.</p>}
          </fieldset>
        </>
      )}
      {level === 'Organisation' && <label>Gäller<input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Ex. Arbetslag 4–6 eller hela skolan" /></label>}
      <div className="form-grid">
        <label>Start<input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
        <label>Utvärderas<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} aria-invalid={badOrder} /></label>
        <label>Ansvarig<input value={responsible} onChange={(e) => setResponsible(e.target.value)} placeholder="Roll, inte namn" /></label>
        <label>Ärende
          <select value={caseId} onChange={(e) => setCaseId(e.target.value)}>
            <option value="">Inget ärende</option>
            {cases.filter((c) => c.status !== 'Avslutat' || c.id === caseId).map((c) => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
          </select>
        </label>
      </div>
      {badOrder && <p className="field-error" role="alert">Utvärderingen kan inte vara före starten.</p>}
      {personalNumber && <PersonalNumberError />}
      <p className="form-hint">Syfte, mål och utvärdering skrivs i Prorenata.</p>
    </Modal>
  )
}
