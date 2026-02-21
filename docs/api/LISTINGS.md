# API: Listings System

> Complete documentation for listing lifecycle: creation, payment, approval, publishing, search/filtering, geo search, expiration, and moderation.

**Source Files:**
- `listings/listings.service.ts` (1700+ lines) — Main CRUD, filtering, search, promotion priority
- `listings/listings.controller.ts` — REST endpoints
- `listings/services/listing-payment.service.ts` (440 lines) — Payment method resolution
- `listings/services/promotion.service.ts` (1463 lines) — Promotion system (see [PROMOTIONS.md](./PROMOTIONS.md))
- `listings/services/listing-expiration.service.ts` — Expiration cron
- `listings/services/listing-validation.service.ts` — Field validation
- `listings/services/duplicate-detection.service.ts` — Duplicate checks
- `listings/services/image-validation.service.ts` — Image validation
- `listings/services/text-moderation.service.ts` — Text content moderation
- `listings/services/profanity-detection.service.ts` — Profanity filter
- `listings/services/payment-webhook.service.ts` — Webhook processing

---

## Table of Contents

1. [Listing Types & Categories](#1-listing-types--categories)
2. [Listing Status Lifecycle](#2-listing-status-lifecycle)
3. [Listing Payment System](#3-listing-payment-system)
4. [Search & Filtering](#4-search--filtering)
5. [Full-Text Search](#5-full-text-search)
6. [Geo Bounding Box Search](#6-geo-bounding-box-search)
7. [Promotion Priority in Results](#7-promotion-priority-in-results)
8. [Homepage Sections](#8-homepage-sections)
9. [Listing Expiration](#9-listing-expiration)
10. [Content Moderation](#10-content-moderation)
11. [Caching](#11-caching)
12. [API Endpoints](#12-api-endpoints)

---

## 1. Listing Types & Categories

### Listing Types

| Type | Azerbaijani | Description |
|------|-------------|-------------|
| `SALE` | Satılır | Properties for sale |
| `RENT` | Kirayə | Properties for rent |
| `DAILY_RENT` | Günlük kirayə | Short-term daily rentals |

### Property Categories

| Category | Azerbaijani | Description |
|----------|-------------|-------------|
| `APARTMENT` | Mənzil | Residential apartments |
| `HOUSE` | Ev | Houses and villas |
| `LAND` | Torpaq | Land plots |
| `OFFICE` | Ofis | Office spaces |
| `GARAGE` | Qaraj | Garages and parking |
| `COMMERCIAL` | Kommersiya | Commercial properties |

### Owner Types

| Owner Type | Description |
|-----------|-------------|
| `owner` | Property owner posting directly |
| `agent` | Real estate agent (agency member or individual agent) |

---

## 2. Listing Status Lifecycle

### Status Values

| Status | Meaning |
|--------|---------|
| `DRAFT` | Created but not submitted |
| `PENDING` | Submitted for admin review |
| `APPROVED` | Admin approved, ready to publish |
| `PUBLISHED` | Live on the platform |
| `EXPIRED` | Past expiration date (30-day cycle) |
| `REJECTED` | Admin rejected (reason provided) |
| `ARCHIVED` | User archived the listing |
| `PAYMENT_PENDING` | Approved but awaiting payment |

### Status Flow Diagram

```
DRAFT
  │
  ▼ (user submits)
PENDING
  │
  ├─── admin approves ──→ APPROVED / PUBLISHED
  │                          │
  │                          ├─ Has free listing / quota → PUBLISHED (auto)
  │                          ├─ Needs payment, has balance → PUBLISHED (auto-pay)
  │                          └─ Needs payment, no balance → PAYMENT_PENDING
  │                                │
  │                                └─ User tops up + pays → PUBLISHED
  │
  └─── admin rejects ──→ REJECTED
                            │
                            └─ User edits + resubmits → PENDING

PUBLISHED
  ├─── cron: expiresAt passed ──→ EXPIRED
  │                                  │
  │                                  └─ Re-promote / re-publish → PUBLISHED
  │
  └─── user archives ──→ ARCHIVED
```

---

## 3. Listing Payment System

### Configuration

```typescript
LISTING_PAYMENT_CONFIG = {
  FREE_LISTING_PERIOD_DAYS: 30,  // 1 free listing per 30 days
  LISTING_PRICE: 3,               // AZN per additional listing
}
```

### Payment Method Resolution

`checkPaymentRequired(userId)` determines how a user can pay for a listing:

```
checkPaymentRequired(userId)
  │
  ├─ 1. CHECK AGENCY CONTEXT
  │   ├─ User is agency member?
  │   │   ├─ Has package listing quota (used < quota)?
  │   │   │   └─ Return: { requiresPayment: false, reason: 'agency_package', quota: remaining }
  │   │   │
  │   │   ├─ Trial not started (page not published)?
  │   │   │   └─ Return: { reason: 'blocked', "Agentlik sınaq müddəti başlamayıb" }
  │   │   │
  │   │   ├─ Trial active + quota remaining?
  │   │   │   └─ Return: { requiresPayment: false, reason: 'trial', remaining, trialEndsAt }
  │   │   │
  │   │   ├─ Trial quota exhausted?
  │   │   │   └─ Return: { reason: 'blocked', "Agentlik sınaq elan limiti bitib" }
  │   │   │
  │   │   ├─ Trial expired + no package?
  │   │   │   └─ Return: { reason: 'blocked', "Agentlik sınaq müddəti bitib. Paket tələb olunur." }
  │   │   │
  │   │   └─ No quota at all → fall through to personal balance payment
  │   │
  │   └─ NOT agency member → continue
  │
  ├─ 2. CHECK RESIDENTIAL COMPLEX
  │   ├─ User owns a complex?
  │   │   ├─ Trial not started → blocked
  │   │   ├─ Trial active + quota → free (trial)
  │   │   ├─ Trial quota exhausted → blocked
  │   │   └─ Trial expired + no package → blocked
  │   └─ No complex → continue
  │
  ├─ 3. CHECK INDIVIDUAL AGENT QUOTA
  │   ├─ Not in agency + has individual agent listing quota?
  │   │   └─ Return: { requiresPayment: false, reason: 'individual_agent_package', quota: remaining }
  │   └─ No quota → continue
  │
  ├─ 4. CHECK FREE LISTING
  │   ├─ Never used free listing?
  │   │   └─ Return: { requiresPayment: false, reason: 'free_listing' }
  │   ├─ 30+ days since last free listing?
  │   │   └─ Return: { requiresPayment: false, reason: 'free_listing' }
  │   └─ Free listing already used within 30 days → continue
  │
  └─ 5. PAYMENT REQUIRED
      └─ Return: { requiresPayment: true, reason: 'payment_required',
           price: 3 AZN, canPayFromBalance: balance >= 3, currentBalance }
```

### Payment Priority Summary

| User Type | Priority Order |
|-----------|---------------|
| **Agency member** | 1. Package quota → 2. Trial quota → 3. Personal balance (3 AZN) |
| **Complex owner** | 1. Trial quota → 2. Personal balance (3 AZN) |
| **Individual agent** | 1. Package quota → 2. Free (1/30 days) → 3. Personal balance (3 AZN) |
| **Regular user** | 1. Free (1/30 days) → 2. Personal balance (3 AZN) |

### Process Payment

```
processListingPayment(userId, paymentMethod)
  │
  ├─ 'free':
  │   ├─ Check not payment required (has free listing or quota)
  │   ├─ Mark free listing as used (update lastFreeListingAt)
  │   └─ Return { success, paymentMethod: 'free' }
  │
  ├─ 'agency_package':
  │   ├─ Verify agency membership
  │   ├─ Check has listing quota
  │   ├─ balanceService.useListingQuota(agencyId)
  │   └─ Return { success, paymentMethod: 'agency_package' }
  │
  ├─ 'individual_agent_package':
  │   ├─ Check has individual agent quota
  │   ├─ balanceService.useIndividualAgentListingQuota(userId)
  │   └─ Return { success, paymentMethod: 'individual_agent_package' }
  │
  └─ 'personal_balance':
      ├─ Check balance >= 3 AZN
      ├─ personalAccountService.deduct(userId, 3, "Elan yerləşdirmə haqqı")
      ├─ Increment customer.paidListingsCount
      └─ Return { success, paymentMethod: 'personal_balance', amountPaid: 3 }
```

### Pay for PAYMENT_PENDING Listing

```
payForListing(listingId, userId)
  ├─ Verify: listing exists, owner matches, status === PAYMENT_PENDING
  ├─ Check balance >= 3 AZN
  ├─ Deduct 3 AZN from personal account
  ├─ Set status = PUBLISHED, publishedAt = now
  └─ Return updated listing
```

### Listing Payment Stats

```
getUserListingPaymentStats(userId) → {
  totalListings, paidListings, freeListingsUsed,
  lastFreeListingAt, nextFreeListingAt, canUseFreeNow
}
```

---

## 4. Search & Filtering

### Filter Parameters

| Filter | API Param | Type | Description |
|--------|-----------|------|-------------|
| Property Category | `propertyCategory` | string | apartments, houses, land, commercial, new_construction |
| Listing Type | `listingType` | string | sale, rent, daily_rent |
| Price Range | `minPrice`, `maxPrice` | number | Price filter |
| Cities | `cities[]` | string[] | Multiple cities |
| District | `district` | string | District filter |
| Room Count | `roomCount` | number | Single room count |
| Room Counts | `roomCounts[]` | number[] | Multiple room counts |
| Area | `minArea`, `maxArea` | number | Square meters |
| Floor | `minFloor`, `maxFloor` | number | Floor range |
| Sort | `sortBy` | string | price, area, publishedAt, updatedAt |
| Sort Order | `sortOrder` | string | asc, desc |
| Search | `search` | string | Full-text search query |
| Geo Bounds | `swLat`, `swLng`, `neLat`, `neLng` | number | Bounding box (map search) |
| Landmarks | `landmarkIds[]` | string[] | Near landmarks |
| Metro Stations | `metroStationIds[]` | string[] | Near metro stations |
| Owner Type | `ownerType` | string | owner, agent |
| Has Photos | `hasPhotos` | boolean | Filter by photo presence |
| Promotion Type | `promotionType` | string | top_placement, featured, highlight |
| Exclude Promoted | `excludePromoted` | boolean | Exclude all promoted listings |
| Exclude VIP+Premium | `excludeVIPAndPremium` | boolean | For Elanlar section |
| Skip Priority | `skipPromotionPriority` | boolean | Mix all types, no priority |
| Recent Promoted | `onlyRecentlyPromoted` | boolean | Only promotions from last N days |
| Promoted Days | `recentlyPromotedDays` | number | Threshold (default 30) |
| Exclude IDs | `excludeListingIds` | string[] | Prevent duplicates |
| VIP Only | `vippedOnly` | boolean | Only VIP + Premium |
| Page | `page` | number | Pagination |
| Limit | `limit` | number | Items per page |

### Sort Options

| Label (AZ) | sortBy | sortOrder | Default |
|-------------|--------|-----------|:-------:|
| Tarixə görə | publishedAt | desc | Yes |
| Artan sahəyə görə | area | asc | |
| Azalan sahəyə görə | area | desc | |
| Artan qiymətə görə | price | asc | |
| Azalan qiymətə görə | price | desc | |

---

## 5. Full-Text Search

### Implementation

- PostgreSQL `tsvector` column on listings table
- GIN index for fast full-text searches
- **Weighted ranking**: title (A), city (B), district (C), description (D)
- `select: false` on tsvector columns to avoid loading in normal queries

### Search Query

```sql
WHERE listings.tsvector_data @@ plainto_tsquery('simple', :search)
ORDER BY ts_rank(listings.tsvector_data, plainto_tsquery('simple', :search)) DESC
```

### tsvector Update

tsvector data is regenerated on listing create/update via trigger or application code combining title, city, district, and description fields.

---

## 6. Geo Bounding Box Search

### Parameters

| Param | Type | Description |
|-------|------|-------------|
| `swLat` | number | Southwest latitude |
| `swLng` | number | Southwest longitude |
| `neLat` | number | Northeast latitude |
| `neLng` | number | Northeast longitude |

### Query

```sql
WHERE listings.latitude BETWEEN :swLat AND :neLat
  AND listings.longitude BETWEEN :swLng AND :neLng
```

Used by the map search view (`?view=map`) which sends bounds on every pan/zoom.

---

## 7. Promotion Priority in Results

### Default Behavior (homepage, no filters)

Listings are ordered with promotion priority:
1. **TOP_PLACEMENT** (VIP) — pinned to top
2. **FEATURED** (Premium) — next tier
3. **HIGHLIGHT** (Boost) — third tier
4. **Regular** — standard sort order

### With skipPromotionPriority = true

All listings mixed together, ordered only by user-selected sort. Used in the "Elanlar" section when filters are applied.

### VIP Elanlar Section

- Shows VIP (`TOP_PLACEMENT`) + Premium (`FEATURED`) **mixed together**
- ~8 items, **randomized** on each page reload for fair exposure
- Fetches pool of 15+ VIP and 15+ Premium, randomly selects 8

### Elanlar Section

- Shows **ALL listings** (VIP, Premium, Highlight, Regular) mixed
- **No promotion priority** — sorted by user preference only
- **Excludes VIP section listings** to prevent duplicates (via `excludeListingIds`)

### Recently Promoted Filter

The Elanlar section filters promoted listings to those promoted within the last 30 days:
- Promoted within 30 days → SHOW
- Promoted > 30 days ago (even if still active) → HIDE
- Regular (non-promoted) listings → SHOW (no time restriction)

---

## 8. Homepage Sections

### Without Filters (Homepage `/`)

```
┌─────────────────────────────────────────┐
│  Residential Complexes Section          │  ← Active complexes with listings
├─────────────────────────────────────────┤
│  Agency Listings Section                │  ← Listings from active agencies
├─────────────────────────────────────────┤
│  VIP Elanlar                            │  ← VIP + Premium mixed (~8 items)
│  (randomized per reload)                │
│  → "Daha çox" link                      │
└─────────────────────────────────────────┘
```

### With Filters Applied

```
┌─────────────────────────────────────────┐
│  VIP Elanlar                            │  ← VIP + Premium filtered by criteria
├─────────────────────────────────────────┤
│  Elanlar (3450)                         │  ← ALL listings with sort options
│  Sort: [Tarixə görə ▼]                 │
│                                         │
│  Contains: VIP, Premium, Highlight,     │
│  Regular — ALL mixed together           │
│  No promotion priority sorting          │
└─────────────────────────────────────────┘
```

### Duplicate Prevention

1. VIP section fetches ~8 listings → stores IDs in `VIPSectionContext`
2. Elanlar section reads those IDs → passes as `excludeListingIds`
3. No listing appears in both sections

---

## 9. Listing Expiration

### Default Expiration

Listings expire **30 days** after publishing:
- `expiresAt = publishedAt + 30 days`
- Status changes: `PUBLISHED → EXPIRED`

### Expiration Cron

```
ListingExpirationService.expireListings() — every 5 minutes
  ├─ Find: status = PUBLISHED, expiresAt < now
  ├─ For each: status = EXPIRED
  └─ Send notification to owner
```

### Re-publishing Expired Listings

Users can re-publish expired listings by:
1. **Re-promoting**: automatically sets status back to PUBLISHED (+30 days)
2. **Manual re-publish**: user clicks re-publish in cabinet (free, resets expiresAt)

---

## 10. Content Moderation

### Validation Services

| Service | File | Purpose |
|---------|------|---------|
| `ListingValidationService` | `listing-validation.service.ts` | Required fields, price ranges, area validation |
| `DuplicateDetectionService` | `duplicate-detection.service.ts` | Detect similar/duplicate listings |
| `ImageValidationService` | `image-validation.service.ts` | Image count, size, format checks |
| `TextModerationService` | `text-moderation.service.ts` | Text content analysis |
| `ProfanityDetectionService` | `profanity-detection.service.ts` | Azerbaijani profanity filter |

### Admin Review

- Admin approves/rejects via `PATCH /admin/listings/:id/approve` or `/reject`
- Rejection requires a `reason` string sent to the user via email
- After rejection, listing can be edited and resubmitted

---

## 11. Caching

### Redis Cache (5-minute TTL)

| Endpoint | Cache Key Pattern | TTL |
|----------|------------------|:---:|
| `GET /listings` | `cache:GET:/api/v1/listings?...` | 5 min |
| `GET /listings/featured` | `cache:GET:/api/v1/listings/featured?...` | 5 min |
| `GET /listings/vip` | `cache:GET:/api/v1/listings/vip?...` | 5 min |
| `GET /listings/premium` | `cache:GET:/api/v1/listings/premium?...` | 5 min |
| `GET /listings/:id` | `cache:GET:/api/v1/listings/:id` | 3 min |

### Cache Invalidation

After promotion purchase, scheduling, or expiration:
- Pattern-based deletion: `cache:GET:*/listings/featured*`, `*/vip*`, `*/premium*`
- Triggered by promotion service on every status change

---

## 12. API Endpoints

### Public (No Auth)

| Method | Path | Cache | Description |
|--------|------|:-----:|-------------|
| GET | `/api/v1/listings` | 5 min | Search/filter listings (paginated) |
| GET | `/api/v1/listings/featured` | 5 min | All promoted listings |
| GET | `/api/v1/listings/vip` | 5 min | VIP listings |
| GET | `/api/v1/listings/premium` | 5 min | Premium listings |
| GET | `/api/v1/listings/:id` | 3 min | Single listing detail |
| GET | `/api/v1/listings/listing-pricing` | — | Listing creation prices |

### Authenticated

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/listings` | Create new listing (draft) |
| PUT | `/api/v1/listings/:id` | Update listing |
| DELETE | `/api/v1/listings/:id` | Delete listing (owner only) |
| POST | `/api/v1/listings/:id/submit` | Submit for review |
| POST | `/api/v1/listings/:id/publish` | Publish approved listing |
| POST | `/api/v1/listings/:id/promote` | Promote listing |
| POST | `/api/v1/listings/:id/renew` | Renew expired promotion |
| GET | `/api/v1/listings/:id/promotions/pricing` | Promotion prices with discount |
| GET | `/api/v1/listings/my` | My listings (all statuses) |
| GET | `/api/v1/listings/expiring-soon` | Listings expiring soon |
| GET | `/api/v1/listings/payment-check` | Check if payment required |
| POST | `/api/v1/listings/:id/pay` | Pay for PAYMENT_PENDING listing |
| GET | `/api/v1/listings/payment-stats` | Listing payment stats |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/v1/admin/listings` | List all listings (filtered) |
| PATCH | `/api/v1/admin/listings/:id/approve` | Approve listing |
| PATCH | `/api/v1/admin/listings/:id/reject` | Reject listing (reason required) |
| PATCH | `/api/v1/admin/listings/:id/status` | Change listing status |
| DELETE | `/api/v1/admin/listings/:id` | Delete listing |

---

*Last Updated: February 2026*
