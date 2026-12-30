import { randomBytes } from 'node:crypto'
import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { pool } from '../src/config/db.js'
import { env } from '../src/config/env.js'

vi.mock('../src/config/db.js', () => ({
  pool: { query: vi.fn() },
  checkDatabaseConnection: vi.fn(),
}))
vi.mock('../src/config/env.js', async () => {
  const { randomBytes } = await import('node:crypto')
  return { env: {
    JWT_SECRET: randomBytes(32).toString('hex'),
    JWT_EXPIRES_IN: '7d',
    CLIENT_URL: 'http://localhost:5173',
  } }
})

const user = { id: 12, name: 'Zoë 李', email: 'user@example.com' }
const password = ' ' + randomBytes(16).toString('hex') + ' '
const credentials = { email: ' USER@example.com ', password }
const input = { ...credentials, name: '  Zoë 李  ' }
const hash = await bcrypt.hash(password, 4)
const api = request(app)
const unauthorized = { success: false, message: 'Authentication required. Please log in.' }

beforeEach(() => {
  pool.query.mockReset()
})

describe('registration', () => {
  it('normalizes user fields and hashes the unmodified password at cost 12', async () => {
    pool.query.mockResolvedValue({ rows: [user] })
    const { body } = await api.post('/api/auth/register').send(input).expect(201)
    expect(body).toEqual({ success: true, message: 'Registration successful', data: { user } })
    const [name, email, stored] = pool.query.mock.calls[0][1]
    expect({ name, email }).toEqual({ name: user.name, email: user.email })
    expect(bcrypt.getRounds(stored)).toBe(12)
    expect(await bcrypt.compare(password, stored)).toBe(true)
  })

  it.each([
    ['invalid email', 'email', 'invalid'],
    ['blank name', 'name', '    '],
    ['null character in name', 'name', 'A\0B'],
    ['missing password', 'password', undefined],
    ['short password', 'password', 'short'],
    ['blank password', 'password', '        '],
    ['over 72 bytes', 'password', 'é'.repeat(37)],
  ])('rejects %s', async (_, field, value) => {
    const { body } = await api.post('/api/auth/register').send({ ...input, [field]: value }).expect(400)
    expect(body.errors[field]).toBeTruthy()
    expect(pool.query).not.toHaveBeenCalled()
  })

  it('handles a unique constraint violation for the normalized email', async () => {
    pool.query.mockRejectedValue({ code: '23505', constraint: 'users_email_unique' })
    await api.post('/api/auth/register').send(input).expect(409, {
      success: false, message: 'An account with this email already exists.',
    })
    expect(pool.query.mock.calls[0][1][1]).toBe(user.email)
  })
})

describe('login', () => {
  it('returns only a public profile and a signed expiring token', async () => {
    pool.query.mockResolvedValue({ rows: [{ ...user, password_hash: hash }] })
    const { body } = await api.post('/api/auth/login').send(credentials).expect(200)
    expect(pool.query.mock.calls[0][1]).toEqual([user.email])
    expect(body.data.user).toEqual(user)
    const claims = jwt.verify(body.data.token, env.JWT_SECRET, { algorithms: ['HS256'] })
    expect(claims.sub).toBe(String(user.id))
    expect(claims.exp - claims.iat).toBe(604800)
    expect(Object.keys(claims).sort()).toEqual(['exp', 'iat', 'sub'])
  })

  it.each(['wrong password', 'unknown account'])('uses the same 401 for %s', async reason => {
    const rows = reason === 'unknown account' ? [] : [{ ...user, password_hash: hash }]
    pool.query.mockResolvedValue({ rows })
    await api.post('/api/auth/login').send({ email: user.email, password: password.trim() })
      .expect(401, { success: false, message: 'Invalid email or password.' })
  })

  it('rejects long passwords before lookup', async () => {
    await api.post('/api/auth/login').send({ email: user.email, password: 'é'.repeat(37) }).expect(400)
    expect(pool.query).not.toHaveBeenCalled()
  })
})

describe('current user', () => {
  const token = jwt.sign({ sub: '12' }, env.JWT_SECRET, { expiresIn: '1h' })

  it('rejects missing credentials', async () => {
    await api.get('/api/auth/me').expect(401, unauthorized)
  })

  it.each([
    ['wrong scheme', 'Basic ' + token],
    ['malformed', 'Bearer invalid'],
    ['invalid signature', 'Bearer ' + jwt.sign({ sub: '12' }, randomBytes(32), { expiresIn: '1h' })],
    ['expired', 'Bearer ' + jwt.sign({ sub: '12' }, env.JWT_SECRET, { expiresIn: -1 })],
    ['missing expiry', 'Bearer ' + jwt.sign({ sub: '12' }, env.JWT_SECRET)],
    ['wrong algorithm', 'Bearer ' + jwt.sign({ sub: '12' }, env.JWT_SECRET, { algorithm: 'HS384', expiresIn: '1h' })],
  ])('rejects %s', async (_, header) => {
    await api.get('/api/auth/me').set('Authorization', header).expect(401, unauthorized)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it.each([undefined, '0', '-1', '1.2', '2147483648', 12])('rejects invalid subject %s', async sub => {
    const invalid = jwt.sign({ sub }, env.JWT_SECRET, { expiresIn: '1h' })
    await api.get('/api/auth/me').auth(invalid, { type: 'bearer' }).expect(401, unauthorized)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it('takes the identity only from the signed token', async () => {
    pool.query.mockResolvedValue({ rows: [user] })
    await api.get('/api/auth/me?id=33&userId=33').auth(token, { type: 'bearer' })
      .send({ id: 33, userId: 33 }).expect(200, { success: true, data: { user } })
    expect(pool.query.mock.calls[0][1]).toEqual([user.id])
  })

  it('rejects a valid token for a missing account', async () => {
    pool.query.mockResolvedValue({ rows: [] })
    for (const path of ['/api/auth/me', '/api/readings', '/api/reports']) {
      await api.get(path).auth(token, { type: 'bearer' }).expect(401, unauthorized)
    }
    await api.post('/api/readings').auth(token, { type: 'bearer' }).expect(401, unauthorized)
  })
})
