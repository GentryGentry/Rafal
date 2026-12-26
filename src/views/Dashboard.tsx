import { useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronRight, ClipboardList, Plus, ShieldCheck, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DatedRow } from '../components/DatedRow'
import { StatusBadge } from '../components/ui'
import { sortCases } from '../domain/cases'
import { formatLongDate, formatRelative } from '../domain/dates'
import { collectAtRisk, collectGoalChecks, groupAgenda, type AtRisk, type GoalCheck } from '../domain/overview'
import { collectReminders, type DatedItem } from '../domain/reminders'
import { formatNumber } from '../domain/students'
import type { ReminderLink, Status, Workspace } from '../domain/types'

/** Fler rader än så läser man inte, man blir bara stressad av dem. */
const MAX_AGENDA = 8
const MAX_RISK = 5
const MAX_GOALS = 4

type Props = {
  workspace: Workspace
  onOpen: (link: ReminderLink) => void
  onOpenItem: (item: DatedItem) => void
  onToggleReminder: (id: string) => void
  onNewReminder: () => void
  onNew: () => void
  onNewStudent: () => void
  onNavigate: (s: string) => void
  onShowCases: (status: Status | 'Alla') => void
  onFollowUp: (caseId: string) => void
  onEvaluate: (interventionId: string) => void
  onStart: (interventionId: string) => void
}

