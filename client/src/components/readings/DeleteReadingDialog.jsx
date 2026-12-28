import { useState } from 'react'
import { deleteReading } from '../../api/readingsApi.js'
import { requestError } from '../../api/axios.js'
import { formatDate } from '../../utils/date.js'
import ConfirmDialog from '../ui/ConfirmDialog.jsx'

export default function DeleteReadingDialog({ reading, slot, onClose, onComplete, onMissing }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function remove() {
    if (busy) return
    setBusy(true)
    setError('')
    try {
      await deleteReading(reading.id)
      onComplete('Reading deleted successfully.')
    } catch (failure) {
      if (failure.response?.status === 404) return onMissing()
      setError(requestError(failure).message)
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog open title="Delete reading?" variant="danger" confirmLabel="Delete reading"
      busy={busy} error={error} onClose={onClose} onConfirm={remove}>
      Delete your <strong className="text-ink">{slot.label}</strong> reading of <strong className="whitespace-nowrap text-ink">{reading.glucoseValue} mg/dl</strong> recorded on {formatDate(reading.readingDate)}?
      <span className="mt-3 block text-sm">This action cannot be undone.</span>
    </ConfirmDialog>
  )
}
