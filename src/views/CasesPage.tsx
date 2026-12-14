import { ChevronRight, Filter, Plus, Search, ShieldCheck, ArrowDownUp } from 'lucide-react'
import { DueBadge, Empty, StatusBadge } from '../components/ui'
import { SORTS, type SortKey } from '../domain/cases'
import { formatRelative } from '../domain/dates'
import { STATUSES, type CaseItem, type Status } from '../domain/types'

type Props = {
  cases: CaseItem[]
  query: string; setQuery: (s: string) => void
  status: Status | 'Alla'; setStatus: (s: Status | 'Alla') => void
  sort: SortKey; setSort: (s: SortKey) => void
  onSelect: (id: string) => void; onNew: () => void
}

export function CasesPage({ cases, query, setQuery, status, setStatus, sort, setSort, onSelect, onNew }: Props) {
  return (
    <div className="page">
      <div className="page-heading">
        <div><div className="eyebrow">ARBETSHANTERING</div><h1>Ärenden</h1><p className="lead">Samla, prioritera och följ varje process från signal till utvärdering.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>
      </div>
      <div className="toolbar">
        <div className="searchbox"><Search size={16} aria-hidden="true" /><input aria-label="Sök ärenden" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Sök på ärende, ID, område eller nästa steg..." /></div>
        <div className="filterbox"><Filter size={15} aria-hidden="true" /><select aria-label="Filtrera på status" value={status} onChange={(e) => setStatus(e.target.value as Status | 'Alla')}><option value="Alla">Alla statusar</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></div>
        <div className="filterbox"><ArrowDownUp size={15} aria-hidden="true" /><select aria-label="Sortera" value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>{Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
      </div>
      <div className="panel table-panel">
        <div className="table-head" aria-hidden="true"><span>ÄRENDE</span><span>OMRÅDE</span><span>STATUS</span><span>UPPFÖLJNING</span><span>PRIORITET</span><span>ÄNDRAD</span><span /></div>
        {cases.map((c) => (
          <button className="table-row" key={c.id} onClick={() => onSelect(c.id)}>
            <div className="table-case"><b>{c.title}</b><span>{c.id} · {c.grade}</span></div>
            <span className="table-area">{c.area}</span>
            <StatusBadge status={c.status} />
            <span className="table-due"><DueBadge item={c} />{!c.followUpDate && <span className="muted">Ej planerad</span>}</span>
            <span className={`priority p-${c.priority === 'Hög' ? 'high' : c.priority === 'Låg' ? 'low' : 'normal'}`}>{c.priority}</span>
            <span className="updated">{formatRelative(c.updatedAt)}</span>
            <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
          </button>
        ))}
        {!cases.length && <Empty title="Inget matchade" text="Prova ett annat sökord eller visa alla statusar." action={{ label: 'Rensa filter', onClick: () => { setQuery(''); setStatus('Alla') } }} />}
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Ärendeöversikten innehåller endast fiktiva exempeluppgifter i denna version.</div>
    </div>
  )
}
