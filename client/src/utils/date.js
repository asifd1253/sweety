const timeZone = 'Asia/Kolkata'
const calendar = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' })
const clock = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', hourCycle: 'h23' })
const display = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
const compact = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

export function todayInKolkata(now = new Date()) {
  return calendar.format(now)
}

export function greeting(now = new Date()) {
  const hour = Number(clock.format(now))
  if (hour < 12) return 'Good morning'
  return hour < 17 ? 'Good afternoon' : 'Good evening'
}

// Use UTC only for arithmetic on an already-selected calendar day.
export function shiftDay(date, offset) {
  const day = new Date(date + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() + offset)
  return day.toISOString().slice(0, 10)
}

export function formatDate(date, short = false) {
  const day = new Date(date + 'T00:00:00Z')
  return short ? compact.format(day).replace('Sept', 'Sep') : display.format(day)
}

export function dateError(date, today = todayInKolkata()) {
  if (!date) return 'Please select a date.'
  const parsed = new Date(date + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date.startsWith('0000') ||
      !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== date) {
    return 'Please enter a valid date.'
  }
  if (date > today) return 'Date cannot be in the future.'
}
