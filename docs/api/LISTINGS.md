# API: Listings System

## Overview

Complete listing lifecycle: create, approve, publish, filter, search, expire. Supports geo search, full-text search (tsvector), promotion priority ordering.

**Files:** `listings/listings.service.ts` (1700+ lines), `listings/listings.controller.ts`, `listings/services/*`

## Endpoints

### Public (no auth)

| Method | Path | Cache | Description |
|--------|------|:-----:|-------------|
| GET | `/api/listings` | 5 min | Search/filter listings (paginated) |
| GET | `/api/listings/featured` | 5 min | All promoted listings (VIP + Premium + Highlight) |
| GET | `/api/listings/vip` | 5 min | VIP (TOP_PLACEMENT) listings |
| GET | `/api/listings/premium` | 5 min | Premium (FEATURED) listings |
| GET | `/api/listings/:id` | 3 min | Single listing detail |
| GET | `/api/listings/listing-pricing` | - | Listing creation prices |

### Authenticated

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/listings` | Create new listing (draft) |
| PUT | `/api/listings/:id` | Update listing |
| DELETE | `/api/listings/:id` | Delete listing (owner only) |
| POST | `/api/listings/:id/submit` | Submit for review |
| POST | `/api/listings/:id/promote` | Promote listing (VIP/Premium/Highlight) |
| POST | `/api/listings/:id/renew` | Renew expired promotion |
| GET | `/api/listings/:id/promotions/pricing` | Get promotion prices with discount |
| GET | `/api/listings/my` | My listings |
| GET | `/api/listings/expiring-soon` | Listings expiring soon |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| PATCH | `/api/admin/listings/:id/approve` | Approve listing |
| PATCH | `/api/admin/listings/:id/reject` | Reject listing (reason required) |
| PATCH | `/api/admin/listings/:id/status` | Change listing status |

## Filter Parameters

| Filter | Param | Type | Description |
|--------|-------|------|-------------|
| Category | `propertyCategory` | string | apartments, houses, land, commercial, new_construction |
| Type | `listingType` | string | sale, rent |
| Price | `minPrice`, `maxPrice` | number | Price range |
| Cities | `cities[]` | string[] | Multiple cities |
| District | `district` | string | District filter |
| Rooms | `roomCount`, `roomCounts[]` | number | Room count |
| Area | `minArea`, `maxArea` | number | Square meters |
| Sort | `sortBy`, `sortOrder` | string | price, area, publishedAt, updatedAt |
| Geo bounds | `swLat`, `swLng`, `neLat`, `neLng` | number | Bounding box (map search) |
| Search | `search` | string | Full-text search (tsvector) |
| Landmarks | `landmarkIds[]` | string[] | Near landmarks |
| Metro | `metroStationIds[]` | string[] | Near metro stations |
| Promotion | `promotionType` | string | Filter by promotion type |
| Exclude | `excludeListingIds` | string[] | Exclude specific IDs |
| Skip priority | `skipPromotionPriority` | boolean | Mix all types, no priority order |
| Recent promoted | `onlyRecentlyPromoted` | boolean | Only promotions from last N days |
| Vipped only | `vippedOnly` | boolean | Only VIP + Premium |

## Listing Status Flow

```
DRAFT → PENDING (submit for review)
  → APPROVED (admin approves) → PUBLISHED (auto or manual)
    → EXPIRED (cron: 30-day cycle) → PUBLISHED (re-promote or re-publish)
  → REJECTED (admin rejects) → PENDING (user edits, resubmits)
PUBLISHED → ARCHIVED (user archives)
```

## Payment Method Resolution (listing creation)

| User Type | Priority Order |
|-----------|---------------|
| Agency | 1. Package quota → 2. Trial quota → 3. Personal balance |
| Complex | 1. Trial quota → 2. Personal balance |
| Individual | 1. Free listing (1/30 days) → 2. Personal balance |

## Services

| Service | File | Purpose |
|---------|------|---------|
| ListingsService | `listings.service.ts` | Main CRUD, filtering, search |
| PromotionService | `services/promotion.service.ts` | Promotions, auto-renewal |
| ListingPaymentService | `services/listing-payment.service.ts` | Payment method resolution |
| ListingExpirationService | `services/listing-expiration.service.ts` | Expiration cron |
| PaymentService | `services/payment.service.ts` | External payment intents |
| AutoBoostService | `services/auto-boost.service.ts` | Auto-boost logic |
| UserTierService | `services/user-tier.service.ts` | User tier calculations |
| ListingValidationService | `services/listing-validation.service.ts` | Field validation |
| DuplicateDetectionService | `services/duplicate-detection.service.ts` | Duplicate checks |
| ImageValidationService | `services/image-validation.service.ts` | Image checks |
| TextModerationService | `services/text-moderation.service.ts` | Text content moderation |
| ProfanityDetectionService | `services/profanity-detection.service.ts` | Profanity filter |
| PaymentWebhookService | `services/payment-webhook.service.ts` | Webhook processing |

## Full-Text Search

- PostgreSQL `tsvector` column on listings
- GIN index for fast searches
- Weighted: title (A), city (B), district (C), description (D)
- `select: false` to avoid loading in normal queries

## Status: COMPLETE

- Listing CRUD ✅
- Full filter system (20+ params) ✅
- Full-text search (tsvector) ✅
- Geo bounding box search ✅
- Promotion system integration ✅
- Payment method resolution ✅
- Expiration cron ✅
- Admin approve/reject ✅
- Cache with invalidation ✅
