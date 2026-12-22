import { Check, RotateCcw } from 'lucide-react'
import type { DatedItem } from '../domain/reminders'
import { DateBadge } from './ui'

/** En rad med något som har ett datum. Egna påminnelser går att bocka av direkt. */
export function DatedRow({ item, onOpen, onToggle }: { item: DatedItem; onOpen: (item: DatedItem) => void; onToggle: (id: string) => void }) {
  const { title, context, dueDate, state, ownId, done } = item
  return (
    <div className={`reminder-row ${done ? 'done' : ''}`}>
      <button className="todo-item" onClick={() => onOpen(item)}>
        <div className={`todo-dot ${done ? '' : state}`} aria-hidden="true" />
        <div><b>{title}</b><p>{context}</p></div>
        {done ? <span className="muted">Klar</span> : <DateBadge date={dueDate} label="Datum" />}
      </button>
      {ownId && (
        <button className="icon-btn" onClick={() => onToggle(ownId)} aria-label={done ? `Gör ”${title}” aktiv igen` : `Markera ”${title}” som klar`} title={done ? 'Gör aktiv igen' : 'Klar'}>
          {done ? <RotateCcw size={14} /> : <Check size={15} />}
        </button>
      )}
    </div>
  )
}
