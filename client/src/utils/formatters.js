import { formatDate } from './date.js'

export function formatAverage(value) {
  return Number.isFinite(value) ? value.toFixed(1) : '—'
}

export function readingCount(count) {
  return `${count} ${count === 1 ? 'reading' : 'readings'}`
}

export function reportRange({ startDate, endDate }) {
  if (startDate === endDate) return formatDate(startDate, true)
  if (startDate.slice(0, 7) === endDate.slice(0, 7)) {
    return Number(startDate.slice(-2)) + '–' + formatDate(endDate, true)
  }
  return formatDate(startDate, true) + ' – ' + formatDate(endDate, true)
}
