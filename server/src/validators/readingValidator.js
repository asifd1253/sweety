import { z } from 'zod'
import { minGlucose, maxGlucose, timeSlots } from '../constants/readings.js'
import { todayInKolkata } from '../utils/date.js'

function isBlank(value) {
  return value == null || (typeof value === 'string' && !value.trim())
}

const invalidDate = 'Please enter a valid date.'
const readingDate = z.iso.date({
  error: issue => isBlank(issue.input) ? 'Please select a date.' : invalidDate,
}).refine(value => !value.startsWith('0000-'), invalidDate)
  .refine(value => value <= todayInKolkata(), 'Date cannot be in the future.')

const wholeNumber = 'Glucose value must be a whole number.'
const range = `Value must be between ${minGlucose} and ${maxGlucose} mg/dl.`

export const readingSchema = z.strictObject({
  readingDate,
  timeSlot: z.enum(timeSlots, {
    error: issue => isBlank(issue.input) ? 'Please select a time slot.' : 'Please select a valid time slot.',
  }),
  glucoseValue: z.number({
    error: issue => isBlank(issue.input) ? 'Please enter a glucose value.' : wholeNumber,
  }).int(wholeNumber).min(minGlucose, range).max(maxGlucose, range),
})

// Express keeps bracketed query keys literal. A date array must not return all dates.
export const filterSchema = z.looseObject({ date: readingDate.optional() }).refine(
  query => !Object.keys(query).some(key => key.startsWith('date[')),
  { path: ['date'], message: invalidDate },
)

const invalidId = 'Please enter a valid reading ID.'
export const idSchema = z.object({
  id: z.string().regex(/^[1-9]\d{0,9}$/, invalidId).transform(Number)
    .refine(value => value <= 2147483647, invalidId),
})
