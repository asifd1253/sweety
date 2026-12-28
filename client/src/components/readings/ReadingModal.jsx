import { useState } from 'react'
import { createReading, updateReading } from '../../api/readingsApi.js'
import Modal from '../ui/Modal.jsx'
import ReadingForm from './ReadingForm.jsx'

export default function ReadingModal({ reading, onClose, onComplete, onMissing, ...props }) {
  const [busy, setBusy] = useState(false)

  async function save(payload) {
    try {
      const saved = reading ? await updateReading(reading.id, payload) : await createReading(payload)
      onComplete(reading ? 'Reading updated successfully.' : 'Reading added successfully.', saved.readingDate)
    } catch (error) {
      if (reading && error.response?.status === 404) return onMissing()
      throw error
    }
  }

  return (
    <Modal open wide busy={busy} title={reading ? 'Edit reading' : 'Add reading'} onClose={onClose}>
      <p className="-mt-1 mb-5 text-sm text-secondary">{reading ? 'Update' : 'Enter'} your blood glucose measurement.</p>
      <ReadingForm {...props} reading={reading} onSave={save} onClose={onClose} busy={busy} setBusy={setBusy} />
    </Modal>
  )
}
