import { useCallback, useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { GlassLayer } from '../glass/GlassLayer'

type Props = {
  /** Vad dialogen gäller, när rubriken inte räcker. Ex. målets namn. */
  eyebrow?: string
  title: string
  submitLabel: React.ReactNode
  disabled?: boolean
  /** false när det inte finns något att förlora på att stänga. */
  keepsDraft?: boolean
  onClose: () => void
  onSubmit: () => void
  children: React.ReactNode
}

const FOCUSABLE = 'button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled)'

export function Modal({ eyebrow, title, submitLabel, disabled = false, keepsDraft = true, onClose, onSubmit, children }: Props) {
  const form = useRef<HTMLFormElement>(null)
  const touched = useRef(false)
  /** Något är ifyllt och dialogen var på väg att stängas av misstag. */
  const [asking, setAsking] = useState(false)
  // Läses före autoFocus, annars pekar den redan in i dialogen.
  const [opener] = useState(() => document.activeElement)

  const lastField = useRef<HTMLElement | null>(null)

  const dismiss = useCallback(() => {
    if (!keepsDraft || !touched.current) return onClose()
    lastField.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setAsking(true)
  }, [keepsDraft, onClose])
  const resume = useCallback(() => { setAsking(false); lastField.current?.focus() }, [])

  useEffect(() => {
    const el = form.current
    if (el && !el.contains(document.activeElement)) el.focus()
    return () => {
      // Raden som öppnade dialogen kan ha försvunnit, till exempel när uppföljningen är klar.
      const back = opener instanceof HTMLElement && opener !== document.body && opener.isConnected ? opener : document.querySelector<HTMLElement>('main')
      back?.focus({ preventScroll: true })
    }
  }, [opener])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { if (asking) resume(); else dismiss() }
      if (e.key !== 'Tab' || !form.current) return
      const all = [...form.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
      const at = document.activeElement
      const [first, last] = [all[0], all.at(-1)]
      const outside = !form.current.contains(at)
      if (outside || (e.shiftKey ? at === first || at === form.current : at === last)) { e.preventDefault(); (e.shiftKey ? last : first)?.focus() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [asking, dismiss, resume])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!disabled && !asking) onSubmit()
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) { e.preventDefault(); dismiss() } }}>
      <form className="modal glass" ref={form} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="modal-title" onSubmit={submit} onChange={() => { touched.current = true }}>
        {/* Ingen ljusbrytning: utsmetad text runt ett formulär stör läsningen */}
        <GlassLayer refract={false} />
        <div className="modal-head">
          <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2 id="modal-title">{title}</h2></div>
          <button type="button" className="icon-btn" onClick={dismiss} aria-label="Stäng"><X size={18} /></button>
        </div>
        {children}
        {asking ? (
          <div className="modal-discard" role="alertdialog" aria-label="Kasta ändringarna?">
            <p>Det du har fyllt i är inte sparat.</p>
            <button type="button" className="btn secondary danger-text" onClick={onClose}>Kasta</button>
            <button type="button" className="btn primary" autoFocus onClick={resume}>Fortsätt skriva</button>
          </div>
        ) : (
          <div className="modal-actions">
            <button type="button" className="btn secondary" onClick={onClose}>Avbryt</button>
            <button type="submit" className="btn primary" disabled={disabled}>{submitLabel}</button>
          </div>
        )}
      </form>
    </div>
  )
}