export function Dashboard(props: Props) {
  const { workspace, onOpen, onNewReminder, onNew, onNavigate, onShowCases, onFollowUp } = props
  const now = new Date()
  const active = workspace.cases.filter((c) => c.status !== 'Avslutat')
  const waiting = active.filter((c) => c.status === 'Väntar på underlag').length
  const recent = sortCases(active, 'updated').slice(0, 3)
  const agenda = collectReminders(workspace, now)
  const { overdue, week } = groupAgenda(agenda, now)
  const risks = collectAtRisk(workspace, now)
  const goals = collectGoalChecks(workspace, now)
  const isNew = !workspace.cases.length && !workspace.students.length && !workspace.interventions.length && !workspace.reminders.length

  return (
    <div className="page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">{formatLongDate(now)}</div>
          <h1>{isNew ? 'Välkommen till DASH' : headline(overdue.length, week.length)}</h1>
          <p className="lead summary-links">
            {isNew ? 'Börja med något av stegen nedan.' : <>
              <button onClick={() => onShowCases('Alla')}>{active.length} {active.length === 1 ? 'pågående ärende' : 'pågående ärenden'}</button>
              {waiting > 0 && <button onClick={() => onShowCases('Väntar på underlag')}>{waiting} väntar på underlag</button>}
            </>}
          </p>
        </div>
        <div className="heading-actions">
          <button className="btn secondary" onClick={onNewReminder}><Plus size={16} /> Påminnelse</button>
          <button className="btn primary" onClick={onNew}><Plus size={16} /> Nytt ärende</button>
        </div>
      </div>

      {isNew ? <FirstSteps {...props} /> : (
        <div className="overview-grid">
          <div className="overview-main">
            <AgendaPanel items={agenda} now={now} {...props} />
            {risks.length > 0 && <RiskPanel risks={risks} onOpen={onOpen} onFollowUp={onFollowUp} />}
          </div>
          <div className="overview-side">
            {goals.length > 0 && <GoalPanel goals={goals} onOpen={onOpen} onNavigate={onNavigate} />}
            {recent.length > 0 && (
              <section className="panel">
                <div className="section-heading"><div><h2>Fortsätt där du var</h2></div><button className="text-btn" onClick={() => onShowCases('Alla')}>Alla ärenden <ArrowRight size={14} /></button></div>
                {recent.map((c) => (
                  <button className="simple-case recent-case" key={c.id} onClick={() => onOpen({ kind: 'case', id: c.id })}>
                    <div><b>{c.title}</b><span>{c.id} · {c.grade} · {formatRelative(c.updatedAt)}</span></div>
                    <StatusBadge status={c.status} />
                  </button>
                ))}
              </section>
            )}
          </div>
        </div>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Prototyp med fiktiva exempeldata. Använd inte riktiga elevuppgifter.</div>
    </div>
  )
}

/** Dagens läge i en mening. Räknar allt med datum, så att siffran stämmer med listan under. */
function headline(overdue: number, week: number): string {
  if (overdue && week) return `${overdue} ${overdue === 1 ? 'försenad' : 'försenade'}, ${week} den närmaste veckan`
  if (overdue) return `${overdue} ${overdue === 1 ? 'försenad uppföljning' : 'försenade uppföljningar'}`
  if (week) return `${week} att göra den närmaste veckan`
  return 'Inget brådskar just nu'
}

function AgendaPanel({ items, now, onOpenItem, onToggleReminder, onFollowUp, onEvaluate, onStart }: Props & { items: DatedItem[]; now: Date }) {
  const [expanded, setExpanded] = useState(false)
  const shown = groupAgenda(expanded ? items : items.slice(0, MAX_AGENDA), now)
  const total = groupAgenda(items, now)
  const hidden = items.length - MAX_AGENDA

  function actionFor({ link, ownId, action }: DatedItem) {
    if (ownId) return { label: 'Klar', onClick: () => onToggleReminder(ownId) }
    if (!link) return undefined
    switch (action) {
      case 'followUp': return { label: 'Följ upp', onClick: () => onFollowUp(link.id) }
      case 'evaluate': return { label: 'Utvärdera', onClick: () => onEvaluate(link.id) }
      case 'start': return { label: 'Starta', onClick: () => onStart(link.id) }
      case null: return undefined
    }
  }

  return (
    <section className="panel agenda">
      <div className="section-heading"><div><h2>Att göra nu</h2></div></div>
      {([['overdue', 'Försenat'], ['week', 'Närmaste sju dagarna'], ['later', 'Om 8–14 dagar']] as const).map(([group, label]) => shown[group].length > 0 && (
        <div className="agenda-group" key={group}>
          <h3>{label} <span>{total[group].length}</span></h3>
          {shown[group].map((item) => <DatedRow key={item.key} item={item} onOpen={onOpenItem} onToggle={onToggleReminder} action={actionFor(item)} />)}
        </div>
      ))}
      {hidden > 0 && <button className="text-btn agenda-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Visa färre' : `Visa ${hidden} till`}</button>}
      {!items.length && <div className="all-clear"><CheckCircle2 size={16} aria-hidden="true" /> Inget är försenat, och inget har datum de närmaste två veckorna.</div>}
    </section>
  )
}

function RiskPanel({ risks, onOpen, onFollowUp }: { risks: AtRisk[]; onOpen: (link: ReminderLink) => void; onFollowUp: (id: string) => void }) {
  const [expanded, setExpanded] = useState(false)
  const hidden = risks.length - MAX_RISK
  return (
    <section className="panel">
      <div className="section-heading"><div><h2>Riskerar att glömmas</h2><p>Pågår, men inget datum påminner dig eller så har det legat orört i en månad.</p></div></div>
      {(expanded ? risks : risks.slice(0, MAX_RISK)).map((r) => (
        <div className="reminder-row" key={`${r.link.kind}:${r.link.id}`}>
          <button className="todo-item" onClick={() => onOpen(r.link)}><div className="risk-text"><b>{r.title}</b><p>{r.context} · {r.reason}</p></div></button>
          {r.link.kind === 'case' && <button className="btn secondary row-action" aria-label={`Planera uppföljning: ${r.title}`} onClick={() => onFollowUp(r.link.id)}>Planera</button>}
        </div>
      ))}
      {hidden > 0 && <button className="text-btn agenda-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Visa färre' : `Visa ${hidden} till`}</button>}
    </section>
  )
}

function GoalPanel({ goals, onOpen, onNavigate }: { goals: GoalCheck[]; onOpen: (link: ReminderLink) => void; onNavigate: (s: string) => void }) {
  return (
    <section className="panel">
      <div className="section-heading"><div><h2>Elevernas mål</h2><p>Längst sedan mätning först.</p></div><button className="text-btn" onClick={() => onNavigate('Elever')}>Alla elever <ArrowRight size={14} /></button></div>
      {goals.slice(0, MAX_GOALS).map(({ goal, student, latest, lastMeasured, stale }) => (
        <button className="simple-case goal-check" key={goal.id} onClick={() => onOpen({ kind: 'student', id: student.id })}>
          <div>
            <b>{goal.description}</b>
            <span>{student.alias}{goal.metric && ` · ${latest === null ? `start ${formatNumber(goal.metric.baseline)}` : `nu ${formatNumber(latest)}`}, mål ${formatNumber(goal.metric.target)} ${goal.metric.unit}`}</span>
            <span className={stale ? 'stale' : undefined}>{lastMeasured ? `Senast mätt: ${formatRelative(lastMeasured).toLowerCase()}` : 'Inte mätt än'}{stale && ' · dags att mäta'}</span>
          </div>
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      ))}
    </section>
  )
}

function FirstSteps({ onNewStudent, onNew, onNewReminder }: Props) {
  const steps: { icon: LucideIcon; title: string; text: string; onClick: () => void }[] = [
    { icon: Users, title: 'Lägg till en elev', text: 'Använd en benämning som ”Elev A”, aldrig ett namn. Sedan kan du sätta mål och mäta.', onClick: onNewStudent },
    { icon: ClipboardList, title: 'Skapa ett ärende', text: 'Ge det ett datum för uppföljning, så dyker det upp här i tid.', onClick: onNew },
    { icon: CheckCircle2, title: 'Skriv en påminnelse', text: 'För sådant som inte hör till något ärende.', onClick: onNewReminder },
  ]
  return (
    <section className="panel first-steps">
      {steps.map(({ icon: Icon, title, text, onClick }) => (
        <button className="simple-case" key={title} onClick={onClick}><Icon size={18} aria-hidden="true" /><div><b>{title}</b><span>{text}</span></div><ChevronRight size={15} aria-hidden="true" /></button>
      ))}
    </section>
  )
}
