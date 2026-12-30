import { z } from 'zod'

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
    .refine(value => !value.includes('\0'), 'Please enter a valid name.')
    .refine(value => [...value].length >= 2 && [...value].length <= 100,
      'Name must be between 2 and 100 characters.'),
  password: password.refine(value => [...value].length >= 8,
    'Password must be at least 8 characters.'),
})
