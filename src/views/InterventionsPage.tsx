import { useState } from 'react'
import { ChevronRight, ClipboardCheck, Plus, ShieldCheck } from 'lucide-react'
import { DateBadge, DueBadge, Empty, InterventionBadge, StatusBadge } from '../components/ui'
import { countSessions, nextDate, scopeLabel, sortInterventions, summarizeLevel } from '../domain/interventions'
import { INTERVENTION_LEVELS, type CaseItem, type Intervention, type InterventionLevel, type Student } from '../domain/types'

type Props = {
  interventions: Intervention[]
  students: Student[]
  /** Ärenden i arbetsområdet Stödinsatser. */
  cases: CaseItem[]
  onSelect: (id: string) => void
  onSelectCase: (id: string) => void
  onNew: () => void
}

export function InterventionsPage({ interventions, students, cases, onSelect, onSelectCase, onNew }: Props) {
  const [level, setLevel] = useState<InterventionLevel | null>(null)
  const [showEnded, setShowEnded] = useState(false)
  const inLevel = interventions.filter((i) => !level || i.scope.level === level)
  const endedCount = inLevel.filter((i) => i.status === 'Avslutad').length
  const listed = sortInterventions(inLevel.filter((i) => showEnded || i.status !== 'Avslutad'))

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">SPECIALPEDAGOGISKT ARBETE</div><h1>Stödinsatser</h1><p className="lead">Planera, följ genomförandet och utvärdera effekten.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Ny insats</button>
      </div>
      <div className="level-grid" role="group" aria-label="Filtrera på nivå">
        {INTERVENTION_LEVELS.map((l) => {
          const s = summarizeLevel(l, interventions)
          return (
            <button className="stat-card level-card" key={l} aria-pressed={level === l} onClick={() => setLevel(level === l ? null : l)}>
              <span className="stat-label">{l}</span>
              <span className="stat-value">{s.ongoing}<small> pågår</small></span>
              <span className="stat-sub">{s.planned} planerade{s.toEvaluate > 0 && <b> · {s.toEvaluate} att utvärdera</b>}</span>
            </button>
          )
        })}
      </div>
      {endedCount > 0 && <label className="check-row"><input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} /> Visa avslutade ({endedCount})</label>}
      <div className="panel table-panel">
        {listed.length > 0 && <div className="table-head intervention-cols" aria-hidden="true"><span>INSATS</span><span>GÄLLER</span><span>GENOMFÖRT</span><span>HÄRNÄST</span><span>STATUS</span><span /></div>}
        {listed.map((i) => {
          const count = countSessions(i.sessions)
          const next = nextDate(i)
          return (
            <button className="table-row intervention-cols" key={i.id} onClick={() => onSelect(i.id)}>
              <div className="table-case"><b>{i.title}</b><span>{i.scope.level}<span className="mobile-only"> · {scopeLabel(i.scope, students)}</span></span></div>
              <span className="table-area">{scopeLabel(i.scope, students)}</span>
              <span className="session-count">{count.total ? `${count.done} av ${count.total}` : '–'}</span>
              <span className="next-date">{next ? <DateBadge {...next} /> : <span className="muted">–</span>}</span>
              <InterventionBadge status={i.status} />
              <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
            </button>
          )
        })}
        {!listed.length && <Empty icon={ClipboardCheck} title="Inga insatser här än" text="Planera en insats för en elev, en grupp eller hela skolan." action={{ label: 'Ny insats', onClick: onNew }} />}
      </div>
      {cases.length > 0 && (
        <section className="panel area-cases">
          <div className="section-heading"><div><h2>Ärenden om stödinsatser</h2></div></div>
          {cases.map((c) => (
            <button className="simple-case" key={c.id} onClick={() => onSelectCase(c.id)}>
              <div><b>{c.title}</b><span>{c.id} · {c.grade}</span></div><DueBadge item={c} /><StatusBadge status={c.status} /><ChevronRight size={15} aria-hidden="true" />
            </button>
          ))}
        </section>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Appen fattar inga beslut om stöd. Följ alltid huvudmannens rutiner och gällande styrdokument.</div>
    </div>
  )
}
