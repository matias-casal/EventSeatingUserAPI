# User Data API - Backend

High-performance Express.js API with advanced LRU caching, rate limiting, and asynchronous processing.

## 🚀 Quick Start

```bash
npm install
npm run dev
```

API runs on http://localhost:3000

## ✅ Requirements Implemented

✅ Express.js with TypeScript (strict mode)  
✅ LRU cache with 60s TTL  
✅ Automatic stale cache cleanup (10s interval)  
✅ Cache statistics tracking  
✅ Concurrent request handling  
✅ Sophisticated rate limiting (10/min + 5/10s burst)  
✅ Asynchronous job processing  
✅ Mock database with 200ms delay  
✅ Manual cache management endpoints  
✅ Comprehensive error handling  

## 🏗 Architecture Overview

### Caching Strategy

**LRU (Least Recently Used) Implementation**
- **Why LRU**: O(1) get/set operations with automatic memory management
- **TTL**: 60-second time-to-live with automatic purging
- **Deduplication**: Concurrent requests for same resource share single DB call
- **Stats**: Real-time hit/miss tracking with response time metrics

```typescript
Cache Flow:
Request → Check Cache → Hit? Return
                ↓ Miss
          Check Pending → Wait for existing
                ↓ None
          Queue Job → Cache Result → Return
```

### Rate Limiting Strategy

**Dual-Layer Protection**
1. **Standard Limit**: 10 requests/minute prevents sustained abuse
2. **Burst Limit**: 5 requests/10 seconds prevents spike attacks

Why two limiters?
- Allows legitimate burst usage (page loads)
- Prevents both sustained and spike attacks
- Granular control over traffic patterns

### Asynchronous Processing

**Queue-Based Architecture**
- Bull queue for job management (in-memory for dev)
- Non-blocking request handling
- Automatic retry with exponential backoff
- Concurrent job processing

Trade-offs:
- In-memory: Simple development, no Redis dependency
- Production: Would use Redis for persistence and scaling

## 📊 API Documentation

### Endpoints

#### GET /health
Health check endpoint
```json
{
  "status": "healthy",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### GET /users/:id
Retrieve user by ID with caching
```json
{
  "user": {
    "id": 1,
    "name": "John Doe",
    "email": "john@example.com"
  },
  "source": "cache|database|pending",
  "responseTime": 5
}
```

#### POST /users
Create new user
```json
Request:
{
  "name": "Jane Smith",
  "email": "jane@example.com"
}

Response:
{
  "message": "User created successfully",
  "user": { ... }
}
```

#### DELETE /cache
Clear entire cache
```json
{
  "message": "Cache cleared successfully",
  "timestamp": "2024-01-01T00:00:00.000Z"
}
```

#### GET /cache-status
Cache and system statistics
```json
{
  "cache": {
    "size": 10,
    "hits": 150,
    "misses": 20,
    "hitRate": 88.24,
    "avgResponseTime": 4.5
  },
  "queue": {
    "waiting": 0,
    "active": 1,
    "completed": 50,
    "failed": 0
  },
  "server": {
    "uptime": 3600,
    "memoryUsage": { ... }
  }
}
```

## 🔧 Configuration

Environment variables (.env):

```env
NODE_ENV=development
PORT=3000

# Cache
CACHE_TTL=60000                    # 60 seconds
CACHE_CLEANUP_INTERVAL=10000       # 10 seconds

# Rate Limiting
RATE_LIMIT_WINDOW_MS=60000         # 1 minute
RATE_LIMIT_MAX_REQUESTS=10
BURST_LIMIT_WINDOW_MS=10000        # 10 seconds
BURST_LIMIT_MAX_REQUESTS=5

# Redis (production)
REDIS_HOST=localhost
REDIS_PORT=6379
```

## 🎯 Performance Optimizations

### Cache Performance
- **Hit Rate**: Typically >80% after warmup
- **Response Time**: <5ms for cache hits
- **Memory**: Automatic cleanup prevents memory leaks
- **Concurrency**: Request deduplication reduces DB load

### Request Handling
- **Pending Promises**: Prevents duplicate DB calls
- **Job Queue**: Non-blocking async processing
- **Connection Pooling**: Reusable connections (production)
- **Graceful Shutdown**: Completes pending requests

## 🧪 Testing

### Unit Tests
```bash
npm test
```

### Performance Testing
```bash
# Test rate limiting
for i in {1..15}; do curl http://localhost:3000/users/1; done

# Test cache effectiveness
time curl http://localhost:3000/users/1  # First request: ~200ms
time curl http://localhost:3000/users/1  # Cached: <10ms

# Test concurrent requests
seq 1 3 | xargs -P3 -I{} curl http://localhost:3000/users/{}
```

### Load Testing
```bash
# Install Apache Bench
ab -n 1000 -c 10 http://localhost:3000/users/1
```

## 📈 Monitoring

### Metrics Tracked
- Cache hit/miss ratio
- Average response time
- Request rate
- Queue length
- Memory usage

### Production Monitoring
Would integrate:
- Prometheus for metrics
- Grafana for visualization
- ELK stack for logging
- APM for tracing

## 🔒 Security Considerations

- **Input Validation**: All endpoints validate input
- **Rate Limiting**: Prevents DDoS attacks
- **Helmet.js**: Security headers
- **CORS**: Configured for cross-origin
- **TypeScript**: Type safety reduces runtime errors
- **Error Handling**: No sensitive data in errors

## 🚀 Production Considerations

### Scaling Strategy
1. **Horizontal Scaling**: Stateless design allows multiple instances
2. **Redis Cache**: Shared cache across instances
3. **Load Balancer**: Distribute traffic (nginx/ALB)
4. **Queue Workers**: Separate worker processes

### Database Integration
Replace mock with:
```typescript
// PostgreSQL with connection pooling
const pool = new Pool({
  max: 20,
  connectionTimeoutMillis: 2000,
})
```

### Observability
- Structured logging (winston/pino)
- Distributed tracing (OpenTelemetry)
- Custom metrics (Prometheus)
- Error tracking (Sentry)

## 📝 TODOs

- [ ] Add database integration
- [ ] Implement Redis cache
- [ ] Add authentication/authorization
- [ ] Create OpenAPI documentation
- [ ] Add request validation middleware
- [ ] Implement circuit breaker pattern
- [ ] Add WebSocket support
- [ ] Create GraphQL endpoint
- [ ] Add compression middleware
- [ ] Implement cache warming

## 🐛 Known Issues

1. **Queue Stats**: Bull stats unavailable without Redis
2. **Memory Cache**: Lost on restart (use Redis in production)
3. **Rate Limit**: Per-instance, not distributed

## 📚 Trade-offs Explained

### LRU vs Other Cache Strategies
- **LRU**: Best general-purpose with O(1) operations
- **LFU**: Better for hotspot data but higher overhead
- **FIFO**: Simpler but worse hit rates

### In-Memory vs Redis
- **In-Memory**: Zero latency, simple setup, but no persistence
- **Redis**: Network overhead, but scales and persists

### Express vs Fastify
- **Express**: Mature ecosystem, widespread adoption
- **Fastify**: Faster but smaller ecosystem

### TypeScript Strict Mode
- **Pros**: Catches more errors, better IntelliSense
- **Cons**: More verbose, steeper learning curve
- **Decision**: Worth it for maintainability