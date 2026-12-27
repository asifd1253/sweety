import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'

dotenv.config({
  path: fileURLToPath(new URL('../../.env', import.meta.url)),
  quiet: true,
})

const schema = z.object({
  PORT: z.string().regex(/^\d+$/).default('5000').transform(Number).pipe(z.int().min(1).max(65535)),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().refine(value => {
    try {
      const url = new URL(value)
      decodeURIComponent(value)
      return ['postgres:', 'postgresql:'].includes(url.protocol) &&
        Boolean(url.hostname) && url.port !== '0' && url.pathname.length > 1 &&
        !value.includes('#') && !/\s/.test(value)
    } catch {
      return false
    }
  }),
  CLIENT_URL: z.url({ protocol: /^https?$/ }).default('http://localhost:5173').transform((value, ctx) => {
    const url = new URL(value)
    if (url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
      ctx.addIssue({ code: 'custom', message: 'Expected an HTTP or HTTPS origin' })
    }
    return url.origin
  }),
  JWT_SECRET: z.string().refine(secret => {
    const value = secret.trim()
    if (/^(?:change|replace|your|example|placeholder|secret|password)/i.test(value)) return false
    if (new Set(value).size < 8 || /^(.+)\1+$/.test(value)) return false
    return /^[a-f0-9]+$/i.test(value) ? value.length >= 64 : Buffer.byteLength(value) >= 32
  }),
  JWT_EXPIRES_IN: z.string().regex(/^[1-9]\d{0,5}[smhd]$/).default('7d'),
})

const result = schema.safeParse(process.env)
if (!result.success) {
  const fields = result.error.issues.map(issue => issue.path[0])
  throw new Error(`Missing or invalid environment variables: ${fields.join(', ')}`)
}

export const env = result.data
