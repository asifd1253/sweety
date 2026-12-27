import { filterSchema } from './readingValidator.js'

// The previous month must also be representable as a PostgreSQL date with a four-digit year.
export const reportSchema = filterSchema.strict().refine(
  ({ date }) => !date?.startsWith('0001-01-'),
  { path: ['date'], message: 'Please enter a valid date.' },
)
