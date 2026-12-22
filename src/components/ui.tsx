import type { LucideIcon } from 'lucide-react'
import { AlarmClock, CalendarDays, Search } from 'lucide-react'
import { followUpState } from '../domain/cases'
import { dueState, formatDue } from '../domain/dates'
import type { CaseItem, InterventionStatus, IsoDate, Status } from '../domain/types'

const statusTone: Record<Status, string> = {
  'Pågår': 'blue',
  'Behöver följas upp': 'amber',
  'Väntar på underlag': 'violet',
  'Avslutat': 'green',
}

export function StatusBadge({ status }: { status: Status }) {
  return <span className={`status-badge ${statusTone[status]}`}><i aria-hidden="true" />{status}</span>
}

const interventionTone: Record<InterventionStatus, string> = { Planerad: 'violet', Pågår: 'blue', Avslutad: 'green' }

export function InterventionBadge({ status }: { status: InterventionStatus }) {
  return <span className={`status-badge ${interventionTone[status]}`}><i aria-hidden="true" />{status}</span>
}

export function DueBadge({ item }: { item: CaseItem }) {
  if (followUpState(item) === 'none' || !item.followUpDate) return null
  return <DateBadge date={item.followUpDate} label="Uppföljning" />
}

export function DateBadge({ date, label }: { date: IsoDate; label: string }) {
  const state = dueState(date)
  const Icon = state === 'overdue' ? AlarmClock : CalendarDays
  return (
    <span className={`due-badge ${state}`} title={`${label} ${date}`}>
      <Icon size={12} aria-hidden="true" />{formatDue(date)}
    </span>
  )
}

export function Stat({ icon: Icon, label, value, sub, tone }: { icon: LucideIcon; label: string; value: number; sub: string; tone: string }) {
  return (
    <div className="stat-card">
      <div className={`stat-icon ${tone}`}><Icon size={17} aria-hidden="true" /></div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-sub">{sub}</div>
    </div>
  )
}

/** Tomt läge: säg vad som hänt, vad användaren kan göra, och erbjud nästa steg. */
export function Empty({ title, text, icon: Icon = Search, action }: { title: string; text: string; icon?: LucideIcon; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="empty-state">
      <div className="empty-icon"><Icon size={20} aria-hidden="true" /></div>
      <b>{title}</b>
      <p>{text}</p>
      {action && <button className="btn secondary" onClick={action.onClick}>{action.label}</button>}
    </div>
  )
}

export function PersonalNumberError({ hint = 'Ta bort det innan du sparar.' }: { hint?: string }) {
  return <p className="field-error" role="alert">Det där ser ut som ett personnummer. {hint}</p>
}
