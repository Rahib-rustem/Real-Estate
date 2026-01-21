# API - Need To Do Tasks

**Priority:** IMPORTANT (Not Critical)
**Last Updated:** January 21, 2026

---

## Overview
These are important API tasks that should be completed after critical tasks.

---

## Tasks

### 1. Rate Limiting Implementation
**Status:** NOT IMPLEMENTED
**Impact:** API vulnerable to abuse

**Problem:**
- No visible rate limiting on endpoints
- Risk of DDoS or brute force attacks
- OTP endpoint especially vulnerable

**Action Required:**
- [ ] Install rate limiting package (e.g., `@nestjs/throttler`)
- [ ] Configure global rate limits
- [ ] Set stricter limits for auth endpoints
- [ ] Add rate limit headers to responses

**Configuration:**
```typescript
// app.module.ts
ThrottlerModule.forRoot({
  ttl: 60,      // 60 seconds
  limit: 100,   // 100 requests per minute
}),

// For auth endpoints
@Throttle(5, 60)  // 5 requests per minute
```

**Endpoints to Protect:**
- [ ] POST /api/auth/otp/request - 5/min
- [ ] POST /api/auth/login - 10/min
- [ ] POST /api/listings - 20/min
- [ ] POST /api/media/upload - 30/min

---

### 2. API Response Caching
**Status:** NOT IMPLEMENTED
**Impact:** Slower responses, higher database load

**Problem:**
- No caching for frequently accessed data
- Each request hits database

**Action Required:**
- [ ] Configure Redis caching
- [ ] Cache location data (cities, districts)
- [ ] Cache taxonomy data (categories)
- [ ] Cache homepage listings (short TTL)
- [ ] Implement cache invalidation

**Cache Strategy:**
```typescript
// Locations - 24 hour cache
@CacheTTL(86400)
getLocations()

// Categories - 1 hour cache
@CacheTTL(3600)
getCategories()

// Listings - 5 minute cache
@CacheTTL(300)
getFeaturedListings()
```

---

### 3. API Documentation Enhancement
**Status:** BASIC
**Impact:** Developer experience

**Problem:**
- Swagger docs may be incomplete
- Missing request/response examples
- No authentication documentation

**Action Required:**
- [ ] Complete Swagger decorators for all endpoints
- [ ] Add request/response examples
- [ ] Document authentication flow
- [ ] Add error response schemas
- [ ] Generate OpenAPI spec file

**Swagger Decorators:**
```typescript
@ApiOperation({ summary: 'Create new listing' })
@ApiBody({ type: CreateListingDto })
@ApiResponse({ status: 201, description: 'Listing created', type: ListingResponse })
@ApiResponse({ status: 400, description: 'Validation error' })
@ApiResponse({ status: 401, description: 'Unauthorized' })
```

---

### 4. Input Sanitization
**Status:** PARTIAL
**Impact:** Security vulnerability (XSS, SQL Injection)

**Problem:**
- Text inputs may not be properly sanitized
- Risk of stored XSS in listing descriptions
- SQL injection risk (even with ORM)

**Action Required:**
- [ ] Add input sanitization middleware
- [ ] Sanitize HTML in descriptions
- [ ] Validate and sanitize file names
- [ ] Escape special characters

**Implementation:**
```typescript
// Install sanitization package
npm install sanitize-html class-sanitizer

// Create sanitization pipe
@Injectable()
export class SanitizePipe implements PipeTransform {
  transform(value: any) {
    if (typeof value === 'string') {
      return sanitizeHtml(value, { allowedTags: [] });
    }
    return value;
  }
}
```

---

### 5. Logging Enhancement
**Status:** BASIC
**Impact:** Debugging difficulties

**Problem:**
- Limited request/response logging
- No structured logging format
- Missing correlation IDs

**Action Required:**
- [ ] Implement structured JSON logging
- [ ] Add request correlation IDs
- [ ] Log request/response times
- [ ] Add log levels (debug, info, warn, error)
- [ ] Configure log rotation

**Logging Format:**
```json
{
  "timestamp": "2026-01-21T10:30:00Z",
  "level": "info",
  "correlationId": "abc-123",
  "method": "POST",
  "path": "/api/listings",
  "statusCode": 201,
  "duration": 145,
  "userId": "user-456"
}
```

---

### 6. Database Query Optimization
**Status:** NEEDS REVIEW
**Impact:** Performance issues at scale

**Problem:**
- Some queries may be inefficient
- Missing database indexes
- N+1 query issues possible

**Action Required:**
- [ ] Review and add database indexes
- [ ] Check for N+1 query patterns
- [ ] Optimize listing search query
- [ ] Add query logging in development
- [ ] Monitor slow queries

**Indexes to Add:**
```sql
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_category ON listings(category_id);
CREATE INDEX idx_listings_location ON listings(city_id, district_id);
CREATE INDEX idx_listings_price ON listings(price);
CREATE INDEX idx_listings_created ON listings(created_at DESC);
```

---

### 7. Webhook Handling
**Status:** NEEDS VERIFICATION
**Impact:** Payment status updates may fail

**Problem:**
- Stripe webhooks need verification
- Webhook signature validation
- Retry handling for failed webhooks

**Action Required:**
- [ ] Verify Stripe webhook endpoint
- [ ] Implement signature verification
- [ ] Add webhook event logging
- [ ] Handle retry scenarios
- [ ] Test all webhook events

**Webhook Events:**
- [ ] payment_intent.succeeded
- [ ] payment_intent.failed
- [ ] charge.refunded
- [ ] customer.subscription.updated

---

### 8. Health Check Endpoints
**Status:** BASIC
**Impact:** Monitoring and deployment

**Problem:**
- Need comprehensive health checks
- Database connectivity check
- External service checks

**Action Required:**
- [ ] Implement /health endpoint
- [ ] Add database connectivity check
- [ ] Add Redis connectivity check
- [ ] Add external API checks (OpenAI, Sightengine)

**Health Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-01-21T10:30:00Z",
  "services": {
    "database": "healthy",
    "redis": "healthy",
    "openai": "healthy",
    "sightengine": "healthy"
  }
}
```

---

## Completion Checklist

- [ ] Rate limiting implemented
- [ ] API caching configured
- [ ] Swagger documentation complete
- [ ] Input sanitization added
- [ ] Logging enhanced
- [ ] Database queries optimized
- [ ] Webhooks verified
- [ ] Health checks implemented

---

**Estimated Effort:** 7-10 days
**Assigned To:** Backend Developer
**Review By:** Tech Lead
