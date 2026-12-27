import Modal from './Modal.jsx'
import Button from './Button.jsx'

export default function ConfirmDialog({
  open, title, children, onClose, onConfirm, confirmLabel, variant = 'primary',
}) {
  return (
    <Modal open={open} title={title} onClose={onClose}>
      <p className="text-secondary">{children}</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onClose}>Cancel</Button>
        <Button variant={variant} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  )
}
