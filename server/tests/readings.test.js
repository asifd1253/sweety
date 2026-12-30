import request from 'supertest'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import app from '../src/app.js'
import { pool } from '../src/config/db.js'
import { generateAccessToken } from '../src/utils/jwt.js'
import { todayInKolkata } from '../src/utils/date.js'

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

const api = request(app)
const path = '/api/readings'
const slots = ['MORNING_FASTING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER']
const input = { readingDate: '2024-02-29', timeSlot: slots[0], glucoseValue: 95 }
const reading = { id: 7, ...input }
const fullDay = slots.map(time_slot => ({ time_slot }))
const limit = 'You can add only 4 readings per day.'
const duplicate = 'You already have a Morning (fasting) reading for this date.'

function asUser(method, suffix = '', userId = 12) {
  return api[method](path + suffix).auth(generateAccessToken(userId), { type: 'bearer' })
}

function reply(...results) {
  for (const rows of results) pool.query.mockResolvedValueOnce({ rows })
}

beforeEach(() => {
  pool.query.mockReset()
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2024-03-01T18:30:00Z'))
})
afterEach(() => { vi.useRealTimers() })

describe('access control', () => {
  it.each([['post', ''], ['get', ''], ['get', '/7'], ['put', '/7'], ['delete', '/7']])(
    'requires authentication on %s %s', async (method, suffix) => {
      await api[method](path + suffix).expect(401)
      expect(pool.query).not.toHaveBeenCalled()
    },
  )

  it('rejects invalid tokens', async () => {
    await api.get(path).set('Authorization', 'Bearer invalid').expect(401)
  })

  it.each(['get', 'put', 'delete'])('returns 404 for absent or unowned rows on %s', async method => {
    reply([])
    await asUser(method, '/7?userId=33').send(input).expect(404, {
      success: false, message: 'Reading not found.',
    })
    expect(pool.query).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('WHERE id = $1 AND user_id = $2'), [7, 12],
    )
  })

  it.each(['userId', 'user_id', 'id', 'createdAt', 'updated_at'])('rejects injected %s', async key => {
    await asUser('post').send({ ...input, [key]: 33 }).expect(400)
    expect(pool.query).not.toHaveBeenCalled()
  })
})

