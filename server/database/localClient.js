import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const envPath = fileURLToPath(new URL('../.env', import.meta.url))
dotenv.config({ path: envPath, quiet: true })

export class ConfigurationError extends Error {}

export function developmentClient() {
  if (!['development', 'test'].includes(process.env.NODE_ENV ?? 'development')) {
    throw new ConfigurationError('Database setup is restricted to development and test environments.')
  }
  const connectionString = process.env.DATABASE_URL
  if (!connectionString?.trim()) {
    throw new ConfigurationError('Missing DATABASE_URL. Set it in server/.env or the environment.')
  }

  const url = new URL(connectionString)
  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) ||
    url.port === '0' ||
    url.pathname !== '/sweety_db' ||
    url.username !== 'sweety_user' ||
    url.search || url.hash
  ) {
    throw new ConfigurationError('Expected local sweety_db as sweety_user, without URL options.')
  }
  if (!url.password || url.password === 'YOUR_URL_ENCODED_PASSWORD') {
    throw new ConfigurationError('Set the URL-encoded password in DATABASE_URL.')
  }

  return new pg.Client({ connectionString, connectionTimeoutMillis: 5000 })
}

export async function verifyTarget(client) {
  const { rows } = await client.query('SELECT current_database() AS db, current_user AS role')
  if (rows[0].db !== 'sweety_db' || rows[0].role !== 'sweety_user') {
    throw new ConfigurationError('Unexpected connected database or role. No changes were made.')
  }
}
