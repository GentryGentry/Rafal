import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowUp, Copy, ExternalLink, KeyRound, RotateCcw, ShieldCheck, Sparkles, Square } from 'lucide-react'
import type { Chat } from '../ai/useChat'
import { AnswerText } from '../components/AnswerText'
import { PersonalNumberError } from '../components/ui'
import { caseContext } from '../domain/assistant'
import { toIsoDate } from '../domain/dates'
import { currentSections, type Law } from '../domain/law'
import { containsPersonalNumber } from '../domain/students'
import type { Workspace } from '../domain/types'

const EXAMPLES = [
  'En elev i årskurs 5 lämnar textuppgifter i matematik tomma men räknar säkert. Vad bör jag undersöka först?',
  'Ge mig tre sätt att starta upp en svår text i helklass så att alla kommer igång.',
  'När måste skolan utreda behovet av särskilt stöd?',
]

function KeyForm({ onConnect }: { onConnect: (key: string) => void }) {
  const [key, setKey] = useState('')
  return (
    <section className="panel key-panel">
      <h2><KeyRound size={17} aria-hidden="true" /> Koppla in AI-stödet</h2>
      <p>AI-stödet använder Claude och behöver en egen nyckel. Den skapas i <a href="https://platform.claude.com/settings/keys" target="_blank" rel="noreferrer">Claude Console <ExternalLink size={12} aria-hidden="true" /></a>, där du också betalar för det du använder. Sätt ett månadstak där innan du börjar.</p>
      <form onSubmit={(e) => { e.preventDefault(); if (key.trim()) onConnect(key) }}>
        <input type="password" aria-label="Nyckel" autoComplete="off" value={key} onChange={(e) => setKey(e.target.value)} placeholder="sk-ant-…" />
        <button className="btn primary" disabled={!key.trim()}>Spara nyckeln</button>
      </form>
      <p className="muted">Nyckeln sparas okrypterad i den här webbläsaren och följer inte med i säkerhetskopian. Använd den inte på en delad dator.</p>
    </section>
  )
}

type Props = {
  chat: Chat; law: Law; workspace: Workspace
  question: string; setQuestion: (q: string) => void
  caseId: string; setCaseId: (id: string) => void
  onOpenLaw: (query: string) => void; onNotify: (text: string) => void
}

export function AssistantPage({ chat, law, workspace, question, setQuestion, caseId, setCaseId, onOpenLaw, onNotify }: Props) {
  const { turns, partial, error, cut, connection } = chat
  const end = useRef<HTMLDivElement>(null)
  const today = toIsoDate(new Date())
  const sections = useMemo(() => currentSections(law, today), [law, today])
  const item = workspace.cases.find((c) => c.id === caseId)
  const context = item ? caseContext(item, workspace.interventions, workspace.students) : ''
  const alreadySent = Boolean(context) && turns.some((t) => t.sent.includes(context))
  const blocked = containsPersonalNumber(question) || containsPersonalNumber(context)
  const busy = partial !== null
  const ready = connection === 'claude' || connection === 'key'

  useEffect(() => { if (turns.length) end.current?.scrollIntoView({ block: 'end' }) }, [turns.length, busy])

  function send() {
    const text = question.trim()
    if (!text || blocked || busy || !ready) return
    chat.send(text, alreadySent ? '' : context)
    setQuestion('')
  }

  async function copy(text: string) {
    try {
      await navigator.clipboard.writeText(text.replaceAll('**', ''))
      onNotify('Svaret kopierades')
    } catch {
      onNotify('Kunde inte kopiera. Markera texten i stället.')
    }
  }

  return (
    <div className="page assistant-page">
      <div className="page-heading">
        <div><h1>AI-stöd</h1><p className="lead">Resonera om ett ärende, få förslag på insatser och fråga om skollagen.</p></div>
        {turns.length > 0 && <button className="btn secondary" onClick={chat.reset}><RotateCcw size={15} /> Ny chatt</button>}
      </div>

      {connection === 'none' && <KeyForm onConnect={chat.connect} />}
      {connection === 'unavailable' && <section className="panel"><h2>AI-stödet är inte tillgängligt här</h2><p className="panel-desc">Öppna sidan inloggad på claude.ai, eller använd appen som fil med en egen nyckel.</p></section>}

      {!turns.length && ready && (
        <section className="panel">
          <h2>Prova till exempel</h2>
          <div className="example-list">{EXAMPLES.map((e) => <button key={e} onClick={() => setQuestion(e)}>{e}</button>)}</div>
        </section>
      )}

      <div className="chat-log" role="log" aria-label="Samtal">
        {turns.map((t, i) => t.role === 'user'
          ? <div className="chat-question" key={i}>{t.text}{t.sent.startsWith('<ärende>') && <small>Ärendets uppgifter följde med</small>}</div>
          : (
            <section className="panel chat-answer" key={i}>
              <AnswerText text={t.text} sections={sections} onOpenLaw={onOpenLaw} />
              <button className="btn secondary" onClick={() => void copy(t.text)}><Copy size={14} /> Kopiera</button>
            </section>
          ))}
        {busy && <section className="panel chat-answer" aria-busy="true">{partial ? <AnswerText text={partial} sections={sections} onOpenLaw={onOpenLaw} /> : <p className="muted thinking"><Sparkles size={15} aria-hidden="true" /> Tänker. Det kan ta upp till en minut.</p>}</section>}
        {cut && <p className="muted">Svaret blev för långt och klipptes av. Be om fortsättningen, eller fråga om mindre åt gången.</p>}
        {error && <div className="chat-error" role="alert"><span>{error}</span>{ready && turns.at(-1)?.role === 'user' && <button className="btn secondary" onClick={chat.retry}>Försök igen</button>}</div>}
        <div ref={end} className="chat-end" />
      </div>

      <section className="panel composer">
        <textarea aria-label="Din fråga" rows={3} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Beskriv situationen utan namn eller annat som pekar ut eleven"
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() } }} />
        {blocked && <PersonalNumberError hint="Ta bort det, annars går frågan inte att skicka." />}
        <div className="composer-row">
          <select aria-label="Ta med ett ärende" value={item ? caseId : ''} onChange={(e) => setCaseId(e.target.value)}>
            <option value="">Ta inte med något ärende</option>
            {workspace.cases.filter((c) => c.status !== 'Avslutat' || c.id === caseId).map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
          </select>
          {busy
            ? <button className="btn secondary" onClick={chat.stop}><Square size={13} /> Stoppa</button>
            : <button className="btn primary" onClick={send} disabled={!question.trim() || blocked || !ready}><ArrowUp size={15} /> Skicka</button>}
        </div>
        {context && <details className="sent-context" open={!alreadySent}><summary>{alreadySent ? 'Ärendet har redan skickats i den här chatten' : 'Det här följer med från ärendet'}</summary><p>{context}</p></details>}
      </section>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /><span>Frågorna skickas till Anthropic, som driver Claude. Skriv bara sådant som inte kan kopplas till en riktig elev. AI kan ha fel, så kontrollera i lagtexten och använd din egen bedömning.</span></div>
      {connection === 'key' && <button className="text-button" onClick={() => chat.connect('')}>Ta bort nyckeln från den här webbläsaren</button>}
    </div>
  )
}
