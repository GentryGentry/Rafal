import { useState } from 'react'
import { addDays, formatFullDate, toIsoDate } from '../domain/dates'
import { containsPersonalNumber } from '../domain/students'
import type { FollowUp, IsoDate } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

type Props = {
  eyebrow: string
  /** Datumet som nu är avklarat. null när det inte fanns något. */
  current: IsoDate | null
  suggestedDays: number
  /** Vad som händer när inget nytt datum behövs, t.ex. "Ärendet är klart". */
  closeLabel: string
  /** Nästa steg och anteckning finns bara på ärenden. */
  next?: string
  onClose: () => void
  onSave: (f: FollowUp) => void
}

/** Något är gjort i Prorenata. Här behövs bara vad som händer härnäst. */
export function FinishModal({ eyebrow, current, suggestedDays, closeLabel, next: initialNext, onClose, onSave }: Props) {
  const today = toIsoDate(new Date())
  const [closing, setClosing] = useState(false)
  const [nextDate, setNextDate] = useState(toIsoDate(addDays(new Date(), suggestedDays)))
  const [next, setNext] = useState(initialNext ?? '')
  const [note, setNote] = useState('')
  const personalNumber = [note, next].some(containsPersonalNumber)
  const badDate = !closing && nextDate < today
  const isCase = initialNext !== undefined

  return (
    <Modal eyebrow={eyebrow} title="Vad händer härnäst?" submitLabel={closing ? closeLabel : 'Spara nytt datum'} disabled={personalNumber || badDate} onClose={onClose}
      onSubmit={() => onSave({ note: note.trim(), next: next.trim(), nextDate: closing ? null : nextDate })}>
      <p className="form-hint">{current && `Datumet var ${formatFullDate(current)}. `}Dokumentera i Prorenata. Här räcker det med nästa datum.</p>
      <div className="segments" role="group" aria-label="Vad händer härnäst?">
        <button type="button" aria-pressed={!closing} onClick={() => setClosing(false)}>Nytt datum</button>
        <button type="button" aria-pressed={closing} onClick={() => setClosing(true)}>{closeLabel}</button>
      </div>
      {!closing && <label>Datum<input autoFocus type="date" min={today} value={nextDate} onChange={(e) => setNextDate(e.target.value)} aria-invalid={badDate} /></label>}
      {badDate && <p className="field-error" role="alert">Välj idag eller ett senare datum.</p>}
      {isCase && !closing && <label>Nästa steg<input value={next} onChange={(e) => setNext(e.target.value)} placeholder="Ex. Skriv klart kartläggningen i Prorenata" /></label>}
      {isCase && <label>Minnesanteckning<textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Valfritt. Inget som hör hemma i Prorenata." /></label>}
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}
