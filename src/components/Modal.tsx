import { useEffect } from 'react'
import { X } from 'lucide-react'
import { GlassLayer } from '../glass/GlassLayer'

type Props = {
  /** Vad dialogen gäller, när rubriken inte räcker. Ex. målets namn. */
  eyebrow?: string
  title: string
  submitLabel: React.ReactNode
  disabled?: boolean
  onClose: () => void
  onSubmit: () => void
  children: React.ReactNode
}

export function Modal({ eyebrow, title, submitLabel, disabled = false, onClose, onSubmit, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  function submit(e: React.FormEvent) {
    e.preventDefault()
    if (!disabled) onSubmit()
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <form className="modal glass" role="dialog" aria-modal="true" aria-labelledby="modal-title" onSubmit={submit}>
        {/* Ingen ljusbrytning: utsmetad text runt ett formulär stör läsningen */}
        <GlassLayer refract={false} />
        <div className="modal-head">
          <div>{eyebrow && <div className="eyebrow">{eyebrow}</div>}<h2 id="modal-title">{title}</h2></div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Stäng"><X size={18} /></button>
        </div>
        {children}
        <div className="modal-actions">
          <button type="button" className="btn secondary" onClick={onClose}>Avbryt</button>
          <button type="submit" className="btn primary" disabled={disabled}>{submitLabel}</button>
        </div>
      </form>
    </div>
  )
}
