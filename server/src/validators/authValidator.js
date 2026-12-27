import { z } from 'zod'
import { AppError } from '../middleware/errorHandler.js'

const email = z.string('Please enter your email address.')
  .trim().toLowerCase()
  .max(255, 'Email must be at most 255 characters.')
  .pipe(z.email('Please enter a valid email address.'))

const password = z.string('Please enter your password.')
  .refine(value => value.trim().length > 0, 'Please enter your password.')
  .refine(value => Buffer.byteLength(value) <= 72, 'Password must be at most 72 UTF-8 bytes.')

export const loginSchema = z.object({ email, password })

export const registerSchema = loginSchema.extend({
  name: z.string('Please enter your name.').trim()
    .refine(value => [...value].length >= 2 && [...value].length <= 100,
      'Name must be between 2 and 100 characters.'),
  password: password.refine(value => [...value].length >= 8,
    'Password must be at least 8 characters.'),
})

export function validateBody(schema, body) {
  const result = schema.safeParse(body)
  if (result.success) return result.data

  const errors = {}
  for (const issue of result.error.issues) {
    const field = issue.path[0]
    if (field) errors[field] ??= issue.message
    else errors.body = 'Please send a JSON object.'
  }
  throw new AppError(400, 'Please correct the highlighted fields.', errors)
}
