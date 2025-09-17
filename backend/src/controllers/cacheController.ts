import { Request, Response } from 'express'
import { CacheService } from '../services/cacheService'
import { QueueService } from '../services/queueService'

export class CacheController {
  private cacheService: CacheService
  private queueService: QueueService

  constructor() {
    this.cacheService = CacheService.getInstance()
    this.queueService = QueueService.getInstance()
  }

  async clearCache(req: Request, res: Response): Promise<void> {
    this.cacheService.clear()
    
    res.json({
      message: 'Cache cleared successfully',
      timestamp: new Date().toISOString(),
    })
  }

  async getCacheStatus(req: Request, res: Response): Promise<void> {
    const stats = this.cacheService.getStats()
    const cacheInfo = this.cacheService.getCacheInfo()
    const queueStats = await this.queueService.getQueueStats()

    res.json({
      cache: {
        ...stats,
        currentSize: cacheInfo.size,
        ttl: cacheInfo.ttl,
        keys: process.env.NODE_ENV === 'development' ? cacheInfo.keys : undefined,
      },
      queue: queueStats,
      server: {
        uptime: process.uptime(),
        memoryUsage: process.memoryUsage(),
        timestamp: new Date().toISOString(),
      },
    })
  }
}