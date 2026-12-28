import Modal from './Modal.jsx'
import Button from './Button.jsx'

export default function ConfirmDialog({
  open, title, children, onClose, onConfirm, confirmLabel, variant = 'primary', busy, error,
}) {
  return (
    <Modal open={open} title={title} onClose={onClose} busy={busy}>
      <p className="text-secondary">{children}</p>
      {error && <p className="mt-3 text-sm text-error" role="alert">{error}</p>}
      <div className="mt-6 flex flex-col-reverse justify-end gap-3 min-[380px]:flex-row">
        <Button variant="outline" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant={variant} loading={busy} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