describe('validation and calendar dates', () => {
  const required = 'Please enter a glucose value.'
  const integer = 'Glucose value must be a whole number.'
  const range = 'Value must be between 40 and 600 mg/dl.'
  const date = 'Please enter a valid date.'
  it.each([
    ['glucoseValue', undefined, required], ['glucoseValue', null, required],
    ['glucoseValue', '  ', required], ['glucoseValue', 39, range], ['glucoseValue', 601, range],
    ['glucoseValue', 50.5, integer], ['glucoseValue', '95', integer],
    ['glucoseValue', true, integer], ['glucoseValue', [95], integer],
    ['readingDate', undefined, 'Please select a date.'], ['readingDate', '2024-2-01', date],
    ['readingDate', '2024-04-31', date], ['readingDate', '2023-02-29', date],
    ['readingDate', '0000-01-01', date], ['readingDate', '2024-03-03', 'Date cannot be in the future.'],
    ['timeSlot', undefined, 'Please select a time slot.'], ['timeSlot', 'LUNCH', 'Please select a valid time slot.'],
  ])('rejects %s = %j', async (field, value, message) => {
    const { body } = await asUser('post').send({ ...input, [field]: value }).expect(400)
    expect(body.errors[field]).toBe(message)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it.each(['0', '-1', '1.5', '2abc', '2147483648'])('rejects invalid ID %s', async id => {
    await asUser('get', '/' + id).expect(400)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it.each(['2024-02-30', '2024-03-03', '2024-3-1'])('checks date filter %s', async date => {
    const { body } = await asUser('get', '?date=' + date).expect(400)
    expect(body.errors.date).toBeTruthy()
  })

  it('rejects an array filter instead of returning unfiltered readings', async () => {
    const { body } = await asUser('get', '?date[]=2024-02-29').expect(400)
    expect(body.errors.date).toBe('Please enter a valid date.')
    expect(pool.query).not.toHaveBeenCalled()
  })

  it('accepts today starting exactly at midnight in Kolkata', async () => {
    const today = { ...input, readingDate: '2024-03-02' }
    vi.setSystemTime(new Date('2024-03-01T18:29:59.999Z'))
    expect(todayInKolkata()).toBe('2024-03-01')
    await asUser('post').send(today).expect(400)
    vi.setSystemTime(new Date('2024-03-01T18:30:00Z'))
    reply([], [{ ...today, id: 8 }])
    const { body } = await asUser('post').send(today).expect(201)
    expect(body.data.reading.readingDate).toBe(today.readingDate)
  })
})

describe('creation and conflicts', () => {
  it('rejects a session if the account disappears during insertion', async () => {
    reply([])
    pool.query.mockRejectedValueOnce({ code: '23503', constraint: 'readings_user_fk' })
    await asUser('post').send(input).expect(401, {
      success: false, message: 'Authentication required. Please log in.',
    })
  })

  it.each([40, 600])('accepts %i on leap day for the signed-in user', async glucoseValue => {
    reply([], [{ ...reading, glucoseValue }])
    const { body } = await asUser('post', '?userId=33').send({ ...input, glucoseValue }).expect(201)
    expect(body.data.reading).toEqual({ ...reading, glucoseValue })
    expect(pool.query.mock.calls[1][1]).toEqual([12, input.readingDate, slots[0], glucoseValue])
  })

  it('checks the daily limit separately for each owner', async () => {
    reply(fullDay, [], [reading])
    await asUser('post').send(input).expect(409, { success: false, message: limit })
    await asUser('post', '', 33).send(input).expect(201)
    expect(pool.query.mock.calls[0][1]).toEqual([12, input.readingDate, null])
    expect(pool.query.mock.calls[1][1]).toEqual([33, input.readingDate, null])
  })

  it('reports a duplicate on a partially occupied day', async () => {
    reply([fullDay[0]])
    await asUser('post').send(input).expect(409, { success: false, message: duplicate })
  })

  it.each(['post', 'put'])('maps concurrent unique conflicts on %s', async method => {
    if (method === 'put') reply([reading])
    reply([])
    pool.query.mockRejectedValueOnce({ code: '23505', constraint: 'readings_unique_daily_slot' })
    await asUser(method, method === 'put' ? '/7' : '').send(input)
      .expect(409, { success: false, message: duplicate })
  })
})

describe('viewing readings', () => {
  it('lists by owner and date with newest days first and logical slot order', async () => {
    const rows = slots.map((timeSlot, id) => ({ ...input, id: id + 1, timeSlot }))
    reply(rows)
    const { body } = await asUser('get', '?userId=33&date=' + input.readingDate).expect(200)
    expect(body.data).toEqual({ readings: rows, count: 4 })
    const [sql, params] = pool.query.mock.calls[0]
    expect(params).toEqual([12, input.readingDate, slots])
    expect(sql).toContain('WHERE user_id = $1')
    expect(sql).toContain('ORDER BY reading_date DESC, array_position')
  })

  it('returns an empty unfiltered list', async () => {
    reply([])
    await asUser('get').expect(200, { success: true, data: { readings: [], count: 0 } })
    expect(pool.query.mock.calls[0][1][1]).toBeNull()
  })

  it('returns one reading without shifting the date', async () => {
    reply([reading])
    await asUser('get', '/7').expect(200, { success: true, data: { reading } })
    expect(pool.query.mock.calls[0][0]).toContain("TO_CHAR(reading_date, 'YYYY-MM-DD')")
  })
})

describe('editing and deleting', () => {
  it.each([
    ['change a value on a full day', { glucoseValue: 101 }, fullDay.slice(1)],
    ['save unchanged', {}, fullDay.slice(1)],
    ['move slots', { timeSlot: slots[1] }, []],
    ['move dates', { readingDate: '2024-03-01' }, []],
  ])('can %s', async (_, changes, otherSlots) => {
    const updated = { ...reading, ...changes }
    reply([reading], otherSlots, [updated])
    const { body } = await asUser('put', '/7').send({ ...input, ...changes }).expect(200)
    expect(body.data.reading).toEqual(updated)
    expect(pool.query.mock.calls[1][1]).toEqual([12, updated.readingDate, 7])
    expect(pool.query.mock.calls[2][1]).toEqual([7, 12, updated.readingDate, updated.timeSlot, updated.glucoseValue])
  })

  it.each([[[fullDay[0]], duplicate], [fullDay, limit]])('rejects occupied destinations %j', async (rows, message) => {
    reply([reading], rows)
    await asUser('put', '/7').send({ ...input, readingDate: '2024-03-01' })
      .expect(409, { success: false, message })
  })

  it('requires a full valid update and rejects future dates', async () => {
    await asUser('put', '/7').send({ glucoseValue: 99 }).expect(400)
    await asUser('put', '/7').send({ ...input, readingDate: '2024-03-03' }).expect(400)
    expect(pool.query).not.toHaveBeenCalled()
  })

  it('returns 404 if the row disappears during an update', async () => {
    reply([reading], [], [])
    await asUser('put', '/7').send(input).expect(404)
  })

  it('deletes by owner and allows reuse of the freed slot', async () => {
    reply([{ id: 7 }], [], [{ ...reading, id: 8 }])
    await asUser('delete', '/7').expect(200, { success: true, message: 'Reading deleted successfully.' })
    expect(pool.query.mock.calls[0][1]).toEqual([7, 12])
    await asUser('post').send(input).expect(201)
  })
})
