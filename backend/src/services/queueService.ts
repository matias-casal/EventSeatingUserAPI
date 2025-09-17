import Queue from 'bull'
import { CachedUser } from './cacheService'

export interface JobData {
  userId: number
  timestamp: number
}

export interface JobResult {
  user: CachedUser | null
  processingTime: number
}

export class QueueService {
  private static instance: QueueService
  private queue: Queue.Queue<JobData>
  private mockUsers: Map<number, CachedUser>

  private constructor() {
    this.queue = new Queue<JobData>('user-fetch-queue', {
      redis: {
        port: 6379,
        host: '127.0.0.1',
        maxRetriesPerRequest: null,
        enableReadyCheck: false,
      },
      defaultJobOptions: {
        removeOnComplete: true,
        removeOnFail: false,
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 2000,
        },
      },
    })

    this.mockUsers = new Map([
      [1, { id: 1, name: 'John Doe', email: 'john@example.com' }],
      [2, { id: 2, name: 'Jane Smith', email: 'jane@example.com' }],
      [3, { id: 3, name: 'Alice Johnson', email: 'alice@example.com' }],
      [4, { id: 4, name: 'Bob Wilson', email: 'bob@example.com' }],
      [5, { id: 5, name: 'Charlie Brown', email: 'charlie@example.com' }],
    ])

    this.setupProcessors()
  }

  public static getInstance(): QueueService {
    if (!QueueService.instance) {
      QueueService.instance = new QueueService()
    }
    return QueueService.instance
  }

  private setupProcessors(): void {
    this.queue.process(async (job: Queue.Job<JobData>) => {
      const startTime = Date.now()
      console.log(`Processing job ${job.id} for user ${job.data.userId}`)

      await new Promise(resolve => setTimeout(resolve, 200))

      const user = this.mockUsers.get(job.data.userId) || null
      const processingTime = Date.now() - startTime

      return {
        user,
        processingTime,
      } as JobResult
    })

    this.queue.on('completed', (job, result) => {
      console.log(`Job ${job.id} completed in ${result.processingTime}ms`)
    })

    this.queue.on('failed', (job, err) => {
      console.error(`Job ${job?.id} failed:`, err)
    })
  }

  public async addJob(userId: number): Promise<Queue.Job<JobData>> {
    return await this.queue.add({
      userId,
      timestamp: Date.now(),
    })
  }

  public async processUserRequest(userId: number): Promise<CachedUser | null> {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        const user = this.mockUsers.get(userId) || null
        resolve(user)
      }, 200)
    })
  }

  public getMockUser(userId: number): CachedUser | undefined {
    return this.mockUsers.get(userId)
  }

  public addMockUser(user: CachedUser): void {
    this.mockUsers.set(user.id, user)
  }

  public getAllMockUsers(): CachedUser[] {
    return Array.from(this.mockUsers.values())
  }

  public initialize(): void {
    console.log('Queue service initialized with in-memory processing')
  }

  public async getQueueStats(): Promise<{
    waiting: number
    active: number
    completed: number
    failed: number
  }> {
    try {
      const [waiting, active, completed, failed] = await Promise.all([
        this.queue.getWaitingCount(),
        this.queue.getActiveCount(),
        this.queue.getCompletedCount(),
        this.queue.getFailedCount(),
      ])

      return { waiting, active, completed, failed }
    } catch (error) {
      console.log('Using in-memory queue, stats not available from Bull')
      return { waiting: 0, active: 0, completed: 0, failed: 0 }
    }
  }

  public async clearQueue(): Promise<void> {
    await this.queue.empty()
    console.log('Queue cleared')
  }
}