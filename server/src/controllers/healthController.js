import { checkDatabaseConnection } from '../config/db.js'

export function serverHealth(req, res) {
  res.json({ success: true, message: 'Sweety API is running' })
}

export async function databaseHealth(req, res) {
  try {
    await checkDatabaseConnection()
  } catch {
    console.error('Database health check failed')
    return res.status(503).json({ success: false, message: 'Database is temporarily unavailable' })
  }

  res.json({ success: true, message: 'Database connection successful' })
}
