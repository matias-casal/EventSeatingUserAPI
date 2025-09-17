import { Router } from 'express'
import { CacheController } from '../controllers/cacheController'
import { asyncHandler } from '../middleware/errorHandler'

const router = Router()
const cacheController = new CacheController()

router.delete('/cache', asyncHandler(cacheController.clearCache.bind(cacheController)))
router.get('/cache-status', asyncHandler(cacheController.getCacheStatus.bind(cacheController)))

export { router as cacheRouter }