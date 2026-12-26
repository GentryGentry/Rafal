import { useState } from 'react'
import { suggestedCaseFollowUp } from '../domain/cases'
import { toIsoDate } from '../domain/dates'
import { containsPersonalNumber } from '../domain/students'
import type { CaseItem, FollowUp } from '../domain/types'
import { Modal } from './Modal'
import { PersonalNumberError } from './ui'

/** Gör klart en uppföljning, eller flytta den. Båda lämnar spår i anteckningarna. */
export function FollowUpModal({ item, onClose, onSave }: { item: CaseItem; onClose: () => void; onSave: (f: FollowUp) => void }) {
  const today = toIsoDate(new Date())
  const [outcome, setOutcome] = useState('')
  const [next, setNext] = useState(item.next)
  const [nextDate, setNextDate] = useState(suggestedCaseFollowUp())
  const personalNumber = [outcome, next].some(containsPersonalNumber)
  const followedUp = outcome.trim() !== ''
  const badDate = nextDate !== '' && nextDate < today
  const ok = !personalNumber && !badDate && (followedUp || nextDate !== '')

  return (
    <Modal eyebrow={`${item.id} · ${item.title}`} title={item.followUpDate ? 'Följ upp' : 'Planera uppföljning'} submitLabel={followedUp ? 'Spara uppföljning' : item.followUpDate ? 'Flytta datumet' : 'Spara datumet'}
      disabled={!ok} onClose={onClose} onSubmit={() => onSave({ outcome: outcome.trim(), next: next.trim(), nextDate: nextDate || null })}>
      <label>Vad kom fram?<textarea autoFocus rows={3} value={outcome} onChange={(e) => setOutcome(e.target.value)} placeholder="Lämna tomt om uppföljningen inte är gjord än." /></label>
      <label>Nästa steg<input value={next} onChange={(e) => setNext(e.target.value)} placeholder="Vad ska göras härnäst, och av vem?" /></label>
      <label>Nästa uppföljning<input type="date" min={today} value={nextDate} onChange={(e) => setNextDate(e.target.value)} aria-invalid={badDate} /></label>
      {badDate && <p className="field-error" role="alert">Välj idag eller ett senare datum.</p>}
      {followedUp && !nextDate && <p className="form-hint">Utan datum hamnar ärendet under Riskerar att glömmas.</p>}
      {personalNumber && <PersonalNumberError />}
    </Modal>
  )
}
