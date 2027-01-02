import { ChevronRight, Filter, Plus, Search, ShieldCheck, ArrowDownUp } from 'lucide-react'
import { DueBadge, Empty, StatusBadge } from '../components/ui'
import { SORTS, type SortKey, type StatusFilter } from '../domain/cases'
import { formatRelative } from '../domain/dates'
import { CHOOSABLE_STATUSES, type CaseItem, type Student } from '../domain/types'

type Props = {
  cases: CaseItem[]
  students: Student[]
  query: string; setQuery: (s: string) => void
  status: StatusFilter; setStatus: (s: StatusFilter) => void
  sort: SortKey; setSort: (s: SortKey) => void
  onSelect: (id: string) => void; onNew: () => void
}

export function CasesPage({ cases, students, query, setQuery, status, setStatus, sort, setSort, onSelect, onNew }: Props) {
  const alias = (c: CaseItem) => students.find((s) => s.id === c.studentId)?.alias
  return (
    <div className="page">
      <div className="page-heading">
        <div><h1>Ärenden</h1><p className="lead">Alla ärenden, med närmaste datum först.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>
      </div>
      <div className="toolbar">
        <div className="searchbox"><Search size={16} aria-hidden="true" /><input aria-label="Sök ärenden" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök på elev, ärende eller nästa steg" /></div>
        <div className="filterbox"><Filter size={15} aria-hidden="true" /><select aria-label="Filtrera på status" value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)}><option value="Öppna">Alla öppna</option>{CHOOSABLE_STATUSES.map((s) => <option key={s}>{s}</option>)}<option value="Alla">Öppna och avslutade</option></select></div>
        <div className="filterbox"><ArrowDownUp size={15} aria-hidden="true" /><select aria-label="Sortera" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <div className="panel table-panel">
        <div className="table-head" aria-hidden="true"><span>Ärende</span><span>Elev</span><span>Status</span><span>Datum</span><span>Prioritet</span><span>Ändrad</span><span /></div>
        {cases.map((c) => (
          <button className="table-row" key={c.id} onClick={() => onSelect(c.id)}>
            <div className="table-case"><b>{c.title}</b><span>{c.id} · {c.grade}<span className="mobile-only">{alias(c) && ` · ${alias(c)}`}</span></span></div>
            <span className="table-area">{alias(c) ?? '–'}</span>
            <StatusBadge status={c.status} />
            <span className="table-due"><DueBadge item={c} />{!c.followUpDate && <span className="muted">Inget datum</span>}</span>
            <span className={`priority p-${c.priority === 'Hög' ? 'high' : c.priority === 'Låg' ? 'low' : 'normal'}`}>{c.priority}</span>
            <span className="updated">{formatRelative(c.updatedAt)}</span>
            <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
          </button>
        ))}
        {!cases.length && <Empty title="Inget matchade" text="Prova ett annat sökord eller visa även avslutade." action={{ label: 'Rensa filter', onClick: () => { setQuery(''); setStatus('Öppna') } }} />}
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Ärendeöversikten innehåller endast fiktiva exempeluppgifter i denna version.</div>
    </div>
  )
}
