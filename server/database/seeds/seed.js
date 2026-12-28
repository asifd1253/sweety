import bcrypt from 'bcrypt'
import { ConfigurationError, developmentClient, verifyTarget } from '../localClient.js'
import { hashPassword } from '../../src/utils/password.js'
import { todayInKolkata } from '../../src/utils/date.js'
import { sampleReadings } from './sampleReadings.js'

const name = 'Demo User'
const email = 'demo@example.com'
const password = 'SweetyDemo@123'

async function demoAccount(client) {
  // Public credentials alone cannot distinguish a seed from a manual registration.
  await client.query(`
    CREATE TABLE IF NOT EXISTS public.sweety_demo_account (
      user_id INTEGER PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE
    )
  `)
  const { rows } = await client.query(`
    SELECT u.id, u.name, u.password_hash, d.user_id AS seeded
    FROM public.users u LEFT JOIN public.sweety_demo_account d ON d.user_id = u.id
    WHERE u.email = $1 FOR UPDATE OF u
  `, [email])
  const user = rows[0]
  if (user) {
    if (!user.seeded || user.name !== name || !await bcrypt.compare(password, user.password_hash)) {
      throw new ConfigurationError('The demo email is already in use and the demo account could not be verified. No changes made.')
    }
    return { id: user.id, created: false }
  }

  const hash = await hashPassword(password)
  const result = await client.query(
    'INSERT INTO public.users (name, email, password_hash) VALUES ($1, $2, $3) RETURNING id',
    [name, email, hash],
  )
  const { id } = result.rows[0]
  await client.query('INSERT INTO public.sweety_demo_account (user_id) VALUES ($1)', [id])
  return { id, created: true }
}

async function seed() {
  const client = developmentClient()
  try {
    await client.connect()
    await verifyTarget(client)
    console.log('Connected to the local Sweety database.')
    await client.query('BEGIN')
    try {
      const account = await demoAccount(client)
      const samples = sampleReadings(todayInKolkata())
      const result = await client.query(`
        INSERT INTO public.readings (user_id, reading_date, time_slot, glucose_value)
        SELECT $1, "readingDate", "timeSlot", "glucoseValue"
        FROM jsonb_to_recordset($2::jsonb)
          AS sample("readingDate" date, "timeSlot" text, "glucoseValue" integer)
        ON CONFLICT (user_id, reading_date, time_slot) DO NOTHING
      `, [account.id, JSON.stringify(samples)])
      await client.query('COMMIT')
      console.log(account.created ? 'Demo account created.' : 'Demo account verified.')
      console.log(`Seed complete. Inserted ${result.rowCount} readings, skipped ${samples.length - result.rowCount} existing slots.`)
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    }
  } finally {
    await client.end()
  }
}

try {
  await seed()
} catch (error) {
  const message = error instanceof ConfigurationError ? error.message
    : 'Check DATABASE_URL, database permissions and that npm run db:migrate has completed.'
  console.error('Seed failed:', message)
  process.exitCode = 1
}
