import { useState } from 'react'
import { Plus, ShieldCheck } from 'lucide-react'
import { CASE_AREAS } from '../areas'
import { suggestedCaseFollowUp } from '../domain/cases'
import { containsPersonalNumber } from '../domain/students'
import { PRIORITIES, type Priority } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

export type NewCaseInput = { title: string; area: string; grade: string; priority: Priority; followUpDate: string | null }

export function NewCaseModal({ defaultArea, onClose, onCreate }: { defaultArea?: string; onClose: () => void; onCreate: (input: NewCaseInput) => void }) {
  const [title, setTitle] = useState('')
  const [area, setArea] = useState(defaultArea && CASE_AREAS.some((a) => a.name === defaultArea) ? defaultArea : CASE_AREAS[0].name)
  const [grade, setGrade] = useState('')
  const [priority, setPriority] = useState<Priority>('Normal')
  const [followUpDate, setFollowUpDate] = useState(suggestedCaseFollowUp())
  const personalNumber = [title, grade].some(containsPersonalNumber)

  function submit() {
    onCreate({ title: title.trim(), area, grade: grade.trim() || 'Ej angiven', priority, followUpDate: followUpDate || null })
  }

  return (
    <Modal title="Skapa ärende" submitLabel={<><Plus size={16} /> Skapa ärende</>} disabled={!title.trim() || personalNumber} onClose={onClose} onSubmit={submit}>
      <label>Ärendets rubrik<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Pedagogisk kartläggning" /></label>
      <div className="form-grid">
        <label>Arbetsområde<select value={area} onChange={(e) => setArea(e.target.value)}>{CASE_AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select></label>
        <label>Årskurs / grupp<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Ex. Årskurs 4" /></label>
      </div>
      <div className="form-grid">
        <label>Prioritet<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
        <label>Planerad uppföljning<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} /></label>
      </div>
      {personalNumber && <PersonalNumberError />}
      <div className="privacy-note"><ShieldCheck size={16} aria-hidden="true" /><span>Använd endast fiktiva eller helt avidentifierade uppgifter i denna prototyp.</span></div>
    </Modal>
  )
}
