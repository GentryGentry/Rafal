import { Modal } from './Modal'

export type Confirmation = { title: string; text: string; action: string; onConfirm: () => void }

/** Egen dialog i stället för window.confirm, som blockeras när appen visas inbäddad. */
export function ConfirmDialog({ title, text, action, onConfirm, onClose }: Confirmation & { onClose: () => void }) {
  return (
    <Modal eyebrow="BEKRÄFTA" title={title} submitLabel={action} onClose={onClose} onSubmit={() => { onConfirm(); onClose() }}>
      <p className="confirm-text">{text}</p>
    </Modal>
  )
}
