import rateLimit from 'express-rate-limit'
import { Request, Response } from 'express'

export const rateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: {
    error: 'Too many requests from this IP, please try again after a minute',
    retryAfter: 60,
  },
  standardHeaders: true,
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Rate limit exceeded',
      message: 'You have exceeded the 10 requests per minute limit',
      retryAfter: 60,
    })
  },
  skip: (req: Request) => {
    return req.path === '/health' || req.path === '/cache-status'
  },
})

export const burstLimiter = rateLimit({
  windowMs: 10 * 1000,
  max: 5,
  message: {
    error: 'Burst limit exceeded',
    retryAfter: 10,
  },
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Burst rate limit exceeded',
      message: 'You have exceeded the 5 requests per 10 seconds burst limit',
      retryAfter: 10,
    })
  },
  skip: (req: Request) => {
    return req.path === '/health' || req.path === '/cache-status'
  },
})

export const createCustomLimiter = (windowMs: number, max: number, name: string) => {
  return rateLimit({
    windowMs,
    max,
    message: {
      error: `${name} limit exceeded`,
      retryAfter: Math.ceil(windowMs / 1000),
    },
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req: Request) => {
      return req.ip || 'unknown'
    },
    handler: (req: Request, res: Response) => {
      const retryAfter = Math.ceil(windowMs / 1000)
      res.status(429).json({
        error: `${name} rate limit exceeded`,
        message: `You have exceeded the ${max} requests per ${retryAfter} seconds limit`,
        retryAfter,
        limit: max,
        window: `${retryAfter} seconds`,
      })
    },
  })
}