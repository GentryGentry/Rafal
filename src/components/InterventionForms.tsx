import { useState } from 'react'
import { addDays, toIsoDate } from '../domain/dates'
import { countSessions, lastEvaluation, scopeStudentIds } from '../domain/interventions'
import { newRecord } from '../domain/records'
import { containsPersonalNumber } from '../domain/students'
import {
  DECISIONS, FIDELITIES, INTERVENTION_LEVELS, type CaseItem, type Evaluation, type Goal, type Intervention,
  type InterventionLevel, type InterventionScope, type IsoDate, type Session, type Student,
} from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

/** Sex veckor: långt nog för att se en effekt, kort nog för att hinna ändra. Går alltid att byta. */
const FOLLOW_UP_DAYS = 42
export const suggestedFollowUp = (from: Date = new Date()): IsoDate => toIsoDate(addDays(from, FOLLOW_UP_DAYS))

/** Förval när insatsen skapas från en elev eller ett ärende. */
export type InterventionPreset = { studentId?: string | null; caseId?: string | null }

type InterventionModalProps = {
  intervention?: Intervention
  preset?: InterventionPreset
  students: Student[]
  goals: Goal[]
  cases: CaseItem[]
  onClose: () => void
  onSave: (i: Intervention) => void
}

export function InterventionModal({ intervention, preset, students, goals, cases, onClose, onSave }: InterventionModalProps) {
  const scope = intervention?.scope
  const [title, setTitle] = useState(intervention?.title ?? '')
  const [level, setLevel] = useState<InterventionLevel>(scope?.level ?? (preset?.caseId && !preset.studentId ? 'Organisation' : 'Individ'))
  const [studentId, setStudentId] = useState(scope?.level === 'Individ' ? scope.studentId : preset?.studentId ?? '')
  const [group, setGroup] = useState(scope?.level === 'Grupp' ? scope.group : '')
  const [groupStudents, setGroupStudents] = useState(scope?.level === 'Grupp' ? scope.studentIds : preset?.studentId ? [preset.studentId] : [])
  const [unit, setUnit] = useState(scope?.level === 'Organisation' ? scope.unit : '')
  const [purpose, setPurpose] = useState(intervention?.purpose ?? '')
  const [frequency, setFrequency] = useState(intervention?.frequency ?? '')
  const [responsible, setResponsible] = useState(intervention?.responsible ?? 'Jag')
  const [startDate, setStartDate] = useState(intervention ? intervention.startDate ?? '' : toIsoDate(new Date()))
  const [followUpDate, setFollowUpDate] = useState(intervention ? intervention.followUpDate ?? '' : suggestedFollowUp())
  const [caseId, setCaseId] = useState(intervention?.caseId ?? preset?.caseId ?? '')
  const [goalIds, setGoalIds] = useState(intervention?.goalIds ?? [])

  const next: InterventionScope =
    level === 'Individ' ? { level, studentId } : level === 'Grupp' ? { level, group: group.trim(), studentIds: groupStudents } : { level, unit: unit.trim() }
  const chosen = scopeStudentIds(next)
  const selectable = students.filter((s) => !s.archived || (scope && scopeStudentIds(scope).includes(s.id)))
  const availableGoals = goals.filter((g) => chosen.includes(g.studentId) && (g.status === 'Aktivt' || goalIds.includes(g.id)))
  const alias = (id: string) => students.find((s) => s.id === id)?.alias

  const ended = intervention?.status === 'Avslutad'
  const badOrder = startDate !== '' && followUpDate !== '' && followUpDate < startDate
  const personalNumber = [title, group, unit, purpose, responsible].some(containsPersonalNumber)
  const scopeOk = level === 'Individ' ? studentId !== '' : level === 'Grupp' ? group.trim() !== '' : unit.trim() !== ''
  const ok = title.trim() !== '' && scopeOk && (followUpDate !== '' || ended) && !badOrder && !personalNumber

  function save() {
    // En insats som redan har börjat ska inte behöva startas en gång till.
    const status = startDate !== '' && startDate <= toIsoDate(new Date()) ? 'Pågår' : 'Planerad'
    onSave({
      ...(intervention ?? { ...newRecord(), status, sessions: [], evaluations: [] }),
      title: title.trim(), scope: next, purpose: purpose.trim(), frequency: frequency.trim(), responsible: responsible.trim() || 'Jag',
      startDate: startDate || null, followUpDate: followUpDate || null, caseId: caseId || null,
      // Mål som tillhör en elev som inte längre omfattas följer inte med.
      goalIds: goalIds.filter((id) => availableGoals.some((g) => g.id === id)),
    })
  }

  return (
    <Modal eyebrow="STÖDINSATS" title={intervention ? 'Ändra insats' : 'Ny insats'} submitLabel="Spara insats" disabled={!ok} onClose={onClose} onSubmit={save}>
      <label>Vad ska göras?<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Upprepad läsning" /></label>
      <label>Nivå<select value={level} onChange={(e) => setLevel(e.target.value as InterventionLevel)}>{INTERVENTION_LEVELS.map((l) => <option key={l}>{l}</option>)}</select></label>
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
          <label>Grupp<input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Ex. Läsgrupp årskurs 2" /></label>
          <Checklist legend="Elever i gruppen" options={selectable.map((s) => ({ id: s.id, label: s.alias }))} selected={groupStudents} onChange={setGroupStudents} />
        </>
      )}
      {level === 'Organisation' && <label>Gäller<input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Ex. Arbetslag 4–6 eller hela skolan" /></label>}
      <label>Syfte<textarea rows={2} value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="Vad ska bli bättre, och hur märks det?" /></label>
      <div className="form-grid">
        <label>Omfattning<input value={frequency} onChange={(e) => setFrequency(e.target.value)} placeholder="Ex. 3 pass i veckan" /></label>
        <label>Ansvarig<input value={responsible} onChange={(e) => setResponsible(e.target.value)} placeholder="Roll, inte namn" /></label>
        <label>Start<input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></label>
        <label>Utvärderas<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} aria-invalid={badOrder} /></label>
      </div>
      {badOrder && <p className="field-error" role="alert">Utvärderingen kan inte vara före starten.</p>}
      {availableGoals.length > 0 && (
        <Checklist legend="Mål som insatsen ska påverka" options={availableGoals.map((g) => ({ id: g.id, label: level === 'Grupp' ? `${alias(g.studentId)}: ${g.description}` : g.description }))} selected={goalIds} onChange={setGoalIds} />
      )}
      <label>Ärende
        <select value={caseId} onChange={(e) => setCaseId(e.target.value)}>
          <option value="">Inget ärende</option>
          {cases.filter((c) => c.status !== 'Avslutat' || c.id === caseId).map((c) => <option key={c.id} value={c.id}>{c.id} · {c.title}</option>)}
        </select>
      </label>
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}

