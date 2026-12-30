import { describe, expect, it } from 'vitest'
import { sampleReadings } from '../database/seeds/sampleReadings.js'
import { timeSlots } from '../src/constants/readings.js'

describe('demo readings', () => {
  it.each([
    ['2026-01-01', '2025-12-31'],
    ['2024-03-01', '2024-02-29'],
    ['2025-03-31', '2025-02-28'],
    ['2026-10-15', '2026-09-30'],
  ])('generates repeatable valid slots through %s', (today, previousEnd) => {
    const records = sampleReadings(today)
    expect(records).toEqual(sampleReadings(today))
    const dates = new Set(records.map(row => row.readingDate))
    const previous = [...dates].filter(day => day <= previousEnd)
    expect(previous).toHaveLength(18)
    expect(previous[0]).toBe(previousEnd.slice(0, 8) + '01')
    expect(previous.at(-1)).toBe(previousEnd)
    expect(new Set(records.map(row => row.readingDate + row.timeSlot)).size).toBe(records.length)
    for (const { readingDate, timeSlot, glucoseValue } of records) {
      expect(new Date(readingDate).toISOString().slice(0, 10)).toBe(readingDate)
      expect(readingDate <= today).toBe(true)
      expect(timeSlots).toContain(timeSlot)
      expect(Number.isInteger(glucoseValue) && glucoseValue >= 80 && glucoseValue <= 190).toBe(true)
    }
    expect(records.filter(row => row.readingDate === today)).toEqual([
      { readingDate: today, timeSlot: 'MORNING_FASTING', glucoseValue: 95 },
      { readingDate: today, timeSlot: 'AFTER_BREAKFAST', glucoseValue: 140 },
      { readingDate: today, timeSlot: 'AFTER_LUNCH', glucoseValue: 155 },
    ])
  })

  it('leaves gaps and covers all four historical day sizes', () => {
    const data = sampleReadings('2026-10-06')
    const counts = [1, 2, 3, 4, 5].map(day =>
      data.filter(row => row.readingDate === '2026-10-0' + day).length)
    expect(counts).toEqual([4, 3, 2, 1, 0])
  })
})
