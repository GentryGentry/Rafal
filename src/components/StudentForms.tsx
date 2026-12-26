import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { CASE_AREAS } from '../areas'
import { toIsoDate } from '../domain/dates'
import { newRecord } from '../domain/records'
import { containsPersonalNumber, parseDecimal } from '../domain/students'
import { GOAL_STATUSES, type Goal, type GoalStatus, type Measurement, type Student } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

export function StudentModal({ suggestedAlias, onClose, onSave }: { suggestedAlias: string; onClose: () => void; onSave: (s: Student) => void }) {
  const [alias, setAlias] = useState(suggestedAlias)
  const [grade, setGrade] = useState('')
  const hasPersonalNumber = containsPersonalNumber(alias)
  const gradeError = containsPersonalNumber(grade)

  function save() {
    onSave({ ...newRecord(), alias: alias.trim(), grade: grade.trim() || 'Ej angiven', developmentAreas: [], strengths: '', currentState: '', archived: false })
  }

  return (
    <Modal title="Lägg till elev" submitLabel="Lägg till elev" disabled={!alias.trim() || hasPersonalNumber || gradeError} onClose={onClose} onSubmit={save}>
      <label>Benämning<input autoFocus value={alias} onChange={(e) => setAlias(e.target.value)} aria-invalid={hasPersonalNumber} /></label>
      {hasPersonalNumber && <PersonalNumberError hint={`Använd till exempel ”${suggestedAlias}”.`} />}
      <label>Årskurs / grupp<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Ex. Årskurs 4" /></label>
      {gradeError && <PersonalNumberError />}
      <div className="privacy-note"><ShieldCheck size={16} aria-hidden="true" /><span>Skriv aldrig elevens namn. Prototypen sparar i webbläsaren utan kryptering.</span></div>
    </Modal>
  )
}

export function GoalModal({ studentId, goal, onClose, onSave }: { studentId: string; goal?: Goal; onClose: () => void; onSave: (g: Goal) => void }) {
  const [description, setDescription] = useState(goal?.description ?? '')
  const [area, setArea] = useState(goal?.area || CASE_AREAS[0].name)
  const [status, setStatus] = useState<GoalStatus>(goal?.status ?? 'Aktivt')
  const [targetDate, setTargetDate] = useState(goal?.targetDate ?? '')
  const [numeric, setNumeric] = useState(goal ? goal.metric !== null : true)
  const [unit, setUnit] = useState(goal?.metric?.unit ?? '')
  const [baseline, setBaseline] = useState(goal?.metric ? formatInput(goal.metric.baseline) : '')
  const [target, setTarget] = useState(goal?.metric ? formatInput(goal.metric.target) : '')

  const from = parseDecimal(baseline)
  const to = parseDecimal(target)
  const personalNumber = [description, unit].some(containsPersonalNumber)
  const metricOk = !numeric || (unit.trim() !== '' && from !== null && to !== null && from !== to)
  const areas = CASE_AREAS.some((a) => a.name === area) ? CASE_AREAS.map((a) => a.name) : [area, ...CASE_AREAS.map((a) => a.name)]

  function save() {
    onSave({
      ...(goal ?? newRecord()), studentId, description: description.trim(), area, status, targetDate: targetDate || null,
      metric: numeric && from !== null && to !== null ? { unit: unit.trim(), baseline: from, target: to } : null,
    })
  }

  return (
    <Modal title={goal ? 'Ändra mål' : 'Nytt mål'} submitLabel="Spara mål" disabled={!description.trim() || !metricOk || personalNumber} onClose={onClose} onSubmit={save}>
      <label>Vad ska eleven kunna?<input autoFocus value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ex. Läsa en okänd text med bättre flyt" /></label>
      <div className="form-grid">
        <label>Område<select value={area} onChange={(e) => setArea(e.target.value)}>{areas.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label>Stäm av senast<input type="date" value={targetDate} onChange={(e) => setTargetDate(e.target.value)} /></label>
      </div>
      {goal && <label>Status<select value={status} onChange={(e) => setStatus(e.target.value as GoalStatus)}>{GOAL_STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>}
      <label>Hur följs målet?
        <select value={numeric ? 'tal' : 'text'} onChange={(e) => setNumeric(e.target.value === 'tal')}>
          <option value="tal">Med siffror</option>
          <option value="text">Med beskrivningar</option>
        </select>
      </label>
      {numeric && (
        <>
          <label>Enhet<input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Ex. ord per minut" /></label>
          <div className="form-grid">
            <label>Nuläge<input inputMode="decimal" value={baseline} onChange={(e) => setBaseline(e.target.value)} placeholder="Ex. 62" /></label>
            <label>Målvärde<input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="Ex. 85" /></label>
          </div>
          {from !== null && from === to && <p className="field-error" role="alert">Nuläge och målvärde kan inte vara samma.</p>}
        </>
      )}
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}

export function MeasurementModal({ goal, measurement, onClose, onSave }: { goal: Goal; measurement?: Measurement; onClose: () => void; onSave: (m: Measurement) => void }) {
  const today = toIsoDate(new Date())
  const [date, setDate] = useState(measurement?.date ?? today)
  const [value, setValue] = useState(measurement?.value == null ? '' : formatInput(measurement.value))
  const [observation, setObservation] = useState(measurement?.observation ?? '')

  const parsed = parseDecimal(value)
  const personalNumber = containsPersonalNumber(observation)
  const badNumber = value.trim() !== '' && parsed === null
  // Ett sifferlöst tillfälle får sparas även för mätbara mål, så länge något har observerats.
  const hasContent = parsed !== null || observation.trim() !== ''

  function save() {
    onSave({ ...(measurement ?? newRecord()), goalId: goal.id, date, value: parsed, observation: observation.trim() })
  }

  return (
    <Modal eyebrow={goal.description} title={measurement ? 'Ändra mättillfälle' : 'Nytt mättillfälle'} submitLabel="Spara mättillfälle" disabled={!date || date > today || badNumber || !hasContent || personalNumber} onClose={onClose} onSubmit={save}>
      <div className="form-grid">
        <label>Datum<input type="date" max={today} value={date} onChange={(e) => setDate(e.target.value)} /></label>
        {(goal.metric || measurement?.value != null) && (
          <label>Resultat{goal.metric && ` (${goal.metric.unit})`}<input autoFocus inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={badNumber} /></label>
        )}
      </div>
      {badNumber && <p className="field-error" role="alert">Skriv ett tal, till exempel 72 eller 72,5.</p>}
      <label>Vad observerades?<textarea value={observation} onChange={(e) => setObservation(e.target.value)} rows={3} placeholder="Det du såg eller hörde, inte tolkningen av det." /></label>
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}

/** Utan tusentalsmellanrum, så att fältet går att tolka igen. */
function formatInput(n: number): string {
  return String(n).replace('.', ',')
}
