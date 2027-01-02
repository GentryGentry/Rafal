import { useState } from 'react'
import { ArrowRight, CheckCircle2, ChevronRight, ClipboardList, Plus, ShieldCheck, Users } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { DatedRow, type RowAction } from '../components/DatedRow'
import { DateBadge, Empty } from '../components/ui'
import type { StatusFilter } from '../domain/cases'
import { formatLongDate } from '../domain/dates'
import { collectStudents, collectTodo, collectUndated, groupAgenda, type Agenda, type StudentOverview, type Undated } from '../domain/overview'
import type { DatedItem } from '../domain/reminders'
import type { ReminderLink, Workspace } from '../domain/types'

/** Det närmaste visas alltid i sin helhet. Det som ligger längre fram fälls ut, så att listan går att överblicka. */
const MAX_LATER = 5

type Props = {
  workspace: Workspace
  onOpen: (link: ReminderLink) => void
  onOpenItem: (item: DatedItem) => void
  onToggleReminder: (id: string) => void
  onNewReminder: () => void
  onNew: () => void
  onNewStudent: () => void
  onNavigate: (s: string) => void
  onShowCases: (status: StatusFilter) => void
  onPlan: (link: ReminderLink) => void
  actionFor: (item: DatedItem) => RowAction | undefined
}

export function Dashboard(props: Props) {
  const { workspace, onOpen, onNewReminder, onNew, onNavigate, onShowCases, onPlan } = props
  const now = new Date()
  const active = workspace.cases.filter((c) => c.status !== 'Avslutat')
  const waiting = active.filter((c) => c.status === 'Väntar på underlag').length
  const agenda = groupAgenda(collectTodo(workspace, now), now)
  const undated = collectUndated(workspace)
  const students = collectStudents(workspace, now).filter((s) => !s.student.archived)
  const isNew = !workspace.cases.length && !workspace.students.length && !workspace.interventions.length && !workspace.reminders.length

  return (
    <div className="page">
      <div className="welcome-row">
        <div>
          <div className="eyebrow">{formatLongDate(now)}</div>
          <h1>{isNew ? 'Välkommen till DASH' : headline(agenda)}</h1>
          <p className="lead summary-links">
            {isNew ? 'Börja med något av stegen nedan.' : <>
              <button onClick={() => onShowCases('Öppna')}>{active.length} {active.length === 1 ? 'pågående ärende' : 'pågående ärenden'}</button>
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
            <AgendaPanel agenda={agenda} {...props} />
            {undated.length > 0 && <UndatedPanel items={undated} onOpen={onOpen} onPlan={onPlan} />}
          </div>
          <div className="overview-side">
            <StudentPanel students={students} onOpen={onOpen} onNavigate={onNavigate} onNewStudent={props.onNewStudent} />
          </div>
        </div>
      )}
      <div className="footnote"><ShieldCheck size={14} aria-hidden="true" /> Prototyp. Använd inte riktiga elevuppgifter.</div>
    </div>
  )
}

/** Dagens läge i en mening. Siffrorna är antalet rader i listan under. */
function headline({ overdue, today, week }: Agenda): string {
  const parts = [
    overdue.length && `${overdue.length} ${overdue.length === 1 ? 'försenad' : 'försenade'}`,
    today.length && `${today.length} idag`,
    week.length && `${week.length} den närmaste veckan`,
  ].filter(Boolean)
  return parts.length ? parts.join(', ') : 'Inget brådskar just nu'
}

function AgendaPanel({ agenda, onOpenItem, onToggleReminder, actionFor }: Props & { agenda: Agenda }) {
  const [expanded, setExpanded] = useState(false)
  const hidden = agenda.later.length - MAX_LATER
  const groups = [['overdue', 'Försenat'], ['today', 'Idag'], ['week', 'Närmaste sju dagarna'], ['later', 'Längre fram']] as const
  const isEmpty = groups.every(([group]) => !agenda[group].length)

  return (
    <section className="panel agenda">
      <div className="section-heading"><div><h2>Att göra, i datumordning</h2></div></div>
      {groups.map(([group, label]) => agenda[group].length > 0 && (
        <div className="agenda-group" key={group}>
          <h3>{label} <span>{agenda[group].length}</span></h3>
          {(group === 'later' && !expanded ? agenda.later.slice(0, MAX_LATER) : agenda[group]).map((item) => <DatedRow key={item.key} item={item} onOpen={onOpenItem} onToggle={onToggleReminder} action={actionFor(item)} />)}
        </div>
      ))}
      {hidden > 0 && <button className="text-btn agenda-more" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>{expanded ? 'Visa färre' : `Visa ${hidden} till`}</button>}
      {isEmpty && <div className="all-clear"><CheckCircle2 size={16} aria-hidden="true" /> Inget har ett datum.</div>}
    </section>
  )
}

function UndatedPanel({ items, onOpen, onPlan }: { items: Undated[]; onOpen: (link: ReminderLink) => void; onPlan: (link: ReminderLink) => void }) {
  return (
    <section className="panel">
      <div className="section-heading"><div><h2>Saknar datum</h2><p>Syns inte i listan ovanför förrän du sätter ett datum.</p></div></div>
      {items.map((i) => (
        <div className="reminder-row" key={`${i.link.kind}:${i.link.id}`}>
          <button className="todo-item" onClick={() => onOpen(i.link)}><div className="risk-text"><b>{i.title}</b><p>{i.context}</p></div></button>
          <button className="btn secondary row-action" aria-label={`Sätt datum: ${i.title}`} onClick={() => onPlan(i.link)}>Sätt datum</button>
        </div>
      ))}
    </section>
  )
}

function StudentPanel({ students, onOpen, onNavigate, onNewStudent }: { students: StudentOverview[]; onOpen: (link: ReminderLink) => void; onNavigate: (s: string) => void; onNewStudent: () => void }) {
  return (
    <section className="panel">
      <div className="section-heading"><div><h2>Alla elever <span className="count">{students.length}</span></h2></div><button className="text-btn" onClick={() => onNavigate('Elever')}>Visa som lista <ArrowRight size={14} /></button></div>
      {students.map(({ student: s, next, openCases, interventions }) => (
        <button className="simple-case student-line" key={s.id} onClick={() => onOpen({ kind: 'student', id: s.id })}>
          <div>
            <b>{s.alias}</b>
            <span>{[s.grade, openCases > 0 && `${openCases} ${openCases === 1 ? 'ärende' : 'ärenden'}`, interventions > 0 && `${interventions} ${interventions === 1 ? 'insats' : 'insatser'}`].filter(Boolean).join(' · ')}</span>
          </div>
          {next ? <DateBadge date={next.dueDate} label={next.title} /> : <span className="muted">{openCases + interventions > 0 ? 'Inget datum' : 'Inget pågår'}</span>}
        </button>
      ))}
      {!students.length && <Empty icon={Users} title="Inga elever än" text="Lägg till eleverna du arbetar med, så ser du dem här." action={{ label: 'Lägg till elev', onClick: onNewStudent }} />}
    </section>
  )
}

function FirstSteps({ onNewStudent, onNew, onNewReminder }: Props) {
  const steps: { icon: LucideIcon; title: string; text: string; onClick: () => void }[] = [
    { icon: Users, title: 'Lägg till en elev', text: 'Använd en benämning som ”Elev A”, aldrig ett namn.', onClick: onNewStudent },
    { icon: ClipboardList, title: 'Skapa ett ärende', text: 'Ge det ett datum, så hamnar det på rätt plats i listan här.', onClick: onNew },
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
