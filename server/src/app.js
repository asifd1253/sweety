import cors from 'cors'
import express from 'express'
import { env } from './config/env.js'
import healthRoutes from './routes/healthRoutes.js'
import { notFound } from './middleware/notFound.js'
import { errorHandler } from './middleware/errorHandler.js'

const app = express()

app.use(cors({ origin: env.CLIENT_URL }))
app.use(express.json())
app.use('/api/health', healthRoutes)
app.use(notFound)
app.use(errorHandler)

export default app
