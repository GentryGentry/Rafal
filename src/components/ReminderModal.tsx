import { useState } from 'react'
import { ArrowRight, Trash2 } from 'lucide-react'
import { toIsoDate } from '../domain/dates'
import { newRecord } from '../domain/records'
import { linkLabel } from '../domain/reminders'
import { containsPersonalNumber } from '../domain/students'
import type { IsoDate, Reminder, ReminderLink, Workspace } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

type Props = {
  reminder?: Reminder
  /** Förvalt datum för en ny påminnelse. */
  date?: IsoDate
  workspace: Workspace
  onClose: () => void
  onSave: (r: Reminder) => void
  onDelete: (r: Reminder) => void
  onOpenLink: (link: ReminderLink) => void
}

export function ReminderModal({ reminder, date, workspace, onClose, onSave, onDelete, onOpenLink }: Props) {
  const [title, setTitle] = useState(reminder?.title ?? '')
  const [dueDate, setDueDate] = useState(reminder?.dueDate ?? date ?? toIsoDate(new Date()))
  const [link, setLink] = useState(reminder?.link ?? null)
  const personalNumber = containsPersonalNumber(title)

  const isCurrent = (kind: ReminderLink['kind'], id: string) => reminder?.link?.kind === kind && reminder.link.id === id
  const groups: { label: string; links: ReminderLink[] }[] = [
    { label: 'Elever', links: workspace.students.filter((s) => !s.archived || isCurrent('student', s.id)).map(({ id }) => ({ kind: 'student', id })) },
    { label: 'Stödinsatser', links: workspace.interventions.filter((i) => i.status !== 'Avslutad' || isCurrent('intervention', i.id)).map(({ id }) => ({ kind: 'intervention', id })) },
    { label: 'Ärenden', links: workspace.cases.filter((c) => c.status !== 'Avslutat' || isCurrent('case', c.id)).map(({ id }) => ({ kind: 'case', id })) },
  ]
  const valueOf = (l: ReminderLink | null) => (l ? `${l.kind}:${l.id}` : '')
  const nameOf = (l: ReminderLink) => {
    const title = l.kind === 'case' && workspace.cases.find((c) => c.id === l.id)?.title
    return title ? `${l.id} · ${title}` : linkLabel(l, workspace)
  }

  return (
    <Modal eyebrow="PÅMINNELSE" title={reminder ? 'Ändra påminnelse' : 'Ny påminnelse'} submitLabel="Spara påminnelse" disabled={!title.trim() || !dueDate || personalNumber} onClose={onClose}
      onSubmit={() => onSave({ ...(reminder ?? { ...newRecord(), done: false }), title: title.trim(), dueDate, link })}>
      <label>Vad ska du komma ihåg?<input autoFocus value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ex. Boka tid med arbetslaget" /></label>
      {personalNumber && <PersonalNumberError />}
      <label>Datum<input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} /></label>
      <label>Hör till
        <select value={valueOf(link)} onChange={(e) => setLink(groups.flatMap((g) => g.links).find((l) => valueOf(l) === e.target.value) ?? null)}>
          <option value="">Inget särskilt</option>
          {groups.filter((g) => g.links.length).map((g) => (
            <optgroup key={g.label} label={g.label}>{g.links.map((l) => <option key={valueOf(l)} value={valueOf(l)}>{nameOf(l)}</option>)}</optgroup>
          ))}
        </select>
      </label>
      {reminder && (
        <div className="modal-links">
          {reminder.link && <button type="button" className="text-btn" onClick={() => onOpenLink(reminder.link!)}>Öppna {linkLabel(reminder.link, workspace)} <ArrowRight size={14} /></button>}
          <button type="button" className="text-btn danger-link" onClick={() => onDelete(reminder)}><Trash2 size={14} /> Ta bort</button>
        </div>
      )}
    </Modal>
  )
}
