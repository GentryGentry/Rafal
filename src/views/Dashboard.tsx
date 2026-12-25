import { ArrowRight, CheckCircle2, ChevronRight, Plus, ShieldCheck, Sparkles } from 'lucide-react'
import { CASE_AREAS, INTERVENTION_AREA } from '../areas'
import { DatedRow } from '../components/DatedRow'
import { Empty, StageMeter, Stat, StatusBadge } from '../components/ui'
import { sortCases } from '../domain/cases'
import { formatLongDate, formatRelative } from '../domain/dates'
import { collectReminders, type DatedItem } from '../domain/reminders'
import type { ReminderLink, Workspace } from '../domain/types'

type Props = {
  workspace: Workspace
  onOpen: (link: ReminderLink) => void
  onOpenItem: (item: DatedItem) => void
  onToggleReminder: (id: string) => void
  onNewReminder: () => void
  onNew: () => void
  onNavigate: (s: string) => void
}

export function Dashboard({ workspace, onOpen, onOpenItem, onToggleReminder, onNewReminder, onNew, onNavigate }: Props) {
  const { cases, interventions } = workspace
  const now = new Date()
  const active = cases.filter((c) => c.status !== 'Avslutat')
  const recent = sortCases(active, 'updated').slice(0, 5)
  const reminders = collectReminders(workspace, now)
  const overdue = reminders.filter((r) => r.state === 'overdue').length

  return (
    <div className="page">
      <div className="welcome-row">
        <div><div className="eyebrow">{formatLongDate(now)}</div><h1>God arbetsdag.</h1><p className="lead">En samlad överblick över ditt specialpedagogiska arbete.</p></div>
        <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>
      </div>
      <section className="panel stat-strip" aria-label="Nyckeltal">
        <Stat label="Pågående ärenden" value={active.length} sub="Alla aktiva processer" />
        <Stat label="Försenade uppföljningar" value={overdue} sub="Ärenden, insatser och mål" alert={overdue > 0} />
        <Stat label="Behöver följas upp" value={cases.filter((c) => c.status === 'Behöver följas upp').length} sub="Status satt av dig" />
        <Stat label="Väntar på underlag" value={cases.filter((c) => c.status === 'Väntar på underlag').length} sub="Inväntar komplettering" />
      </section>
      <div className="dashboard-grid">
        <section className="panel recent-panel">
          <div className="section-heading"><div><h2>Senast bearbetade</h2><p>Fortsätt där du senast arbetade.</p></div><button className="text-btn" onClick={() => onNavigate('Ärenden')}>Visa alla <ArrowRight size={14} /></button></div>
          <div className="case-list">
            {recent.map((c) => (
              <button className="case-row" key={c.id} onClick={() => onOpen({ kind: 'case', id: c.id })}>
                <div className="case-main">
                  <b>{c.title}</b>
                  <div className="case-meta">{c.id} <span>·</span> {c.area} <span>·</span> {c.grade}</div>
                </div>
                <StageMeter phase={c.phase} />
                <div className="case-side"><StatusBadge status={c.status} /><span className="updated">{formatRelative(c.updatedAt)}</span></div>
                <ChevronRight size={16} className="row-chevron" aria-hidden="true" />
              </button>
            ))}
            {!recent.length && <Empty icon={Sparkles} title="Allt är lugnt just nu" text="Du har inga aktiva ärenden. Skapa ett när nästa signal kommer in." action={{ label: 'Nytt ärende', onClick: onNew }} />}
          </div>
        </section>
        <section className="panel next-panel">
          <div className="section-heading"><div><h2>Kommande uppföljningar</h2><p>Försenade och de närmaste 14 dagarna.</p></div><button className="text-btn" onClick={onNewReminder}><Plus size={14} /> Påminnelse</button></div>
          {reminders.map((item) => <DatedRow key={item.key} item={item} onOpen={onOpenItem} onToggle={onToggleReminder} />)}
          {!reminders.length && <div className="all-clear"><CheckCircle2 size={16} aria-hidden="true" /> Inga uppföljningar de närmaste två veckorna.</div>}
        </section>
        <section className="area-section">
          <div className="section-heading"><div><h2>Arbetsområden</h2><p>Gå direkt till den del av uppdraget du arbetar med.</p></div></div>
          <div className="panel area-grid">
            {CASE_AREAS.map((a) => {
              const count = active.filter((c) => c.area === a.name).length
              const ongoing = interventions.filter((i) => i.status === 'Pågår').length
              return (
                <button className="area-card" key={a.name} onClick={() => onNavigate(a.name)}>
                  <a.icon size={17} aria-hidden="true" />
                  <b>{a.name}</b>
                  <span>{a.name === INTERVENTION_AREA ? `${ongoing} pågående ${ongoing === 1 ? 'insats' : 'insatser'}` : count === 1 ? '1 aktivt ärende' : `${count} aktiva ärenden`}</span>
                </button>
              )
            })}
          </div>
        </section>
      </div>
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Prototyp med fiktiva exempeldata. Använd inte riktiga elevuppgifter.</div>
    </div>
  )
}
