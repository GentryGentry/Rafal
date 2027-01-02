import { useState } from 'react'
import { ArrowLeft, Copy, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { EarlierCaseData } from '../components/EarlierData'
import { InterventionPanel } from '../components/InterventionList'
import { DueBadge, PersonalNumberError } from '../components/ui'
import { appendNote } from '../domain/cases'
import { formatRelative } from '../domain/dates'
import { containsPersonalNumber } from '../domain/students'
import { CHOOSABLE_STATUSES, PRIORITIES, type CaseItem, type Intervention, type Priority, type Student } from '../domain/types'
import { useDraft } from '../useDraft'

const TABS = ['Översikt', 'Anteckningar', 'AI-stöd'] as const

/** Valda frågor följer med, så att prompten handlar om det man faktiskt undrar över. */
function reflectionPrompt(questions: string[]): string {
  return [
    'Hjälp mig att resonera kring ett pedagogiskt ärende. Skilj mellan observerade fakta, hypoteser och frågor som behöver undersökas vidare. ' +
    'Föreslå relevanta pedagogiska nästa steg på individ-, grupp- och organisationsnivå utan att dra slutsatser om diagnos eller fatta beslut om stöd.',
    ...(questions.length ? [`Utgå särskilt från de här frågorna:\n${questions.map((q) => `- ${q}`).join('\n')}`] : []),
  ].join('\n\n')
}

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
  /** Öppnar AI-stödet med frågan ifylld och ärendet valt. */
  onAsk: (question: string) => void
}

export function CaseDetail({ item, students, interventions, backLabel, onBack, onSelectIntervention, onNewIntervention, onUpdate, onNotify, onAsk }: Props) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('Översikt')
  const [note, setNote] = useDraft(`note:${item.id}`)
  const [nextDraft, setNextDraft] = useState(item.next)
  const badNote = containsPersonalNumber(note)
  const badNext = containsPersonalNumber(nextDraft)
  const prompt = reflectionPrompt(item.questions.filter((q) => item.questionsDone.includes(q)))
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

  async function copyPrompt() {
    try {
      await navigator.clipboard.writeText(prompt)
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
        <div className="detail-actions"><DueBadge item={item} /></div>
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

      {tab === 'AI-stöd' && (
        <section className="panel ai-panel">
          <div className="ai-header"><div className="ai-symbol"><Sparkles size={18} aria-hidden="true" /></div><div><h2>Pedagogiskt reflektionsstöd</h2><p>Välj vad du undrar över och fortsätt till AI-stödet.</p></div></div>
          <h3>Välj det du vill resonera om</h3>
          {item.questions.map((q) => (
            <label className="question-row" key={q}>
              <input type="checkbox" checked={item.questionsDone.includes(q)} onChange={(e) => onUpdate({ questionsDone: e.target.checked ? [...item.questionsDone, q] : item.questionsDone.filter((x) => x !== q) })} />
              <span>{q}</span>
            </label>
          ))}
          <div className="prompt-box">
            <b>Din fråga</b>
            <p className="prompt-text">{prompt}</p>
            <div className="privacy-note warn"><ShieldCheck size={16} aria-hidden="true" /><span>Inget skickas förrän du trycker på Skicka på nästa sida. Där ser du också vad som följer med från ärendet.</span></div>
            <div className="button-row">
              <button className="btn primary" onClick={() => onAsk(prompt)}><Sparkles size={14} /> Fortsätt till AI-stöd</button>
              <button className="btn secondary" onClick={copyPrompt}><Copy size={14} /> Kopiera frågan</button>
            </div>
          </div>
        </section>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Stödet ersätter inte professionell bedömning, skolans rutiner eller beslut enligt gällande regelverk.</div>
    </div>
  )
}
