# API - Optional Tasks

**Priority:** OPTIONAL (Nice-to-Have)
**Last Updated:** January 21, 2026

---

## Overview
These are optional API enhancements that would improve the platform but are not required for launch.

---

## Tasks

### 1. GraphQL API Layer
**Status:** NOT IMPLEMENTED
**Impact:** Frontend flexibility

**Description:**
Add GraphQL alongside REST for more flexible data fetching.

**Benefits:**
- Frontend can request exactly what it needs
- Reduces over-fetching
- Better for complex queries
- Easier mobile app integration

**Implementation:**
```typescript
// Using @nestjs/graphql
@Resolver('Listing')
export class ListingResolver {
  @Query()
  listing(@Args('id') id: string) {
    return this.listingsService.findOne(id);
  }
}
```

---

### 2. Full-Text Search with Elasticsearch
**Status:** NOT IMPLEMENTED
**Impact:** Better search experience

**Description:**
Implement Elasticsearch for advanced search capabilities.

**Benefits:**
- Faster search queries
- Fuzzy matching
- Search suggestions
- Relevance scoring

**Use Cases:**
- Search by address with typos
- Search by description keywords
- Auto-complete suggestions
- Similar listings

---

### 3. AI-Powered Recommendations
**Status:** NOT IMPLEMENTED
**Impact:** User engagement

**Description:**
Implement recommendation engine for personalized suggestions.

**Features:**
- "Similar listings" based on viewing history
- "You might like" section
- Price alerts for matching criteria
- Trending in your area

---

### 4. API Versioning
**Status:** NOT IMPLEMENTED
**Impact:** Future compatibility

**Description:**
Implement API versioning for backward compatibility.

**Implementation:**
```
/api/v1/listings
/api/v2/listings
```

**Benefits:**
- Can update API without breaking clients
- Gradual migration path
- Mobile app compatibility

---

### 5. Batch Operations API
**Status:** PARTIAL
**Impact:** Performance

**Description:**
Add batch operation endpoints for bulk actions.

**Endpoints:**
```
POST /api/batch
{
  "operations": [
    { "method": "GET", "path": "/listings/1" },
    { "method": "GET", "path": "/listings/2" }
  ]
}
```

---

### 6. Webhook System for External Integrations
**Status:** NOT IMPLEMENTED
**Impact:** External integrations

**Description:**
Allow external systems to receive notifications.

**Features:**
- Webhook registration
- Event subscription
- Retry mechanism
- Signature verification

**Events:**
- listing.created
- listing.approved
- listing.sold
- user.registered

---

### 7. API Analytics
**Status:** NOT IMPLEMENTED
**Impact:** Business intelligence

**Description:**
Track API usage patterns.

**Metrics:**
- Endpoint usage frequency
- Response times
- Error rates by endpoint
- User activity patterns

---

### 8. Multi-Currency Support
**Status:** NOT IMPLEMENTED
**Impact:** International users

**Description:**
Support multiple currencies for prices.

**Features:**
- Store prices in base currency
- Convert on display
- Daily exchange rate updates
- User currency preference

---

### 9. Scheduled Tasks Dashboard
**Status:** NOT IMPLEMENTED
**Impact:** Operations visibility

**Description:**
Admin visibility into scheduled jobs.

**Tasks to Monitor:**
- Listing expiration check
- Promotion expiration
- Email digests
- Data cleanup

---

### 10. API Mocking for Testing
**Status:** NOT IMPLEMENTED
**Impact:** Development efficiency

**Description:**
Mock API responses for frontend development.

**Features:**
- Mock server mode
- Configurable responses
- Delay simulation
- Error simulation

---

### 11. Machine Learning Price Estimation
**Status:** NOT IMPLEMENTED
**Impact:** User value

**Description:**
AI-powered price suggestions for listings.

**Features:**
- Suggest price based on location, size, features
- Compare to similar listings
- Market trend analysis
- "Is this a good deal?" indicator

---

### 12. Geofencing Alerts
**Status:** NOT IMPLEMENTED
**Impact:** User engagement

**Description:**
Notify users when new listings appear in their area.

**Features:**
- Define geographic boundaries
- Push notifications
- Email alerts
- In-app notifications

---

## Completion Checklist

- [ ] GraphQL API
- [ ] Elasticsearch search
- [ ] AI recommendations
- [ ] API versioning
- [ ] Batch operations
- [ ] Webhook system
- [ ] API analytics
- [ ] Multi-currency
- [ ] Scheduled tasks dashboard
- [ ] API mocking
- [ ] ML price estimation
- [ ] Geofencing alerts

---

**Estimated Effort:** 30+ days
**Priority:** After launch
