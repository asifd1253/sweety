const calendar = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Kolkata',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export function todayInKolkata(now = new Date()) {
  return calendar.format(now)
}

export function getReportDateRanges(selectedDate) {
  const monthStart = selectedDate.slice(0, 7) + '-01'
  // Day zero of the selected month is the final day of the previous month.
  const previous = new Date(monthStart + 'T00:00:00Z')
  previous.setUTCDate(0)
  const previousEnd = previous.toISOString().slice(0, 10)

  return {
    daily: { startDate: selectedDate, endDate: selectedDate },
    monthToDate: { startDate: monthStart, endDate: selectedDate },
    monthly: { startDate: previousEnd.slice(0, 7) + '-01', endDate: previousEnd },
  }
}
