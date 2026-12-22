import { ChevronRight, Plus } from 'lucide-react'
import { nextDate, scopeLabel, sortInterventions } from '../domain/interventions'
import type { Intervention, Student } from '../domain/types'
import { DateBadge, InterventionBadge } from './ui'

/** Kort lista över insatser, för elevprofilen och ärendet. */
export function InterventionPanel({ interventions, students, emptyText, onSelect, onNew }: { interventions: Intervention[]; students: Student[]; emptyText: string; onSelect: (id: string) => void; onNew: () => void }) {
  return (
    <section className="panel">
      <div className="section-heading"><div><h2>Stödinsatser</h2></div><button className="text-btn" onClick={onNew}><Plus size={14} /> Ny insats</button></div>
      {sortInterventions(interventions).map((i) => {
        const next = nextDate(i)
        return (
          <button className="simple-case" key={i.id} onClick={() => onSelect(i.id)}>
            <div><b>{i.title}</b><span>{i.scope.level} · {scopeLabel(i.scope, students)}</span></div>
            {next && <DateBadge {...next} />}<InterventionBadge status={i.status} /><ChevronRight size={15} aria-hidden="true" />
          </button>
        )
      })}
      {!interventions.length && <p className="muted">{emptyText}</p>}
    </section>
  )
}
