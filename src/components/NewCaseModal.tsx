import { useEffect, useState } from 'react'
import { Plus, ShieldCheck, X } from 'lucide-react'
import { CASE_AREAS } from '../areas'
import { GlassLayer } from '../glass/GlassLayer'
import { addDays, toIsoDate } from '../domain/dates'
import { PRIORITIES, type Priority } from '../domain/types'

export type NewCaseInput = { title: string; area: string; grade: string; priority: Priority; followUpDate: string | null }

export function NewCaseModal({ defaultArea, onClose, onCreate }: { defaultArea?: string; onClose: () => void; onCreate: (input: NewCaseInput) => void }) {
  const [title, setTitle] = useState('')
  const [area, setArea] = useState(defaultArea && CASE_AREAS.some((a) => a.name === defaultArea) ? defaultArea : CASE_AREAS[0].name)
  const [grade, setGrade] = useState('')
  const [priority, setPriority] = useState<Priority>('Normal')
  const [followUpDate, setFollowUpDate] = useState(toIsoDate(addDays(new Date(), 28)))

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    onCreate({ title: title.trim(), area, grade: grade.trim() || 'Ej angiven', priority, followUpDate: followUpDate || null })
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form className="modal glass" role="dialog" aria-modal="true" aria-labelledby="new-case-title" onSubmit={submit}>
        <GlassLayer />
        <div className="modal-head">
          <div><div className="eyebrow">NYTT ARBETSÄRENDE</div><h2 id="new-case-title">Skapa ärende</h2></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Stäng"><X size={18} /></button>
        </div>
        <label>Ärendets rubrik<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Pedagogisk kartläggning" /></label>
        <div className="form-grid">
          <label>Arbetsområde<select value={area} onChange={(e) => setArea(e.target.value)}>{CASE_AREAS.map((a) => <option key={a.name}>{a.name}</option>)}</select></label>
          <label>Årskurs / grupp<input value={grade} onChange={(e) => setGrade(e.target.value)} placeholder="Ex. Årskurs 4" /></label>
        </div>
        <div className="form-grid">
          <label>Prioritet<select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
          <label>Planerad uppföljning<input type="date" value={followUpDate} onChange={(e) => setFollowUpDate(e.target.value)} /></label>
        </div>
        <div className="privacy-note"><ShieldCheck size={16} aria-hidden="true" /><span>Använd endast fiktiva eller helt avidentifierade uppgifter i denna prototyp.</span></div>
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Avbryt</button>
          <button type="submit" className="btn primary" disabled={!title.trim()}><Plus size={16} /> Skapa ärende</button>
        </div>
      </form>
    </div>
  )
}
