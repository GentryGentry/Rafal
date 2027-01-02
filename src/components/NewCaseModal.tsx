import { useState } from 'react'
import { Plus, ShieldCheck } from 'lucide-react'
import { AREAS } from '../areas'
import { suggestedCaseFollowUp } from '../domain/cases'
import { containsPersonalNumber } from '../domain/students'
import { PRIORITIES, type Priority, type Student } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

export type NewCaseInput = { title: string; next: string; studentId: string | null; area: string; grade: string; priority: Priority; followUpDate: string | null }

export function NewCaseModal({ students, defaultStudentId, onClose, onCreate }: { students: Student[]; defaultStudentId?: string; onClose: () => void; onCreate: (input: NewCaseInput) => void }) {
  const [title, setTitle] = useState('')
  const [next, setNext] = useState('')
  const [area, setArea] = useState(AREAS[0])
  const [studentId, setStudentId] = useState(defaultStudentId ?? '')
  /** null = inte ändrad för hand, då följer den elevens årskurs. */
  const [ownGrade, setOwnGrade] = useState<string | null>(null)
  const grade = ownGrade ?? students.find((s) => s.id === studentId)?.grade ?? ''
  const [priority, setPriority] = useState<Priority>('Normal')
  const [followUpDate, setFollowUpDate] = useState(suggestedCaseFollowUp())
  const personalNumber = [title, next, grade].some(containsPersonalNumber)

  function submit() {
    onCreate({ title: title.trim(), next: next.trim(), studentId: studentId || null, area, grade: grade.trim() || 'Ej angiven', priority, followUpDate: followUpDate || null })
  }

  return (
    <Modal title="Skapa ärende" submitLabel={<><Plus size={16} /> Skapa ärende</>} disabled={!title.trim() || personalNumber} onClose={onClose} onSubmit={submit}>
      <label>Ärendets rubrik<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Pedagogisk kartläggning" /></label>
      <label>Nästa steg<input value={next} onChange={(e) => setNext(e.target.value)} placeholder="Valfritt. Ex. Boka möte med klassläraren" /></label>
      <div className="form-grid">
        <label>Elev
          <select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Ingen elev</option>
            {students.filter((s) => !s.archived).map((s) => <option key={s.id} value={s.id}>{s.alias} · {s.grade}</option>)}
          </select>
        </label>
        <label>Årskurs / grupp<input value={grade} onChange={(e) => setOwnGrade(e.target.value)} placeholder="Ex. Årskurs 4" /></label>
      </div>
      <div className="form-grid">
        <label>Gäller<select value={area} onChange={(e) => setArea(e.target.value)}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></label>
        <label>Prioritet<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label>Deadline eller uppföljning<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} /></label>
      </div>
      {personalNumber && <PersonalNumberError />}
      <div className="privacy-note"><ShieldCheck size={16} aria-hidden="true" /><span>Använd endast fiktiva eller helt avidentifierade uppgifter i denna prototyp.</span></div>
    </Modal>
  )
}
