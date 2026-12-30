import { readdir, readFile } from 'node:fs/promises'
import { ConfigurationError, developmentClient, verifyTarget } from './localClient.js'

const directory = new URL('./migrations/', import.meta.url)

async function applyMigration(client, filename) {
  const sql = await readFile(new URL(filename, directory), 'utf8')
  await client.query('BEGIN')
  try {
    await client.query(sql)
    await client.query('INSERT INTO public.schema_migrations (filename) VALUES ($1)', [filename])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  }
}

async function migrate() {
  const client = developmentClient()
  try {
    await client.connect()
    await verifyTarget(client)

    await client.query(`
      CREATE TABLE IF NOT EXISTS public.schema_migrations (
        filename TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
      )
    `)
    const files = (await readdir(directory)).filter(name => name.endsWith('.sql')).sort()
    for (const filename of files) {
      const result = await client.query(
        'SELECT 1 FROM public.schema_migrations WHERE filename = $1',
        [filename],
      )
      if (result.rowCount) {
        console.log('Skipped', filename)
        continue
      }

      console.log('Applying', filename)
      await applyMigration(client, filename)
      console.log('Applied', filename)
    }
  } finally {
    await client.end()
  }
}

try {
  await migrate()
} catch (error) {
  // Driver and URL parser messages can contain connection details.
  let message = 'Check the connection, permissions and schema.'
  if (error instanceof ConfigurationError) {
    message = error.message
  } else if (error.code === 'ERR_INVALID_URL' || error instanceof URIError) {
    message = 'Invalid DATABASE_URL. Check the URL and password encoding.'
  } else if (error.code === '42P07') {
    message = 'Table already exists. Review the schema and migration history.'
  } else if (error.code === '28P01') {
    message = 'Authentication failed. Check the role and password encoding.'
  } else if (error.code) {
    message = `Error ${error.code}. ${message}`
  }
  console.error('Migration failed:', message)
  process.exitCode = 1
}
