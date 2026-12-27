import { useState } from 'react'
import { ArrowLeft, Check, Copy, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { InterventionPanel } from '../components/InterventionList'
import { DueBadge, PersonalNumberError, StatusBadge } from '../components/ui'
import { appendNote } from '../domain/cases'
import { formatRelative } from '../domain/dates'
import { containsPersonalNumber } from '../domain/students'
import { PRIORITIES, STAGES, STATUSES, type CaseItem, type Intervention, type Priority, type Status, type Student } from '../domain/types'
import { useDraft } from '../useDraft'

const TABS = ['Översikt', 'Anteckningar', 'Reflektionsstöd'] as const

const REFLECTION_PROMPT =
  'Hjälp mig att resonera kring ett pedagogiskt ärende. Skilj mellan observerade fakta, hypoteser och frågor som behöver undersökas vidare. ' +
  'Föreslå relevanta pedagogiska nästa steg på individ-, grupp- och organisationsnivå utan att dra slutsatser om diagnos eller fatta beslut om stöd.'

type Props = {
  item: CaseItem
  students: Student[]
  interventions: Intervention[]
  backLabel: string
  onBack: () => void
  onSelectIntervention: (id: string) => void
  onNewIntervention: () => void
  onUpdate: (p: Partial<CaseItem>) => void
  onNotify: (msg: string) => void
}

export function CaseDetail({ item, students, interventions, backLabel, onBack, onSelectIntervention, onNewIntervention, onUpdate, onNotify }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Översikt')
  const [note, setNote] = useDraft(`note:${item.id}`)
  const [nextDraft, setNextDraft] = useState(item.next)
  const badNote = containsPersonalNumber(note)
  const badNext = containsPersonalNumber(nextDraft)

  function addNote() {
    const text = note.trim()
    if (!text || badNote) return
    onUpdate({ notes: appendNote(item.notes, text) })
    setNote('')
    onNotify('Anteckningen sparades')
  }

  function saveNext() {
    if (badNext || nextDraft.trim() === item.next) return
    onUpdate({ next: nextDraft.trim() })
    onNotify('Nästa steg uppdaterades')
  }

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(REFLECTION_PROMPT)
      onNotify('Prompten kopierades')
    } catch {
      onNotify('Kunde inte kopiera – markera texten manuellt')
    }
  }

  return (
    <div className="page detail-page">
      <button className="back-link" onClick={onBack}><ArrowLeft size={15} aria-hidden="true" /> Tillbaka till {backLabel}</button>
      <div className="detail-heading">
        <div><div className="eyebrow">{item.id} · {item.area}</div><h1>{item.title}</h1><p className="lead">{item.grade} <span>·</span> Ändrad {formatRelative(item.updatedAt).toLowerCase()}</p></div>
        <div className="detail-actions"><DueBadge item={item} /><StatusBadge status={item.status} /></div>
      </div>
      <div className="detail-tabs" role="tablist">
        {TABS.map((t) => <button role="tab" aria-selected={tab === t} className={tab === t ? 'selected' : ''} onClick={() => setTab(t)} key={t}>{t}</button>)}
      </div>

      {tab === 'Översikt' && (
        <div className="detail-grid">
          <section className="panel detail-main">
            <div className="section-heading"><div><h2>Ärendets process</h2><p>Markera var i arbetsflödet ärendet befinner sig. Strukturen stödjer professionell bedömning – den fattar inga beslut.</p></div></div>
            <ol className="stage-list">
              {STAGES.map((s, i) => (
                <li key={s}>
                  <button className={`stage ${i === item.phase ? 'current' : i < item.phase ? 'done' : ''}`} aria-current={i === item.phase ? 'step' : undefined} onClick={() => onUpdate({ phase: i })}>
                    <span className="stage-number">{i < item.phase ? <Check size={13} aria-label="Klart" /> : i + 1}</span><span>{s}</span>{i === item.phase && <span className="current-label">Aktuellt steg</span>}
                  </button>
                </li>
              ))}
            </ol>
          </section>
          <section className="panel">
            <div className="section-heading"><div><h2>Nästa steg</h2><p>Det viktigaste att göra härnäst.</p></div></div>
            <textarea className="next-action" aria-label="Nästa steg" value={nextDraft} onChange={(e) => setNextDraft(e.target.value)} onBlur={saveNext} rows={2} placeholder="Vad ska göras härnäst, och av vem?" />
            {badNext && <PersonalNumberError hint="Fältet sparas inte förrän det är borta." />}
            <label className="field-label">Planerad uppföljning / utvärdering
              <input type="date" value={item.followUpDate ?? ''} onChange={(e) => onUpdate({ followUpDate: e.target.value || null })} />
            </label>
            <label className="field-label">Elev
              <select value={item.studentId ?? ''} onChange={(e) => onUpdate({ studentId: e.target.value || null })}>
                <option value="">Ingen elev</option>
                {students.filter((s) => !s.archived || s.id === item.studentId).map((s) => <option key={s.id} value={s.id}>{s.alias} · {s.grade}</option>)}
              </select>
            </label>
            <label className="field-label">Status<select value={item.status} onChange={(e) => onUpdate({ status: e.target.value as Status })}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></label>
            <label className="field-label">Prioritet<select value={item.priority} onChange={(e) => onUpdate({ priority: e.target.value as Priority })}>{PRIORITIES.map((p) => <option key={p}>{p}</option>)}</select></label>
          </section>
          <InterventionPanel interventions={interventions} students={students} emptyText="Inga insatser är kopplade till ärendet." onSelect={onSelectIntervention} onNew={onNewIntervention} />
        </div>
      )}

      {tab === 'Anteckningar' && (
        <section className="panel notes-panel">
          <h2>Arbetsanteckningar</h2>
          <p className="panel-desc">Håll anteckningarna korta, relevanta och avidentifierade. Skilj på observation, tolkning och hypotes.</p>
          <div className="notes-content">{item.notes || 'Inga anteckningar ännu.'}</div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Skriv en ny fiktiv eller avidentifierad arbetsanteckning..." aria-label="Ny anteckning" />
          {badNote && <PersonalNumberError hint="Ta bort det innan du lägger till anteckningen." />}
          <button className="btn primary" onClick={addNote} disabled={!note.trim() || badNote}><Plus size={15} /> Lägg till anteckning</button>
        </section>
      )}

      {tab === 'Reflektionsstöd' && (
        <section className="panel ai-panel">
          <div className="ai-header"><div className="ai-symbol"><Sparkles size={18} aria-hidden="true" /></div><div><h2>Pedagogiskt reflektionsstöd</h2><p>Frågor att använda som stöd i din professionella analys.</p></div><span className="local-label">Ingen AI-koppling</span></div>
          <h3>Frågor att överväga</h3>
          {item.questions.map((q) => (
            <label className="question-row" key={q}>
              <input type="checkbox" checked={item.questionsDone.includes(q)} onChange={(e) => onUpdate({ questionsDone: e.target.checked ? [...item.questionsDone, q] : item.questionsDone.filter((x) => x !== q) })} />
              <span>{q}</span>
            </label>
          ))}
          <div className="prompt-box">
            <b>Generell prompt för en godkänd AI-tjänst</b>
            <p>{REFLECTION_PROMPT}</p>
            <div className="privacy-note warn"><ShieldCheck size={16} aria-hidden="true" /><span>Klistra aldrig in elevuppgifter i en extern AI-tjänst som inte är godkänd av huvudmannen. Beskriv situationen generellt.</span></div>
            <button className="btn secondary" onClick={copyPrompt}><Copy size={14} /> Kopiera prompt</button>
          </div>
        </section>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Stödet ersätter inte professionell bedömning, skolans rutiner eller beslut enligt gällande regelverk.</div>
    </div>
  )
}
