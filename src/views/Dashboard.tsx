import { AlarmClock, ArrowRight, Check, CheckCircle2, ChevronRight, ClipboardList, Clock3, FileText, Lightbulb, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { AREAS, INTERVENTION_AREA } from '../areas'
import { DateBadge, Empty, Stat, StatusBadge } from '../components/ui'
import { sortCases } from '../domain/cases'
import { formatLongDate, formatRelative } from '../domain/dates'
import { collectReminders } from '../domain/reminders'
import { STAGES, type ReminderLink, type Workspace } from '../domain/types'

type Props = { workspace: Workspace; onOpen: (link: ReminderLink) => void; onReminderDone: (id: string) => void; onNew: () => void; onNavigate: (s: string) => void }

export function Dashboard({ workspace, onOpen, onReminderDone, onNew, onNavigate }: Props) {
  const { cases, interventions } = workspace
  const now = new Date()
  const active = cases.filter((c) => c.status !== 'Avslutat')
  const recent = sortCases(active, 'updated').slice(0, 5)
  const reminders = collectReminders(workspace, now)
  const overdue = reminders.filter((r) => r.state === 'overdue').length

  return (
    <div className="page">
      <div className="welcome-row">
        <div><div className="eyebrow">{formatLongDate(now).toUpperCase()}</div><h1>God arbetsdag.</h1><p className="lead">En samlad överblick över ditt specialpedagogiska arbete.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>
      </div>
      <div className="stat-grid">
        <Stat icon={ClipboardList} label="Pågående ärenden" value={active.length} sub="Alla aktiva processer" tone="blue" />
        <Stat icon={AlarmClock} label="Försenade uppföljningar" value={overdue} sub="Ärenden, insatser och mål" tone="red" />
        <Stat icon={Clock3} label="Behöver följas upp" value={cases.filter((c) => c.status === 'Behöver följas upp').length} sub="Status satt av dig" tone="amber" />
        <Stat icon={FileText} label="Väntar på underlag" value={cases.filter((c) => c.status === 'Väntar på underlag').length} sub="Inväntar komplettering" tone="violet" />
      </div>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="section-heading"><div><h2>Senast bearbetade</h2><p>Fortsätt där du senast arbetade.</p></div><button className="text-btn" onClick={() => onNavigate('Ärenden')}>Visa alla <ArrowRight size={14} /></button></div>
          <div className="case-list">
            {recent.map((c) => (
              <button className="case-row" key={c.id} onClick={() => onOpen({ kind: 'case', id: c.id })}>
                <div className="case-icon"><ClipboardList size={17} aria-hidden="true" /></div>
                <div className="case-main">
                  <div className="case-title-line"><b>{c.title}</b><span className="case-id">{c.id}</span></div>
                  <div className="case-meta">{c.area} <span>·</span> {c.grade} <span>·</span> {STAGES[c.phase]}</div>
                  <div className="mini-progress" role="progressbar" aria-label="Processteg" aria-valuemin={1} aria-valuemax={STAGES.length} aria-valuenow={c.phase + 1}><span style={{ width: `${((c.phase + 1) / STAGES.length) * 100}%` }} /></div>
                </div>
                <div className="case-side"><StatusBadge status={c.status} /><span className="updated">{formatRelative(c.updatedAt)}</span></div>
                <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
              </button>
            ))}
            {!recent.length && <Empty icon={Sparkles} title="Allt är lugnt just nu" text="Du har inga aktiva ärenden. Skapa ett när nästa signal kommer in." action={{ label: 'Nytt ärende', onClick: onNew }} />}
          </div>
        </section>
        <section className="panel next-panel">
          <div className="section-heading"><div><h2>Kommande uppföljningar</h2><p>Försenade och de närmaste 14 dagarna.</p></div><AlarmClock size={18} className="muted-icon" aria-hidden="true" /></div>
          {reminders.map(({ key, title, context, dueDate, state, link, ownId }) => (
            <div className="reminder-row" key={key}>
              <button className="todo-item" disabled={!link} onClick={() => link && onOpen(link)}>
                <div className={`todo-dot ${state}`} aria-hidden="true" />
                <div><b>{title}</b><p>{context}</p></div>
                <DateBadge date={dueDate} label="Datum" />
              </button>
              {ownId && <button className="icon-btn" onClick={() => onReminderDone(ownId)} aria-label={`Markera ”${title}” som klar`} title="Klar"><Check size={15} /></button>}
            </div>
          ))}
          {!reminders.length && <div className="all-clear"><CheckCircle2 size={16} aria-hidden="true" /> Inga uppföljningar de närmaste två veckorna.</div>}
          <div className="tip-card"><div className="tip-icon"><Lightbulb size={17} aria-hidden="true" /></div><div><b>Påbörja utvärderingen i god tid</b><p>Ärenden, insatser och mål dyker upp här 14 dagar i förväg, så att du hinner samla in underlag.</p></div></div>
        </section>
      </div>
      <section className="area-section">
        <div className="section-heading"><div><h2>Arbetsområden</h2><p>Gå direkt till den del av uppdraget du arbetar med.</p></div></div>
        <div className="area-grid">
          {AREAS.map((a) => {
            const count = active.filter((c) => c.area === a.name).length
            const cases = count === 1 ? '1 aktivt ärende' : `${count} aktiva ärenden`
            const ongoing = interventions.filter((i) => i.status === 'Pågår').length
            return (
              <button className="area-card" key={a.name} onClick={() => onNavigate(a.name)}>
                <div className="area-icon"><a.icon size={18} aria-hidden="true" /></div>
                <div><b>{a.name}</b><p>{a.kind === 'library' ? 'Under uppbyggnad' : a.name === INTERVENTION_AREA ? `${ongoing} pågående ${ongoing === 1 ? 'insats' : 'insatser'}` : cases}</p></div>
                <ArrowRight size={15} className="area-arrow" aria-hidden="true" />
              </button>
            )
          })}
        </div>
      </section>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Prototyp med fiktiva exempeldata. Använd inte riktiga elevuppgifter.</div>
    </div>
  )
}
