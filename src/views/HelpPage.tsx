import { useRef } from 'react'
import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { toIsoDate } from '../domain/dates'
import { serializeWorkspace } from '../domain/storage'
import type { Workspace } from '../domain/types'

const GUIDE = [
  { title: 'Börja med eleven', text: 'Lägg till en benämning som ”Elev A”, aldrig ett namn. Skriv nuläge och styrkor, och sätt ett mål med ett tydligt utgångsläge.' },
  { title: 'Samla arbetet i ett ärende', text: 'Ärendet håller ihop anteckningar, nästa steg och var i processen du är. Ge det alltid ett datum för uppföljning.' },
  { title: 'Planera en insats', text: 'Välj om den gäller en elev, en grupp eller organisationen. Koppla den till elevens mål, så ser du vad som har hänt sedan start.' },
  { title: 'Logga när det blir av', text: 'Tryck ”Blev av idag” efter varje tillfälle. Skriv också upp när det inte blev av. Annars går det inte att veta om insatsen har prövats på riktigt.' },
  { title: 'Utvärdera och bestäm', text: 'Bedöm först om insatsen genomfördes, sedan vad som har förändrats. Välj att fortsätta, justera eller avsluta.' },
]

const QUESTIONS = [
  { q: 'Varför syns inte allt på översikten?', a: 'Den visar det som är försenat och det som infaller inom 14 dagar. Allt annat med datum finns i kalendern.' },
  { q: 'Vad betyder ”Riskerar att glömmas”?', a: 'Arbete som pågår utan datum för uppföljning, eller ärenden som inte har ändrats på 30 dagar.' },
  { q: 'Får jag påminnelser på mobilen?', a: 'Nej. Appen skickar inga notiser, så du behöver öppna den för att se vad som är på gång.' },
  { q: 'Kan jag se samma innehåll på en annan dator?', a: 'Inte automatiskt. Spara en säkerhetskopia här och läs in den där.' },
]

type Props = { workspace: Workspace; onImport: (json: string) => void; onReset: () => void; onClear: () => void; onNotify: (text: string) => void }

export function HelpPage({ workspace, onImport, onReset, onClear, onNotify }: Props) {
  const file = useRef<HTMLInputElement>(null)

  function download() {
    const url = URL.createObjectURL(new Blob([serializeWorkspace(workspace)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `dash-kopia-${toIsoDate(new Date())}.json`
    link.click()
    // Safari hinner inte läsa filen om adressen tas bort direkt.
    window.setTimeout(() => URL.revokeObjectURL(url), 10_000)
    onNotify('Säkerhetskopian laddas ned')
  }

  async function read(e: React.ChangeEvent<HTMLInputElement>) {
    const chosen = e.target.files?.[0]
    // Töms så att samma fil går att välja igen.
    e.target.value = ''
    if (!chosen) return
    try {
      onImport(await chosen.text())
    } catch {
      onNotify('Filen gick inte att läsa')
    }
  }

  return (
    <div className="page">
      <div className="page-heading"><div><h1>Hjälp och data</h1><p className="lead">Så arbetar du i DASH, och så skyddar du det du har skrivit.</p></div></div>
      <div className="detail-grid student-grid">
        <div className="goal-list">
          <section className="panel">
            <h2>Så hänger det ihop</h2>
            <ol className="guide-list">{GUIDE.map((g) => <li key={g.title}><b>{g.title}</b><p>{g.text}</p></li>)}</ol>
          </section>
          <section className="panel">
            <h2>Vanliga frågor</h2>
            <dl className="faq-list">{QUESTIONS.map(({ q, a }) => <div key={q}><dt>{q}</dt><dd>{a}</dd></div>)}</dl>
          </section>
        </div>
        <aside className="student-side">
          <section className="panel data-panel">
            <h2>Säkerhetskopia</h2>
            <p>Allt sparas bara i den här webbläsaren. Rensas den försvinner innehållet, så spara en kopia med jämna mellanrum.</p>
            <button className="btn primary" onClick={download}><Download size={15} /> Spara säkerhetskopia</button>
            <button className="btn secondary" onClick={() => file.current?.click()}><Upload size={15} /> Läs in säkerhetskopia</button>
            <input ref={file} type="file" accept=".json,application/json" hidden aria-label="Välj säkerhetskopia" onChange={read} />
            <p className="muted">Filen är inte krypterad. Den som öppnar den kan läsa allt.</p>
          </section>
          <section className="panel data-panel">
            <h2>Exempeldata</h2>
            <p>Börja om med påhittade exempel, eller ta bort allt och börja med en tom app.</p>
            <button className="btn secondary" onClick={onReset}><RotateCcw size={15} /> Återställ exempeldata</button>
            <button className="btn secondary danger-text" onClick={onClear}><Trash2 size={15} /> Ta bort allt innehåll</button>
          </section>
          <section className="panel data-panel">
            <h2>Kortkommando</h2>
            <p>Sök var du än är med Ctrl K, eller ⌘K på Mac.</p>
          </section>
        </aside>
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Använd bara påhittade eller helt avidentifierade uppgifter. Appen är inte godkänd för riktiga elevuppgifter.</div>
    </div>
  )
}
