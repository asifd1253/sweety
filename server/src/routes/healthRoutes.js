import { Router } from 'express'
import { serverHealth, databaseHealth } from '../controllers/healthController.js'

const router = Router()

router.get('/', serverHealth)
router.get('/db', databaseHealth)

export default router
