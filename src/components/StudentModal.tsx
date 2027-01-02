import { useState } from 'react'
import { ShieldCheck } from 'lucide-react'
import { newRecord } from '../domain/records'
import { containsPersonalNumber } from '../domain/students'
import type { Student } from '../domain/types'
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
      <label>Elevens benämning<input autoFocus value={alias} onChange={(e) => setAlias(e.target.value)} aria-invalid={hasPersonalNumber} /></label>
      {hasPersonalNumber && <PersonalNumberError hint={`Använd till exempel ”${suggestedAlias}”.`} />}
      <label>Årskurs / grupp<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Ex. Årskurs 4" /></label>
      {gradeError && <PersonalNumberError />}
      <div className="privacy-note"><ShieldCheck size={16} aria-hidden="true" /><span>Skriv aldrig elevens namn. Förslaget går att byta mot en egen kod. Prototypen sparar i webbläsaren utan kryptering.</span></div>
    </Modal>
  )
}
