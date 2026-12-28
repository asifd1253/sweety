import { useEffect, useState } from 'react'
import { getReadings } from '../api/readingsApi.js'
import { requestError } from '../api/axios.js'

export function useReadings(date) {
  const [version, setVersion] = useState(0)
  const [result, setResult] = useState(null)

  // Discard a previous visit even if the user quickly returns to that date.
  if (result && result.date !== date) setResult(null)

  useEffect(() => {
    if (!date) return
    const controller = new AbortController()
    const { signal } = controller
    getReadings(date, signal)
      .then(readings => {
        if (!signal.aborted) setResult({ date, version, readings })
      })
      .catch(error => {
        if (!signal.aborted) setResult({ date, version, error: requestError(error).message })
      })
    return () => controller.abort()
  }, [date, version])

  // Never show the last date's results while a replacement request is pending.
  const current = result?.date === date && result.version === version ? result : null
  return {
    readings: current?.readings,
    error: current?.error,
    loading: Boolean(date && !current),
    refresh: () => setVersion(previous => previous + 1),
  }
}
