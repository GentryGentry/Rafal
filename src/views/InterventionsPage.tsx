import { useState } from 'react'
import { ChevronRight, ClipboardCheck, Plus, ShieldCheck } from 'lucide-react'
import { DateBadge, Empty, InterventionBadge } from '../components/ui'
import { nextDate, scopeLabel, sortInterventions } from '../domain/interventions'
import { INTERVENTION_LEVELS, type Intervention, type InterventionLevel, type Student } from '../domain/types'

type Props = { interventions: Intervention[]; students: Student[]; onSelect: (id: string) => void; onNew: () => void }

export function InterventionsPage({ interventions, students, onSelect, onNew }: Props) {
  const [level, setLevel] = useState<InterventionLevel | null>(null)
  const [showEnded, setShowEnded] = useState(false)
  const endedCount = interventions.filter((i) => i.status === 'Avslutad').length
  // Siffran på varje filter är antalet rader man får se, varken fler eller färre.
  const visible = interventions.filter((i) => showEnded || i.status !== 'Avslutad')
  const inLevel = (l: InterventionLevel | null) => visible.filter((i) => !l || i.scope.level === l)
  const listed = sortInterventions(inLevel(level))

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Stödinsatser</h1><p className="lead">Vilka insatser som pågår, för vem, och när de ska utvärderas.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Ny insats</button>
      </div>
      <div className="toolbar">
        <div className="segments" role="group" aria-label="Visa insatser för">
          {[null, ...INTERVENTION_LEVELS].map((l) => <button key={l ?? 'Alla'} aria-pressed={level === l} onClick={() => setLevel(l)}>{l ?? 'Alla'} <span>{inLevel(l).length}</span></button>)}
        </div>
        {endedCount > 0 && <label className="check-row"><input type="checkbox" checked={showEnded} onChange={(e) => setShowEnded(e.target.checked)} /> Visa avslutade ({endedCount})</label>}
      </div>
      <div className="panel table-panel">
        {listed.length > 0 && <div className="table-head intervention-cols" aria-hidden="true"><span>Insats</span><span>Gäller</span><span>Härnäst</span><span>Status</span><span /></div>}
        {listed.map((i) => {
          const next = nextDate(i)
          return (
            <button className="table-row intervention-cols" key={i.id} onClick={() => onSelect(i.id)}>
              <div className="table-case"><b>{i.title}</b><span>{i.scope.level}<span className="mobile-only"> · {scopeLabel(i.scope, students)}</span></span></div>
              <span className="table-area">{scopeLabel(i.scope, students)}</span>
              <span className="next-date">{next ? <DateBadge {...next} /> : <span className="muted">{i.status === 'Avslutad' ? '–' : 'Inget datum'}</span>}</span>
              <InterventionBadge status={i.status} />
              <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
            </button>
          )
        })}
        {!listed.length && <Empty icon={ClipboardCheck} title="Inga insatser här än" text="Lägg till en insats med ett datum för utvärdering, så påminner översikten dig." action={{ label: 'Ny insats', onClick: onNew }} />}
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Syfte, mål och utvärdering dokumenteras i Prorenata.</div>
    </div>
  )
}
