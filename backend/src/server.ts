import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import dotenv from 'dotenv'
import { userRouter } from './routes/userRoutes'
import { cacheRouter } from './routes/cacheRoutes'
import { errorHandler } from './middleware/errorHandler'
import { rateLimiter, burstLimiter } from './middleware/rateLimiter'
import { CacheService } from './services/cacheService'
import { QueueService } from './services/queueService'

dotenv.config()

const app = express()
const PORT = process.env.PORT || 3000

app.use(helmet())
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

app.use(rateLimiter)
app.use(burstLimiter)

CacheService.getInstance().startCleanupTask()
QueueService.getInstance().initialize()

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() })
})

app.use('/users', userRouter)
app.use('/', cacheRouter)

app.use(errorHandler)

const server = app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`)
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`)
})

process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server')
  server.close(() => {
    console.log('HTTP server closed')
    process.exit(0)
  })
})

export default app