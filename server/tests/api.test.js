import request from 'supertest'
import { expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { pool, checkDatabaseConnection } from '../src/config/db.js'
import { env } from '../src/config/env.js'
import { generateAccessToken } from '../src/utils/jwt.js'

vi.mock('../src/config/db.js', () => ({
  pool: { query: vi.fn() },
  checkDatabaseConnection: vi.fn(),
}))
vi.mock('../src/config/env.js', async () => {
  const { randomBytes } = await import('node:crypto')
  return { env: {
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_EXPIRES_IN: '7d',
    CLIENT_URL: 'https://client.example.com',
  } }
})

const api = request(app)

it('allows the configured origin to preflight authenticated JSON writes', async () => {
  const { headers } = await api.options('/api/readings/1')
    .set('Origin', env.CLIENT_URL)
    .set('Access-Control-Request-Method', 'PUT')
    .set('Access-Control-Request-Headers', 'authorization,content-type')
    .expect(204)
  expect(headers['access-control-allow-origin']).toBe(env.CLIENT_URL)
  expect(headers['access-control-allow-methods'].split(',')).toContain('PUT')
  expect(headers['access-control-allow-headers'].split(',')).toEqual(['authorization', 'content-type'])
})

it('returns safe JSON for parser and routing errors', async () => {
  await api.post('/api/auth/login').type('json').send('{').expect(400, {
    success: false, message: 'Invalid JSON',
  })
  await api.post('/api/auth/login').send({ email: 'x'.repeat(110000) })
    .expect(413, { success: false, message: 'Request body is too large.' })
  await api.post('/api/auth/login').set('Content-Type', 'application/json; charset=ascii')
    .send('{}').expect(415, { success: false, message: 'Unsupported request encoding.' })
  pool.query.mockResolvedValueOnce({ rows: [{ id: 1 }] })
  await api.get('/api/readings/%FF').auth(generateAccessToken(1), { type: 'bearer' })
    .expect(400, { success: false, message: 'Invalid URL encoding.' })
  await api.get('/api/unknown').expect(404, { success: false, message: 'Route not found' })
})

it('keeps database errors private and distinguishes availability from internal errors', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    const failure = new Error('internal details')
    checkDatabaseConnection.mockRejectedValueOnce(failure)
    await api.get('/api/health/db').expect(503, {
      success: false, message: 'Database is temporarily unavailable',
    })
    await api.get('/api/health').expect(200, { success: true, message: 'Sweety API is running' })
    pool.query.mockRejectedValueOnce(failure)
    await api.get('/api/auth/me').auth(generateAccessToken(1), { type: 'bearer' })
      .expect(500, { success: false, message: 'Internal server error' })
    expect(log.mock.calls.flat().map(String).join(' ')).not.toContain(failure.message)
  } finally {
    log.mockRestore()
  }
})
