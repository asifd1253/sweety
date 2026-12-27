import { once } from 'node:events'
import { createServer } from 'node:http'
import app from './app.js'
import { env } from './config/env.js'
import { checkDatabaseConnection, pool } from './config/db.js'

const server = createServer(app)
let shuttingDown = false

async function shutdown() {
  if (shuttingDown) return
  shuttingDown = true

  const timeout = setTimeout(() => {
    console.error('Shutdown timed out')
    process.exit(1)
  }, 10000)
  timeout.unref()

  try {
    if (server.listening) {
      await new Promise(resolve => server.close(resolve))
    }
    await pool.end()
    console.log('Shutdown complete')
  } catch {
    console.error('Failed to close server resources')
    process.exitCode = 1
  } finally {
    clearTimeout(timeout)
  }
}

async function start() {
  try {
    await checkDatabaseConnection()
    if (shuttingDown) return
    console.log('Database connection successful')
  } catch {
    if (shuttingDown) return
    console.error('Database connection failed. Check PostgreSQL and DATABASE_URL.')
    process.exitCode = 1
    return shutdown()
  }

  try {
    server.listen(env.PORT)
    await once(server, 'listening')
    console.log(`Sweety API running on port ${env.PORT}`)
  } catch (error) {
    console.error(error.code === 'EADDRINUSE' ? 'HTTP port already in use' : 'HTTP startup failed')
    process.exitCode = 1
    await shutdown()
  }
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

await start()
