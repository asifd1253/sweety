import { timeSlots } from '../../src/constants/readings.js'
import { getReportDateRanges } from '../../src/utils/date.js'

export function sampleReadings(today) {
  const { monthly, monthToDate } = getReportDateRanges(today)
  const rows = []

  function addDay(start, day, count) {
    const readingDate = start.slice(0, 8) + String(day).padStart(2, '0')
    for (let index = 0; index < count; index++) {
      const glucoseValue = 80 + (day * 13 + index * 37) % 111
      rows.push({ readingDate, timeSlot: timeSlots[index], glucoseValue })
    }
  }

  // Spread 18 days evenly from the first to the last day, including February.
  const lastDay = Number(monthly.endDate.slice(-2))
  for (let i = 0; i < 18; i++) {
    addDay(monthly.startDate, 1 + Math.round(i * (lastDay - 1) / 17), 1 + i % 4)
  }

  // Repeat a five-day pattern of four, three, two, one and zero measurements.
  for (let day = 1; day < Number(today.slice(-2)); day++) {
    addDay(monthToDate.startDate, day, 4 - (day - 1) % 5)
  }
  for (const [index, glucoseValue] of [95, 140, 155].entries()) {
    rows.push({ readingDate: today, timeSlot: timeSlots[index], glucoseValue })
  }
  return rows
}