function Checklist({ legend, options, selected, onChange }: { legend: string; options: { id: string; label: string }[]; selected: string[]; onChange: (ids: string[]) => void }) {
  return (
    <fieldset className="checklist">
      <legend>{legend}</legend>
      {options.map((o) => (
        <label className="check-row" key={o.id}>
          <input type="checkbox" checked={selected.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...selected, o.id] : selected.filter((id) => id !== o.id))} /> {o.label}
        </label>
      ))}
      {!options.length && <p className="muted">Inga elever är tillagda än.</p>}
    </fieldset>
  )
}

export function SessionModal({ intervention, session, onClose, onSave }: { intervention: Intervention; session?: Session; onClose: () => void; onSave: (s: Session) => void }) {
  const today = toIsoDate(new Date())
  const [date, setDate] = useState(session?.date ?? today)
  const [done, setDone] = useState(session?.done ?? true)
  const [note, setNote] = useState(session?.note ?? '')
  const personalNumber = containsPersonalNumber(note)

  return (
    <Modal eyebrow={intervention.title} title={session ? 'Ändra tillfälle' : 'Nytt tillfälle'} submitLabel="Spara tillfälle" disabled={!date || date > today || personalNumber} onClose={onClose}
      onSubmit={() => onSave({ id: session?.id ?? newRecord().id, date, done, note: note.trim() })}>
      <div className="form-grid">
        <label>Datum<input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Blev det av?<select value={done ? 'ja' : 'nej'} onChange={(e) => setDone(e.target.value === 'ja')}><option value="ja">Ja</option><option value="nej">Nej</option></select></label>
      </div>
      <label>{done ? 'Anteckning' : 'Varför inte?'}<textarea autoFocus rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder={done ? 'Valfritt. Det du såg eller hörde.' : 'Ex. Vikarie, passet ställdes in.'} /></label>
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}

export function EvaluationModal({ intervention, evaluation, onClose, onSave }: { intervention: Intervention; evaluation?: Evaluation; onClose: () => void; onSave: (e: Evaluation, nextFollowUp: IsoDate | null) => void }) {
  const today = toIsoDate(new Date())
  const [date, setDate] = useState(evaluation?.date ?? today)
  const [fidelity, setFidelity] = useState<Evaluation['fidelity'] | ''>(evaluation?.fidelity ?? '')
  const [effect, setEffect] = useState(evaluation?.effect ?? '')
  const [decision, setDecision] = useState<Evaluation['decision'] | ''>(evaluation?.decision ?? '')
  const [nextFollowUp, setNextFollowUp] = useState(suggestedFollowUp())

  const since = lastEvaluation(intervention)
  const count = countSessions(intervention.sessions, since?.date)
  const needsNext = !evaluation && decision !== '' && decision !== 'Avsluta'
  const personalNumber = containsPersonalNumber(effect)
  const ok = date !== '' && date <= today && fidelity !== '' && effect.trim() !== '' && decision !== '' && (!needsNext || nextFollowUp > date) && !personalNumber

  function save() {
    if (fidelity === '' || decision === '') return
    onSave({ date, fidelity, effect: effect.trim(), decision }, needsNext ? nextFollowUp : null)
  }

  return (
    <Modal eyebrow={intervention.title} title={evaluation ? 'Ändra utvärdering' : 'Utvärdera insatsen'} submitLabel="Spara utvärdering" disabled={!ok} onClose={onClose} onSubmit={save}>
      {!evaluation && (
        <p className="form-hint">{count.total ? `${count.done} av ${count.total} loggade tillfällen blev av${since ? ' sedan förra utvärderingen' : ''}.` : 'Inga tillfällen är loggade, så genomförandet bygger på ditt minne.'}</p>
      )}
      <div className="form-grid">
        <label>Datum<input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Genomfördes den?
          <select value={fidelity} onChange={(e) => setFidelity(e.target.value as Evaluation['fidelity'])}>
            <option value="" disabled>Välj</option>
            {FIDELITIES.map((f) => <option key={f}>{f}</option>)}
          </select>
        </label>
      </div>
      {fidelity === 'Inte genomförd' && <p className="form-hint">Då går det inte att bedöma effekten. Beskriv vad som hindrade i stället.</p>}
      <label>{fidelity === 'Inte genomförd' ? 'Vad hindrade?' : 'Vad har förändrats?'}<textarea rows={3} value={effect} onChange={(e) => setEffect(e.target.value)} placeholder="Det som syns i mätningar och observationer." /></label>
      <div className="form-grid">
        {/* Beslutet har redan styrt insatsen, så det går inte att ändra i efterhand. */}
        <label>Beslut
          <select value={decision} disabled={evaluation !== undefined} onChange={(e) => setDecision(e.target.value as Evaluation['decision'])}>
            <option value="" disabled>Välj</option>
            {DECISIONS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </label>
        {needsNext && <label>Utvärderas igen<input type="date" value={nextFollowUp} onChange={(e) => setNextFollowUp(e.target.value)} /></label>}
      </div>
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}
