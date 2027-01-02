import { Check, RotateCcw } from 'lucide-react'
import type { DatedItem } from '../domain/reminders'
import { DateBadge } from './ui'

export type RowAction = { label: string; onClick: () => void }

type Props = {
  item: DatedItem
  onOpen: (item: DatedItem) => void
  onToggle: (id: string) => void
  /** Knapp för att göra klart det raden gäller, utan att öppna den. Ersätter bocken på egna påminnelser. */
  action?: RowAction
}

/** En rad med något som har ett datum. Egna påminnelser går att bocka av direkt. */
export function DatedRow({ item, onOpen, onToggle, action }: Props) {
  const { title, context, dueDate, state, ownId, done, high } = item
  return (
    <div className={`reminder-row ${done ? 'done' : ''}`}>
      <button className="todo-item" onClick={() => onOpen(item)}>
        <div className={`todo-dot ${done ? '' : state}`} aria-hidden="true" />
        <div><b>{title}</b><p>{high && <strong>Hög prioritet · </strong>}{context}</p></div>
        {done ? <span className="muted">Klar</span> : <DateBadge date={dueDate} label="Datum" />}
      </button>
      {action && <button className="btn secondary row-action" onClick={action.onClick} aria-label={`${action.label}: ${title}`}>{action.label}</button>}
      {ownId && !action && (
        <button className="icon-btn" onClick={() => onToggle(ownId)} aria-label={done ? `Gör ”${title}” aktiv igen` : `Markera ”${title}” som klar`} title={done ? 'Gör aktiv igen' : 'Klar'}>
          {done ? <RotateCcw size={14} /> : <Check size={15} />}
        </button>
      )}
    </div>
  )
}
