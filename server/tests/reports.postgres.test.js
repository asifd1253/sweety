import { randomBytes, randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

// Explicit opt-in only. Run the real API queries on one connection so all fixtures roll back.
describe.runIf(process.env.RUN_REPORTS_POSTGRES === '1')('reports with local PostgreSQL', () => {
  let api, pool, client, querySpy, a, b
  const users = []
  const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']
  const empty = { highest: null, lowest: null, average: null, count: 0 }

  async function register() {
    const email = 'reports-' + randomUUID() + '@example.com'
    const password = randomBytes(32).toString('hex')
    const registration = await api.post('/api/auth/register')
      .send({ name: 'Report verification', email, password }).expect(201)
    const user = registration.body.data.user
    users.push(user)
    const { body } = await api.post('/api/auth/login').send({ email, password }).expect(200)
    const token = body.data.token
    const me = await api.get('/api/auth/me').auth(token, { type: 'bearer' }).expect(200)
    expect(me.body.data.user.id).toBe(user.id)
    return token
  }

  async function add(token, readingDate, slot, glucoseValue) {
    const { body } = await api.post('/api/readings').auth(token, { type: 'bearer' })
      .send({ readingDate, timeSlot: slots[slot], glucoseValue }).expect(201)
    return body.data.reading.id
  }

  async function report(token, date) {
    const { body } = await api.get('/api/reports').query({ date })
      .auth(token, { type: 'bearer' }).expect(200)
    expect(body.data.daily.readings).toHaveLength(body.data.daily.count)
    return body.data
  }

  beforeAll(async () => {
    const { env } = await import('../src/config/env.js')
    const url = new URL(env.DATABASE_URL)
    if (url.hostname !== 'localhost' || (url.port && url.port !== '5432') ||
        url.pathname !== '/sweety_db' || url.username !== 'sweety_user' || url.search) {
      throw new Error('Expected the local Sweety development database')
    }
    pool = (await import('../src/config/db.js')).pool
    api = request((await import('../src/app.js')).default)
    client = await pool.connect()
    const { rows } = await client.query("SELECT current_database() = 'sweety_db' AS ok")
    expect(rows[0].ok).toBe(true)
    await client.query('BEGIN')
    querySpy = vi.spyOn(pool, 'query').mockImplementation((sql, params) => client.query(sql, params))
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-12-27T06:00:00Z'))
    a = await register()
    b = await register()
    for (const row of [
      ['2026-08-31', 0, 500], ['2026-09-01', 0, 80], ['2026-09-30', 3, 180],
      ['2026-10-01', 0, 100], ['2026-10-10', 2, 120], ['2026-10-15', 3, 131],
      ['2026-10-15', 1, 140], ['2026-10-15', 0, 95], ['2026-10-15', 2, 155],
      ['2026-10-16', 0, 600],
    ]) await add(a, ...row)
    await add(b, '2026-09-30', 3, 600)
    await add(b, '2026-10-15', 0, 40)
  }, 30000)

  afterAll(async () => {
    vi.useRealTimers()
    querySpy?.mockRestore()
    try {
      if (!client) return
      await client.query('ROLLBACK')
      for (const { id, email } of users) {
        const result = await client.query(`
          SELECT id FROM public.users WHERE id = $1 OR email = $2
          UNION ALL SELECT id FROM public.readings WHERE user_id = $1
        `, [id, email])
        expect(result.rowCount).toBe(0)
      }
    } finally {
      client?.release()
      await pool?.end()
    }
  })

  it('checks both health endpoints', async () => {
    await api.get('/api/health').expect(200)
    await api.get('/api/health/db').expect(200)
  })

  it('aggregates inclusive boundaries, rounds once and orders daily details for A', async () => {
    const { daily, monthToDate, monthly } = await report(a, '2026-10-15')
    expect(daily).toMatchObject({ highest: 155, lowest: 95, average: 130.3, count: 4 })
    expect(monthToDate).toMatchObject({ highest: 155, lowest: 95, average: 123.5, count: 6 })
    expect(monthly).toMatchObject({ highest: 180, lowest: 80, average: 130, count: 2 })
    expect(daily.readings).toEqual([95, 140, 155, 131].map((glucoseValue, i) => ({
      id: expect.any(Number), readingDate: '2026-10-15', timeSlot: slots[i], glucoseValue,
    })))
  })

  it('keeps B isolated at both allowed glucose boundaries', async () => {
    const data = await report(b, '2026-10-15')
    const single = { highest: 40, lowest: 40, average: 40, count: 1 }
    expect(data.daily).toMatchObject(single)
    expect(data.monthToDate).toMatchObject(single)
    expect(data.monthly).toMatchObject({ highest: 600, lowest: 600, average: 600, count: 1 })
  })

  it('returns empty periods independently', async () => {
    const data = await report(a, '2026-07-15')
    expect(data.daily).toMatchObject({ ...empty, readings: [] })
    expect(data.monthToDate).toMatchObject(empty)
    expect(data.monthly).toMatchObject(empty)
    const later = await report(a, '2026-09-02')
    expect(later.daily).toMatchObject({ ...empty, readings: [] })
    expect(later.monthToDate).toMatchObject({ count: 1, average: 80 })
  })

  it.each([
    ['2026-01-10', '2025-12-31'],
    ['2024-03-15', '2024-02-29'],
    ['2025-03-15', '2025-02-28'],
  ])('includes the previous month end for %s', async (date, endDate) => {
    await add(a, endDate, 0, 110)
    const data = await report(a, date)
    expect(data.monthly).toMatchObject({ endDate, count: 1, average: 110 })
    expect(data.monthToDate).toMatchObject(empty)
  })

  it('weights individual readings and reflects edits and deletions', async () => {
    const id = await add(b, '2026-04-01', 0, 100)
    for (const slot of [0, 1, 2]) await add(b, '2026-04-02', slot, 200)
    const data = await report(b, '2026-04-02')
    expect(data.monthToDate).toMatchObject({ count: 4, average: 175 })
    expect(data.monthly).toMatchObject(empty)
    const path = '/api/readings/' + id
    await api.get(path).auth(b, { type: 'bearer' }).expect(200)
    await api.put(path).auth(b, { type: 'bearer' })
      .send({ readingDate: '2026-04-01', timeSlot: slots[0], glucoseValue: 120 }).expect(200)
    expect((await report(b, '2026-04-02')).monthToDate.average).toBe(180)
    await api.delete(path).auth(b, { type: 'bearer' }).expect(200)
    expect((await report(b, '2026-04-02')).monthToDate).toMatchObject({ count: 3, average: 200 })
  })
})
