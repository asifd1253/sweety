import { useEffect, useId, useRef } from 'react'
import { X } from 'lucide-react'

export default function Modal({ open, title, onClose, children, busy = false, wide = false }) {
  const dialog = useRef(null)
  const titleId = useId()

  useEffect(() => {
    if (!open) return
    const element = dialog.current
    const previous = document.activeElement
    element.showModal()
    return () => {
      element.close()
      previous?.focus()
    }
  }, [open])

  return (
    <dialog ref={dialog} aria-labelledby={titleId}
      onCancel={event => { event.preventDefault(); if (!busy) onClose() }}
      className={`m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] overflow-y-auto overscroll-contain rounded-card bg-surface p-5 text-ink shadow-xl backdrop:bg-ink/40 sm:p-6 ${wide ? 'max-w-[31rem]' : 'max-w-[26rem]'}`}>
      <div className="mb-3 flex items-center justify-between gap-4">
        <h2 id={titleId} className="text-section">{title}</h2>
        <button type="button" disabled={busy} onClick={onClose} aria-label="Close dialog"
          className="-my-2 -mr-2 grid size-11 cursor-pointer place-items-center rounded-control text-secondary hover:bg-surface-secondary">
          <X size={21} aria-hidden="true" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
