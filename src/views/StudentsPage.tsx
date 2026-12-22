import { useState } from 'react'
import { ChevronRight, Plus, ShieldCheck, Users } from 'lucide-react'
import { Empty } from '../components/ui'
import { formatRelative } from '../domain/dates'
import { summarizeStudent } from '../domain/students'
import type { Goal, Measurement, Student } from '../domain/types'

type Props = { students: Student[]; goals: Goal[]; measurements: Measurement[]; onSelect: (id: string) => void; onNew: () => void }

export function StudentsPage({ students, goals, measurements, onSelect, onNew }: Props) {
  const [showArchived, setShowArchived] = useState(false)
  const archivedCount = students.filter((s) => s.archived).length
  const listed = students
    .filter((s) => showArchived || !s.archived)
    .sort((a, b) => a.alias.localeCompare(b.alias, 'sv', { numeric: true }))

  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">KUNSKAPSUTVECKLING</div><h1>Elever</h1><p className="lead">Nuläge, mål och utveckling över tid.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Lägg till elev</button>
      </div>
      {archivedCount > 0 && (
        <label className="check-row"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Visa arkiverade ({archivedCount})</label>
      )}
      <div className="panel table-panel">
        {listed.length > 0 && <div className="table-head student-cols" aria-hidden="true"><span>ELEV</span><span>UTVECKLINGSOMRÅDEN</span><span>AKTIVA MÅL</span><span>SENAST MÄTT</span><span /></div>}
        {listed.map((s) => {
          const { activeGoals, lastMeasured } = summarizeStudent(s.id, goals, measurements)
          return (
            <button className="table-row student-cols" key={s.id} onClick={() => onSelect(s.id)}>
              <div className="table-case"><b>{s.alias}</b><span>{s.grade}{s.archived && ' · Arkiverad'}</span></div>
              <span className="table-area">{s.developmentAreas.join(', ') || 'Ej angivet'}</span>
              <span className="student-num">{activeGoals}<span className="mobile-only"> {activeGoals === 1 ? 'aktivt' : 'aktiva'} mål</span></span>
              <span className="updated">{lastMeasured ? formatRelative(lastMeasured) : 'Aldrig'}</span>
              <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
            </button>
          )
        })}
        {!listed.length && <Empty icon={Users} title="Inga elever här än" text="Lägg till en elev för att sätta mål och följa utvecklingen." action={{ label: 'Lägg till elev', onClick: onNew }} />}
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Använd bara påhittade eller helt avidentifierade elever i den här versionen.</div>
    </div>
  )
}
