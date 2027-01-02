import { useState } from 'react'
import { ChevronRight, Plus, ShieldCheck, Users } from 'lucide-react'
import { DateBadge, Empty } from '../components/ui'
import type { StudentOverview } from '../domain/overview'

type Props = { students: StudentOverview[]; onSelect: (id: string) => void; onNew: () => void }

export function StudentsPage({ students, onSelect, onNew }: Props) {
  const [showArchived, setShowArchived] = useState(false)
  const archivedCount = students.filter((s) => s.student.archived).length
  const listed = students.filter((s) => showArchived || !s.student.archived)

  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Elever</h1><p className="lead">Den som har närmast datum står först.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Lägg till elev</button>
      </div>
      {archivedCount > 0 && (
        <label className="check-row"><input type="checkbox" checked={showArchived} onChange={(e) => setShowArchived(e.target.checked)} /> Visa arkiverade ({archivedCount})</label>
      )}
      <div className="panel table-panel">
        {listed.length > 0 && <div className="table-head student-cols" aria-hidden="true"><span>Elev</span><span>Härnäst</span><span>Datum</span><span>Ärenden</span><span>Insatser</span><span /></div>}
        {listed.map(({ student: s, next, openCases, interventions }) => (
          <button className="table-row student-cols" key={s.id} onClick={() => onSelect(s.id)}>
            <div className="table-case"><b>{s.alias}</b><span>{s.grade}{s.archived && ' · Arkiverad'}<span className="mobile-only">{next && ` · ${next.title}`}</span></span></div>
            <span className="table-area">{next?.title ?? '–'}</span>
            <span className="next-date">{next ? <DateBadge date={next.dueDate} label="Datum" /> : <span className="muted">Inget datum</span>}</span>
            <span className="student-num">{openCases}</span>
            <span className="student-num">{interventions}</span>
            <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
          </button>
        ))}
        {!listed.length && <Empty icon={Users} title="Inga elever här än" text="Lägg till en elev, så samlas elevens ärenden, insatser och datum på ett ställe." action={{ label: 'Lägg till elev', onClick: onNew }} />}
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Använd bara påhittade eller helt avidentifierade elever i den här versionen.</div>
    </div>
  )
}
