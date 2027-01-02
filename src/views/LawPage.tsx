import { useMemo } from 'react'
import { Copy, ExternalLink, Scale, Search, X } from 'lucide-react'
import { copyText } from '../clipboard'
import { Empty } from '../components/ui'
import { formatFullDate, toIsoDate } from '../domain/dates'
import { chaptersInForce, currentSections, isFuture, searchLaw, sectionLabel, upcomingVersions, type Law, type Section } from '../domain/law'
import { lawPrompt } from '../domain/prompt'

const TOPICS = ['Särskilt stöd', 'Extra anpassningar', 'Åtgärdsprogram', 'Anpassad studiegång', 'Särskild undervisningsgrupp', 'Elevhälsa', 'Frånvaro', 'Nyanlända', 'Studiehandledning', 'Kränkande behandling', 'Överklagande', 'Tystnadsplikt']
const MAX = 40

function SectionCard({ section, law, today, open, onNotify }: { section: Section; law: Law; today: string; open: boolean; onNotify: (text: string) => void }) {
  const label = sectionLabel(section)
  const coming = upcomingVersions(law, section, today).filter((s) => s !== section)
  const future = isFuture(section, today)

  async function copy() {
    onNotify((await copyText(lawPrompt(section, law.amendedThrough, coming))) ? 'Frågan och lagtexten är kopierade. Klistra in i ChatGPT.' : 'Webbläsaren stoppade kopieringen. Markera texten i stället.')
  }
  return (
    <details className="panel law-section" open={open}>
      <summary><span className="law-number">{label}</span><b>{section.heading}</b>{future ? <span className="law-change">Gäller från {formatFullDate(section.from!)}</span> : section.until && <span className="law-change">Ändras {formatFullDate(section.until)}</span>}</summary>
      <p className="law-text">{section.text}</p>
      {coming.map((s) => <div className="law-coming" key={s.from}><b>Ny lydelse från {formatFullDate(s.from!)}</b><p className="law-text">{s.text}</p></div>)}
      {!future && section.until && !coming.length && <div className="law-coming"><b>Upphör att gälla {formatFullDate(section.until)}</b></div>}
      <button className="btn secondary" onClick={() => void copy()}><Copy size={14} /> Kopiera fråga till ChatGPT</button>
    </details>
  )
}

type Props = { law: Law; query: string; setQuery: (q: string) => void; onNotify: (text: string) => void }

export function LawPage({ law, query, setQuery, onNotify }: Props) {
  const today = toIsoDate(new Date())
  const sections = useMemo(() => currentSections(law, today), [law, today])
  const hits = useMemo(() => searchLaw(sections, query), [sections, query])
  const chapter = /^(\d+(?: [a-z])?) kap\.$/.exec(query.trim())?.[1] ?? ''

  return (
    <div className="page">
      <div className="page-heading"><div><h1>Skollagen</h1><p className="lead">Sök i den lydelse som gäller i dag.</p></div></div>
      <div className="law-tools">
        <div className="search-field law-search">
          <Search size={17} aria-hidden="true" />
          <input aria-label="Sök i skollagen" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök på ord eller paragraf, till exempel 3 kap. 7 §" />
          {query && <button className="icon-btn" aria-label="Rensa sökningen" onClick={() => setQuery('')}><X size={17} /></button>}
        </div>
        <select aria-label="Välj kapitel" value={chapter} onChange={(e) => setQuery(e.target.value && `${e.target.value} kap.`)}>
          <option value="">Alla kapitel</option>
          {chaptersInForce(law, today).map((c) => <option key={c.number} value={c.number}>{c.number} kap. {c.title}</option>)}
        </select>
      </div>

      {!query.trim() ? (
        <section className="panel">
          <h2>Vanliga ämnen</h2>
          <div className="topic-list">{TOPICS.map((t) => <button className="btn secondary" key={t} onClick={() => setQuery(t)}>{t}</button>)}</div>
        </section>
      ) : !hits.length ? (
        <section className="panel"><Empty icon={Scale} title="Inget i skollagen matchade" text="Prova ett annat eller kortare ord. En del regler finns i skolförordningen eller läroplanen, som inte ingår här." /></section>
      ) : (
        <>
          <p className="muted" role="status">{hits.length === 1 ? '1 paragraf' : `${hits.length} paragrafer`}{hits.length > MAX && `, de ${MAX} bästa träffarna visas`}</p>
          <div className="law-list">{hits.slice(0, MAX).map((s, i) => <SectionCard key={`${query}|${s.chapter}:${s.number}`} section={s} law={law} today={today} open={i === 0} onNotify={onNotify} />)}</div>
        </>
      )}
      <div className="footnote"><Scale size={14} aria-hidden="true" /><span>Skollag (2010:800) till och med SFS {law.amendedThrough}, hämtad {formatFullDate(law.fetched)}. Texten uppdateras inte av sig själv. <a href={law.source} target="_blank" rel="noreferrer">Kontrollera hos riksdagen <ExternalLink size={12} aria-hidden="true" /></a></span></div>
    </div>
  )
}
