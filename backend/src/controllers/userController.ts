import { Request, Response } from 'express'
import { CacheService } from '../services/cacheService'
import { QueueService } from '../services/queueService'
import { NotFoundError, ValidationError } from '../middleware/errorHandler'

export class UserController {
  private cacheService: CacheService
  private queueService: QueueService

  constructor() {
    this.cacheService = CacheService.getInstance()
    this.queueService = QueueService.getInstance()
  }

  async getUser(req: Request, res: Response): Promise<void> {
    const startTime = Date.now()
    const userId = parseInt(req.params.id)

    if (isNaN(userId)) {
      throw new ValidationError('Invalid user ID. Must be a number.')
    }

    const cacheKey = `user:${userId}`
    
    const cachedUser = this.cacheService.get(cacheKey)
    if (cachedUser) {
      console.log(`Cache hit for user ${userId}`)
      res.json({
        user: cachedUser,
        source: 'cache',
        responseTime: Date.now() - startTime,
      })
      return
    }

    const pendingRequest = this.cacheService.getPendingRequest(cacheKey)
    if (pendingRequest) {
      console.log(`Waiting for pending request for user ${userId}`)
      const user = await pendingRequest
      
      if (user) {
        res.json({
          user,
          source: 'pending',
          responseTime: Date.now() - startTime,
        })
      } else {
        throw new NotFoundError('User', userId)
      }
      return
    }

    const userPromise = this.queueService.processUserRequest(userId)
    this.cacheService.setPendingRequest(cacheKey, userPromise)

    try {
      const user = await userPromise
      
      if (user) {
        this.cacheService.set(cacheKey, user)
        console.log(`Cache miss for user ${userId}, fetched from database`)
        res.json({
          user,
          source: 'database',
          responseTime: Date.now() - startTime,
        })
      } else {
        throw new NotFoundError('User', userId)
      }
    } finally {
      this.cacheService.deletePendingRequest(cacheKey)
    }
  }

  async createUser(req: Request, res: Response): Promise<void> {
    const { name, email } = req.body

    if (!name || !email) {
      throw new ValidationError('Name and email are required')
    }

    if (!email.includes('@')) {
      throw new ValidationError('Invalid email format')
    }

    const allUsers = this.queueService.getAllMockUsers()
    const newId = Math.max(...allUsers.map(u => u.id), 0) + 1

    const newUser = {
      id: newId,
      name,
      email,
    }

    this.queueService.addMockUser(newUser)
    
    const cacheKey = `user:${newId}`
    this.cacheService.set(cacheKey, newUser)

    res.status(201).json({
      message: 'User created successfully',
      user: newUser,
    })
  }

  async getAllUsers(req: Request, res: Response): Promise<void> {
    const users = this.queueService.getAllMockUsers()
    res.json({
      users,
      count: users.length,
    })
  }
}