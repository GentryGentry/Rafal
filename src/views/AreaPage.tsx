import { ChevronRight, ClipboardCheck, Construction, FileText, FolderOpen, Lightbulb, MessageCircle, Plus, ShieldCheck, Target } from 'lucide-react'
import { AREAS } from '../areas'
import { DueBadge, Empty, StatusBadge } from '../components/ui'
import type { CaseItem } from '../domain/types'

export function AreaPage({ name, cases, onSelect, onNew }: { name: string; cases: CaseItem[]; onSelect: (id: string) => void; onNew: () => void }) {
  const area = AREAS.find((a) => a.name === name)
  const Icon = area?.icon ?? FileText
  const isLibrary = area?.kind === 'library'
  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">SPECIALPEDAGOGISKT ARBETE</div><div className="area-title"><div className="large-area-icon"><Icon size={22} aria-hidden="true" /></div><div><h1>{name}</h1><p className="lead">{area?.desc ?? 'Arbetsyta och stödmaterial'}</p></div></div></div>
        {!isLibrary && <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>}
      </div>
      {isLibrary ? (
        <section className="panel coming-soon">
          <Construction size={22} aria-hidden="true" />
          <h2>{name} är inte byggd ännu</h2>
          <p>Den här modulen finns i planen men har inget innehåll i prototypen. Tidigare visades alla ärenden här, vilket var missvisande.</p>
        </section>
      ) : (
        <div className="area-content-grid">
          <section className="panel">
            <div className="section-heading"><div><h2>Aktuella ärenden</h2><p>Ärenden kopplade till arbetsområdet.</p></div></div>
            {cases.length ? cases.map((c) => (
              <button className="simple-case" key={c.id} onClick={() => onSelect(c.id)}>
                <div><b>{c.title}</b><span>{c.id} · {c.grade}</span></div><DueBadge item={c} /><StatusBadge status={c.status} /><ChevronRight size={15} aria-hidden="true" />
              </button>
            )) : <Empty icon={FolderOpen} title="Inga ärenden här än" text="När du skapar ett ärende i det här området hamnar det här." action={{ label: 'Nytt ärende', onClick: onNew }} />}
          </section>
          <section className="panel resources-panel">
            <div className="section-heading"><div><h2>Arbetsstöd</h2><p>Struktur för nästa steg.</p></div><Lightbulb size={17} className="muted-icon" aria-hidden="true" /></div>
            <div className="resource-item"><div className="resource-icon"><ClipboardCheck size={17} aria-hidden="true" /></div><div><b>Förberedelse</b><p>Formulera syfte, frågeställning och vilket underlag som behövs.</p></div></div>
            <div className="resource-item"><div className="resource-icon"><MessageCircle size={17} aria-hidden="true" /></div><div><b>Reflektion</b><p>Skilj mellan observation, tolkning och hypotes.</p></div></div>
            <div className="resource-item"><div className="resource-icon"><Target size={17} aria-hidden="true" /></div><div><b>Uppföljning</b><p>Bestäm vad som ska följas upp, när och av vem.</p></div></div>
          </section>
        </div>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Arbetsstödet är generellt. Följ alltid huvudmannens rutiner och gällande styrdokument.</div>
    </div>
  )
}
