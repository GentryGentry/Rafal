import { useRef } from 'react'
import { Download, RotateCcw, ShieldCheck, Trash2, Upload } from 'lucide-react'
import { toIsoDate } from '../domain/dates'
import { serializeWorkspace } from '../domain/storage'
import type { Workspace } from '../domain/types'

const GUIDE = [
  { title: 'Börja dagen på översikten', text: 'Listan visar allt med datum, i den ordning det ska göras. Har två saker samma datum kommer hög prioritet först.' },
  { title: 'Gör arbetet i Prorenata', text: 'Raden säger vilken elev och vad det gäller. Kartläggningar, åtgärdsprogram, mål och utvärderingar skrivs i Prorenata, aldrig här.' },
  { title: 'Tryck ”Klar” när det är gjort', text: 'Välj nästa datum, eller säg att ärendet är klart. Då försvinner raden eller flyttas till rätt plats.' },
  { title: 'Ge allt ett datum', text: 'Det som saknar datum hamnar i en egen ruta på översikten, så att det inte glöms bort.' },
  { title: 'Lägg in eleverna du arbetar med', text: 'Använd en benämning som ”Elev A”, aldrig ett namn. På översikten ser du alla elever och deras närmaste datum.' },
]

const QUESTIONS = [
  { q: 'Behöver jag spara?', a: 'Nej. Det du ändrar på en sida sparas direkt, och i textfält när du lämnar fältet. Bara rutor som öppnas ovanpå sidan har en spara-knapp.' },
  { q: 'Hur byter jag status på ett ärende?', a: 'Öppna ärendet och tryck på statusen högst upp. Blev det fel går det att ångra i notisen.' },
  { q: 'Var är målen och mätningarna?', a: 'De dokumenteras i Prorenata. Det du redan hade skrivit i DASH finns under ”Tidigare uppgifter” på eleven och insatsen.' },
  { q: 'Är DASH kopplat till Prorenata?', a: 'Nej. Du söker upp eleven där själv, och datum som ändras i Prorenata behöver du ändra här också.' },
  { q: 'Vad skickas till AI-stödet?', a: 'Bara det du själv skriver, det ärende du väljer att ta med och lagtext. Elevens benämning och dina anteckningar följer inte med. Frågorna hanteras av Anthropic, så beskriv aldrig en riktig elev så att den går att känna igen.' },
  { q: 'Sparas chatten?', a: 'Nej, inte i DASH. Den försvinner när du stänger eller laddar om sidan. Kopiera det du vill ha kvar.' },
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
