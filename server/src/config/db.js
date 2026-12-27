import pg from 'pg'
import { env } from './env.js'

export const pool = new pg.Pool({
  connectionString: env.DATABASE_URL,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
})

pool.on('error', () => {
  console.error('Unexpected error on an idle PostgreSQL connection')
})

export async function checkDatabaseConnection() {
  await pool.query('SELECT 1;')
}
