import { useState } from 'react'
import { ArrowLeft, MessageSquareText, Plus, ShieldCheck } from 'lucide-react'
import { EarlierCaseData } from '../components/EarlierData'
import { InterventionPanel } from '../components/InterventionList'
import { DueBadge, PersonalNumberError } from '../components/ui'
import { appendNote } from '../domain/cases'
import { formatRelative } from '../domain/dates'
import { containsPersonalNumber } from '../domain/students'
import { CHOOSABLE_STATUSES, PRIORITIES, type CaseItem, type Intervention, type Priority, type Student } from '../domain/types'
import { useDraft } from '../useDraft'

const TABS = ['Översikt', 'Anteckningar'] as const

type Props = {
  item: CaseItem
  students: Student[]
  interventions: Intervention[]
  backLabel: string
  onBack: () => void
  onSelectIntervention: (id: string) => void
  onNewIntervention: () => void
  /** Med meddelande visas en notis där ändringen går att ångra. */
  onUpdate: (p: Partial<CaseItem>, message?: string) => void
  onNotify: (msg: string) => void
  onPrompt: () => void
}

export function CaseDetail({ item, students, interventions, backLabel, onBack, onSelectIntervention, onNewIntervention, onUpdate, onNotify, onPrompt }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Översikt')
  const [note, setNote] = useDraft(`note:${item.id}`)
  const [nextDraft, setNextDraft] = useState(item.next)
  const badNote = containsPersonalNumber(note)
  const badNext = containsPersonalNumber(nextDraft)
  const statuses = CHOOSABLE_STATUSES.includes(item.status) ? CHOOSABLE_STATUSES : [item.status, ...CHOOSABLE_STATUSES]

  function addNote() {
    const text = note.trim()
    if (!text || badNote) return
    onUpdate({ notes: appendNote(item.notes, text) })
    setNote('')
    onNotify('Anteckningen sparades')
  }

  function saveNext() {
    if (badNext || nextDraft.trim() === item.next) return
    onUpdate({ next: nextDraft.trim() }, 'Nästa steg sparades')
  }

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div><div className="eyebrow">{item.id} · {item.area}</div><h1>{item.title}</h1><p className="lead">{item.grade} <span>·</span> Ändrad {formatRelative(item.updatedAt).toLowerCase()}</p></div>
        <div className="detail-actions"><DueBadge item={item} /><button className="btn secondary" onClick={onPrompt}><MessageSquareText size={15} /> Prompt till ChatGPT</button></div>
      </div>
      <div className="status-row">
        <span id="status-label">Status</span>
        <div className="segments" role="group" aria-labelledby="status-label">
          {statuses.map((s) => <button key={s} aria-pressed={item.status === s} onClick={() => { if (s !== item.status) onUpdate({ status: s }, `Status ändrad till ${s.toLowerCase()}`) }}>{s}</button>)}
        </div>
        <span className="muted">Allt du ändrar här sparas direkt.</span>
      </div>
      <div className="detail-tabs" role="tablist">
        {TABS.map((t) => <button role="tab" aria-selected={tab === t} className={tab === t ? 'selected' : ''} onClick={() => setTab(t)} key={t}>{t}</button>)}
      </div>

      {tab === 'Översikt' && (
        <div className="detail-grid">
          <section className="panel">
            <div className="section-heading"><div><h2>Nästa steg</h2><p>Det viktigaste att göra härnäst.</p></div></div>
            <textarea className="next-action" aria-label="Nästa steg" value={nextDraft} onChange={(e) => setNextDraft(e.target.value)} onBlur={saveNext} rows={2} placeholder="Vad ska göras härnäst, och av vem?" />
            {badNext && <PersonalNumberError hint="Fältet sparas inte förrän det är borta." />}
            <label className="field-label">Deadline eller uppföljning
              <input type="date" value={item.followUpDate ?? ''} onChange={(e) => onUpdate({ followUpDate: e.target.value || null }, e.target.value ? 'Datumet sparades' : 'Datumet togs bort')} />
            </label>
            <label className="field-label">Elev
              <select value={item.studentId ?? ''} onChange={(e) => onUpdate({ studentId: e.target.value || null }, 'Eleven sparades')}>
                <option value="">Ingen elev</option>
                {students.filter((s) => !s.archived || s.id === item.studentId).map((s) => <option key={s.id} value={s.id}>{s.alias} · {s.grade}</option>)}
              </select>
            </label>
            <label className="field-label">Prioritet<select value={item.priority} onChange={(e) => onUpdate({ priority: e.target.value as Priority }, 'Prioriteten sparades')}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
          </section>
          <InterventionPanel interventions={interventions} students={students} emptyText="Inga insatser är kopplade till ärendet." onSelect={onSelectIntervention} onNew={onNewIntervention} />
          <EarlierCaseData item={item} />
        </div>
      )}

      {tab === 'Anteckningar' && (
        <section className="panel notes-panel">
          <h2>Egna minnesanteckningar</h2>
          <p className="panel-desc">Bara det du själv behöver minnas. Elevdokumentation skrivs i Prorenata.</p>
          <div className="notes-content">{item.notes || 'Inga anteckningar ännu.'}</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Skriv en kort anteckning" aria-label="Ny anteckning" />
          {badNote && <PersonalNumberError hint="Ta bort det innan du lägger till anteckningen." />}
          <button className="btn primary" onClick={addNote} disabled={!note.trim() || badNote}><Plus size={15} /> Lägg till anteckning</button>
        </section>
      )}

      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Stödet ersätter inte professionell bedömning, skolans rutiner eller beslut enligt gällande regelverk.</div>
    </div>
  )
}
