import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { pool } from '../src/config/db.js'
import { getReportDateRanges } from '../src/utils/date.js'
import { generateAccessToken } from '../src/utils/jwt.js'

vi.mock('../src/services/authService.js', () => ({
  findPublicUserById: async id => ({ id }),
}))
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

describe('report calendar', () => {
  it('uses inclusive ranges for 15 October 2026', () => {
    expect(getReportDateRanges('2026-10-15')).toEqual({
      daily: { startDate: '2026-10-15', endDate: '2026-10-15' },
      monthToDate: { startDate: '2026-10-01', endDate: '2026-10-15' },
      monthly: { startDate: '2026-09-01', endDate: '2026-09-30' },
    })
  })

  it.each([
    ['2026-01-10', '2025-12-01', '2025-12-31'],
    ['2024-03-15', '2024-02-01', '2024-02-29'],
    ['2025-03-15', '2025-02-01', '2025-02-28'],
    ['2026-05-01', '2026-04-01', '2026-04-30'],
    ['2026-07-31', '2026-06-01', '2026-06-30'],
    ['2024-02-29', '2024-01-01', '2024-01-31'],
  ])('finds the entire preceding month for %s', (selected, startDate, endDate) => {
    const ranges = getReportDateRanges(selected)
    expect(ranges.monthly).toEqual({ startDate, endDate })
    expect(ranges.monthToDate).toEqual({ startDate: selected.slice(0, 8) + '01', endDate: selected })
    expect(ranges.daily).toEqual({ startDate: selected, endDate: selected })
  })
})

const api = request(app)
const path = '/api/reports'
const empty = { highest: null, lowest: null, average: null, count: 0 }
function reports(query = '') {
  return api.get(path + query).auth(generateAccessToken(12), { type: 'bearer' })
}

describe('reports HTTP API with mocked database', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-10-15T05:00:00Z'))
    pool.query.mockReset().mockResolvedValue({
      rows: ['daily', 'monthToDate', 'monthly'].map(period => ({ period, ...empty, readings: null })),
    })
  })
  afterEach(() => { vi.useRealTimers() })

  it('requires a valid access token', async () => {
    await api.get(path).expect(401)
    await api.get(path).set('Authorization', 'Bearer invalid').expect(401)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it.each(['userId=42', 'user_id=42', 'startDate=2026-09-01', 'endDate=2026-09-30', 'date[]=2024-02-29'])(
    'rejects unexpected query field %s', async query => {
      const { body } = await reports('?' + query).expect(400)
      expect(body.errors.query).toBeTruthy()
      expect(pool.query).not.toHaveBeenCalled()
    },
  )

  it('rejects ownership in a request body', async () => {
    await reports().send({ userId: 42 }).expect(400)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it.each(['', '2026-1-01', '2026-13-01', '2026-04-31', '2025-02-29', '2026-01-01&date=2026-01-02'])(
    'rejects invalid or repeated date %s', async value => {
      const { body } = await reports('?date=' + value).expect(400)
      expect(body.success).toBe(false)
      expect(body.errors.date).toBeTruthy()
      expect(pool.query).not.toHaveBeenCalled()
    },
  )

  it('rejects tomorrow with a field-specific error', async () => {
    await reports('?date=2026-10-16').expect(400, {
      success: false, message: 'Please correct the highlighted fields.',
      errors: { date: 'Date cannot be in the future.' },
    })
  })

  it('defaults to the Kolkata date on either side of midnight', async () => {
    vi.setSystemTime(new Date('2026-09-30T18:29:59.999Z'))
    expect((await reports().expect(200)).body.data.selectedDate).toBe('2026-09-30')
    vi.setSystemTime(new Date('2026-09-30T18:30:00Z'))
    const { body } = await reports().expect(200)
    expect(body.data.selectedDate).toBe('2026-10-01')
    expect(body.data.monthly.endDate).toBe('2026-09-30')
  })

  it('binds the verified owner and leap-day boundaries in one call and preserves empty ranges', async () => {
    const { body } = await reports('?date=2024-02-29').expect(200)
    expect(pool.query).toHaveBeenCalledExactlyOnceWith(expect.any(String), [
      12, '2024-02-29', '2024-02-01', '2024-01-01', '2024-01-31',
      ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'],
    ])
    const ranges = getReportDateRanges('2024-02-29')
    expect(body).toEqual({ success: true, data: {
      selectedDate: '2024-02-29',
      daily: { ...ranges.daily, ...empty, readings: [] },
      monthToDate: { ...ranges.monthToDate, ...empty },
      monthly: { ...ranges.monthly, ...empty },
    } })
  })

  it('keeps the month-to-date result when both other periods are empty', async () => {
    const summary = { highest: 600, lowest: 40, average: 320, count: 2 }
    pool.query.mockResolvedValueOnce({ rows: [
      { period: 'monthToDate', ...summary, readings: null },
      { period: 'monthly', ...empty, readings: null },
      { period: 'daily', ...empty, readings: null },
    ] })
    const { body } = await reports().expect(200)
    expect(body.data.monthToDate).toMatchObject(summary)
    expect(body.data.monthToDate).not.toHaveProperty('readings')
    expect(body.data.daily).toMatchObject({ ...empty, readings: [] })
    expect(body.data.monthly).toMatchObject(empty)
  })
})
