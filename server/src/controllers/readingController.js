import * as readings from '../services/readingService.js'
import { readingSchema, idSchema, filterSchema } from '../validators/readingValidator.js'
import { validate } from '../validators/validate.js'

export async function createReading(req, res) {
  const input = validate(readingSchema, req.body)
  const reading = await readings.createReading(req.user.id, input)
  res.status(201).json({ success: true, message: 'Reading added successfully.', data: { reading } })
}

export async function getReadings(req, res) {
  const { date } = validate(filterSchema, req.query)
  const rows = await readings.getReadings(req.user.id, date)
  res.json({ success: true, data: { readings: rows, count: rows.length } })
}

export async function getReadingById(req, res) {
  const { id } = validate(idSchema, req.params)
  const reading = await readings.getReadingById(req.user.id, id)
  res.json({ success: true, data: { reading } })
}

export async function updateReading(req, res) {
  const { id } = validate(idSchema, req.params)
  const input = validate(readingSchema, req.body)
  const reading = await readings.updateReading(req.user.id, id, input)
  res.json({ success: true, message: 'Reading updated successfully.', data: { reading } })
}

export async function deleteReading(req, res) {
  const { id } = validate(idSchema, req.params)
  await readings.deleteReading(req.user.id, id)
  res.json({ success: true, message: 'Reading deleted successfully.' })
}
