import { LRUCache } from 'lru-cache'

export interface CacheStats {
  size: number
  hits: number
  misses: number
  hitRate: number
  avgResponseTime: number
}

export interface CachedUser {
  id: number
  name: string
  email: string
}

export class CacheService {
  private static instance: CacheService
  private cache: LRUCache<string, CachedUser>
  private stats: {
    hits: number
    misses: number
    totalResponseTime: number
    requestCount: number
  }
  private pendingRequests: Map<string, Promise<CachedUser | null>>
  private cleanupInterval?: NodeJS.Timeout

  private constructor() {
    this.cache = new LRUCache<string, CachedUser>({
      ttl: 60000,
      ttlAutopurge: true,
      updateAgeOnGet: true,
      updateAgeOnHas: false,
    })

    this.stats = {
      hits: 0,
      misses: 0,
      totalResponseTime: 0,
      requestCount: 0,
    }

    this.pendingRequests = new Map()
  }

  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService()
    }
    return CacheService.instance
  }

  public get(key: string): CachedUser | undefined {
    const startTime = Date.now()
    const value = this.cache.get(key)
    
    if (value) {
      this.stats.hits++
    } else {
      this.stats.misses++
    }
    
    this.stats.requestCount++
    this.stats.totalResponseTime += Date.now() - startTime
    
    return value
  }

  public set(key: string, value: CachedUser): void {
    this.cache.set(key, value)
  }

  public has(key: string): boolean {
    return this.cache.has(key)
  }

  public clear(): void {
    this.cache.clear()
    this.resetStats()
  }

  public delete(key: string): boolean {
    return this.cache.delete(key)
  }

  public getStats(): CacheStats {
    const hitRate = this.stats.requestCount > 0
      ? (this.stats.hits / this.stats.requestCount) * 100
      : 0

    const avgResponseTime = this.stats.requestCount > 0
      ? this.stats.totalResponseTime / this.stats.requestCount
      : 0

    return {
      size: this.cache.size,
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate: Math.round(hitRate * 100) / 100,
      avgResponseTime: Math.round(avgResponseTime * 100) / 100,
    }
  }

  public resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      totalResponseTime: 0,
      requestCount: 0,
    }
  }

  public setPendingRequest(key: string, promise: Promise<CachedUser | null>): void {
    this.pendingRequests.set(key, promise)
  }

  public getPendingRequest(key: string): Promise<CachedUser | null> | undefined {
    return this.pendingRequests.get(key)
  }

  public deletePendingRequest(key: string): void {
    this.pendingRequests.delete(key)
  }

  public startCleanupTask(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
    }

    this.cleanupInterval = setInterval(() => {
      const now = Date.now()
      let purgedCount = 0

      for (const [key] of this.cache.entries()) {
        const remaining = this.cache.getRemainingTTL(key)
        if (remaining !== undefined && remaining <= 0) {
          this.cache.delete(key)
          purgedCount++
        }
      }

      if (purgedCount > 0) {
        console.log(`Cache cleanup: Purged ${purgedCount} stale entries`)
      }
    }, 10000)

    console.log('Cache cleanup task started (runs every 10 seconds)')
  }

  public stopCleanupTask(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval)
      this.cleanupInterval = undefined
      console.log('Cache cleanup task stopped')
    }
  }

  public getCacheInfo(): {
    size: number
    maxSize: number | undefined
    ttl: number
    keys: string[]
  } {
    return {
      size: this.cache.size,
      maxSize: this.cache.max,
      ttl: 60000,
      keys: Array.from(this.cache.keys()),
    }
  }
}