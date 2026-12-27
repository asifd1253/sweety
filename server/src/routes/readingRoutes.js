import { Router } from 'express'
import { requireAuth } from '../middleware/authMiddleware.js'
import {
  createReading, getReadings, getReadingById, updateReading, deleteReading,
} from '../controllers/readingController.js'

const router = Router()

router.use(requireAuth)
router.post('/', createReading)
router.get('/', getReadings)
router.get('/:id', getReadingById)
router.put('/:id', updateReading)
router.delete('/:id', deleteReading)

export default router
