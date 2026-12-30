import { pool } from '../config/db.js'
import { maxDailyReadings, slotLabels, timeSlots } from '../constants/readings.js'
import { AppError } from '../middleware/errorHandler.js'

const columns = `
  id, TO_CHAR(reading_date, 'YYYY-MM-DD') AS "readingDate",
  time_slot AS "timeSlot", glucose_value AS "glucoseValue",
  created_at AS "createdAt", updated_at AS "updatedAt"`

function duplicateSlot(slot) {
  const article = slot === 'MORNING_FASTING' ? 'a' : 'an'
  return new AppError(409, `You already have ${article} ${slotLabels[slot]} reading for this date.`)
}

function requireReading(rows) {
  if (!rows.length) throw new AppError(404, 'Reading not found.')
  return rows[0]
}

async function checkAvailability(userId, { readingDate, timeSlot }, excludeId = null) {
  const { rows } = await pool.query(`
    SELECT time_slot FROM public.readings
    WHERE user_id = $1 AND reading_date = $2 AND id IS DISTINCT FROM $3
  `, [userId, readingDate, excludeId])

  if (rows.length >= maxDailyReadings) {
    throw new AppError(409, `You can add only ${maxDailyReadings} readings per day.`)
  }
  if (rows.some(row => row.time_slot === timeSlot)) throw duplicateSlot(timeSlot)
}

// A competing request can claim the slot after the availability check.
async function writeReading(sql, params, slot) {
  try {
    const { rows } = await pool.query(sql, params)
    return requireReading(rows)
  } catch (error) {
    // The account can disappear between authentication and the insert.
    if (error.code === '23503' && error.constraint === 'readings_user_fk') {
      throw new AppError(401, 'Authentication required. Please log in.')
    }
    if (error.code === '23505' && error.constraint === 'readings_unique_daily_slot') {
      throw duplicateSlot(slot)
    }
    throw error
  }
}

export async function createReading(userId, input) {
  await checkAvailability(userId, input)
  const { readingDate, timeSlot, glucoseValue } = input
  return writeReading(`
    INSERT INTO public.readings (user_id, reading_date, time_slot, glucose_value)
    VALUES ($1, $2, $3, $4) RETURNING ${columns}
  `, [userId, readingDate, timeSlot, glucoseValue], timeSlot)
}

export async function getReadings(userId, date) {
  const { rows } = await pool.query(`
    SELECT ${columns} FROM public.readings
    WHERE user_id = $1 AND ($2::date IS NULL OR reading_date = $2)
    ORDER BY reading_date DESC, array_position($3::text[], time_slot::text)
  `, [userId, date ?? null, timeSlots])
  return rows
}

export async function getReadingById(userId, id) {
  const { rows } = await pool.query(`
    SELECT ${columns} FROM public.readings WHERE id = $1 AND user_id = $2
  `, [id, userId])
  return requireReading(rows)
}

export async function updateReading(userId, id, input) {
  await getReadingById(userId, id)
  await checkAvailability(userId, input, id)
  const { readingDate, timeSlot, glucoseValue } = input
  return writeReading(`
    UPDATE public.readings
    SET reading_date = $3, time_slot = $4, glucose_value = $5, updated_at = CURRENT_TIMESTAMP
    WHERE id = $1 AND user_id = $2 RETURNING ${columns}
  `, [id, userId, readingDate, timeSlot, glucoseValue], timeSlot)
}

export async function deleteReading(userId, id) {
  const { rows } = await pool.query(`
    DELETE FROM public.readings WHERE id = $1 AND user_id = $2 RETURNING id
  `, [id, userId])
  requireReading(rows)
}
