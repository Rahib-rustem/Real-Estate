# API: Promotions System

> Complete documentation for the three-tier promotion system: creation, payment resolution, scheduling, auto-renewal, bulk purchase, analytics, and admin operations.

**Source Files:**
- `listings/services/promotion.service.ts` (1463 lines) — Core promotion logic
- `promotion-pricing/promotion-pricing.service.ts` — Admin-configurable pricing with 5-min cache
- `admin/services/promotions-admin.service.ts` — Admin operations (gift, extend, refund, etc.)

---

## Table of Contents

1. [Promotion Types](#1-promotion-types)
2. [Pricing & Discounts](#2-pricing--discounts)
3. [Payment Resolution](#3-payment-resolution)
4. [Promotion Creation Flow](#4-promotion-creation-flow)
5. [Scheduled Promotions](#5-scheduled-promotions)
6. [Auto-Renewal](#6-auto-renewal)
7. [Bulk Purchase](#7-bulk-purchase)
8. [Promotion Lifecycle & Status](#8-promotion-lifecycle--status)
9. [Re-Promotion of Expired Listings](#9-re-promotion-of-expired-listings)
10. [Impression & Click Tracking](#10-impression--click-tracking)
11. [Analytics](#11-analytics)
12. [Admin Operations](#12-admin-operations)
13. [Cron Jobs](#13-cron-jobs)
14. [API Endpoints](#14-api-endpoints)

---

## 1. Promotion Types

**IMPORTANT**: Internal enum values differ from user-facing labels:

| User-Facing (AZ) | Enum Value | DB Value | Default Price | Duration | Display Effect |
|-------------------|-----------|----------|:------------:|:--------:|---------------|
| **VIP Elan** | `FEATURED` | `featured` | 5 AZN | 7 days | Premium badge, appears in "VIP Elanlar" section |
| **Premium Elan** | `TOP_PLACEMENT` | `top_placement` | 7 AZN | 7 days | Pinned to top of search results, crown icon |
| **İrəli çək** (Boost) | `HIGHLIGHT` | `highlight` | 3 AZN | 7 days | Special background on listing card |

**Display priority in search results:** TOP_PLACEMENT > FEATURED > HIGHLIGHT > Regular

### Promotion Status Values

| Status | Meaning |
|--------|---------|
| `SCHEDULED` | Payment collected, waiting for start date |
| `ACTIVE` | Currently live, boosting listing visibility |
| `EXPIRED` | Duration ended naturally |
| `INACTIVE` | Deactivated by user or admin |

---

## 2. Pricing & Discounts

### Admin-Configurable Pricing

Prices stored in `PromotionPricing` entity (database). Admin can update via API. **5-minute in-memory cache** prevents excessive DB queries.

```
getPricing(type) → { price, durationDays, nameAz, ... }
getAllPricing() → all three types
```

### Package Discounts

Users with active packages get promotion discounts based on package tier:

| Package Tier | Discount |
|-------------|:--------:|
| TRIAL | 0% |
| BASIC | 0% |
| SILVER | 10% |
| GOLD | 15% |
| PLATINUM | 20% |

**Formula:** `finalPrice = basePrice × (1 - discount / 100)`, rounded to 2 decimals.

### Price Calculation Flow

```
calculatePromotionPrice(userId, listingId, promotionType)
  │
  ├─ 1. Get base price from PromotionPricing
  │
  ├─ 2. Determine entity context from listing:
  │   ├─ Listing has residentialComplex → entityType = RESIDENTIAL_COMPLEX
  │   ├─ Listing ownerType = 'agent' + AgencyMember exists → entityType = AGENCY
  │   ├─ Listing ownerType = 'agent' + no AgencyMember → entityType = INDIVIDUAL_AGENT
  │   └─ Regular user → no entity, no discount
  │
  ├─ 3. Get package discount for entity
  │   └─ userPackageService.getPackageDiscount(userId, entityType, entityId)
  │
  └─ Return { basePrice, discount, finalPrice }
```

---

## 3. Payment Resolution

### Entity Resolution

`resolvePromotionPayment()` determines WHO pays and at WHAT price:

```
resolvePromotionPayment(userId, listingId, type)
  │
  ├─ Get listing with residentialComplex relation
  │
  ├─ Determine entity:
  │   ├─ listing.residentialComplex exists
  │   │   → entityType = RESIDENTIAL_COMPLEX, entityId = complex.id
  │   ├─ listing.ownerType === 'agent'
  │   │   ├─ AgencyMember lookup by userId
  │   │   │   ├─ Found → entityType = AGENCY, entityId = member.agencyId
  │   │   │   └─ Not found → entityType = INDIVIDUAL_AGENT, entityId = userId
  │   └─ else → entityType = null (no entity context)
  │
  ├─ Get package discount (if entity found)
  │
  └─ Return { finalPrice, entityType, entityId }
```

### Payment Method Priority

Three payment methods, tried in order:

#### 1. Service Balance (default for agencies/complexes)

```
tryPromoteWithServiceBalance(userId, listingId, type)
  ├─ Resolve entity + discounted price
  ├─ If no entity context → return null
  ├─ Check: serviceBalance.balance >= finalPrice
  │   ├─ Yes → createPromotion() (which deducts from service balance)
  │   └─ No → return null (try next method)
```

#### 2. Personal Account Balance (default for individuals, fallback for agencies)

```
tryPromoteWithPersonalBalance(userId, listingId, type)
  ├─ Calculate finalPrice with discount
  ├─ Check: personalAccount.balance >= finalPrice
  │   ├─ Yes → deduct from personal account → createPromotion(paymentRef=txId)
  │   └─ No → throw "Şəxsi hesab balansı kifayət etmir"
```

#### 3. External Payment (Kapital Bank)

When both balances are insufficient, the frontend redirects to Kapital Bank payment page. After successful payment, `createScheduledPromotionFromPayment()` is called with the payment reference.

---

## 4. Promotion Creation Flow

```
createPromotion(userId, listingId, type, paymentRef?)
  │
  ├─ 1. VERIFY LISTING OWNERSHIP
  │   └─ listing.ownerId must equal userId
  │
  ├─ 2. HANDLE EXPIRED LISTINGS
  │   ├─ If listing.status === EXPIRED:
  │   │   ├─ Auto-republish: status = PUBLISHED
  │   │   ├─ Reset publishedAt = now
  │   │   ├─ Reset expiresAt = now + 30 days
  │   │   └─ Log "Auto-republished expired listing"
  │   ├─ If listing.status === PUBLISHED → proceed
  │   └─ Otherwise → throw "Yalnız dərc edilmiş və ya müddəti bitmiş elanlar promosiya edilə bilər"
  │
  ├─ 3. CHECK EXISTING ACTIVE PROMOTION
  │   └─ If same listingId + type + ACTIVE + endAt > now → throw "Bu elanın artıq bu növ aktiv promosyonu var"
  │
  ├─ 4. GET PRICING
  │   └─ promotionPricingService.getPricing(type) → { price, durationDays }
  │
  ├─ 5. RESOLVE PAYMENT & DEDUCT
  │   ├─ resolvePromotionPayment() → { finalPrice, entityType, entityId }
  │   ├─ If NO paymentRef AND has entity context:
  │   │   └─ balanceService.deductServiceBalance(userId, entityType, entityId, finalPrice)
  │   └─ If paymentRef → skip (already paid via personal account or external)
  │
  ├─ 6. CREATE PROMOTION
  │   └─ Save: { listingId, type, startAt: now, endAt: now + durationDays,
  │       status: ACTIVE, paymentRef, meta: { budget: finalPrice, impressions: 0, clicks: 0 } }
  │
  └─ 7. SEND EMAIL
      └─ sendPromotionPurchasedNotification(email, listingTitle, pricingName, finalPrice, startAt, endAt)
```

---

## 5. Scheduled Promotions

### Create Scheduled Promotion (Balance Payment)

```
createScheduledPromotion(userId, listingId, type, scheduledStartDate, paymentMethod?)
  │
  ├─ Validate: scheduledStartDate > now
  ├─ Verify listing ownership
  ├─ Check no conflicting ACTIVE or SCHEDULED promotion of same type
  │
  ├─ Calculate dates: endAt = scheduledStartDate + durationDays
  │
  └─ ATOMIC TRANSACTION:
      ├─ If paymentMethod === 'personal_balance':
      │   └─ personalAccountService.deduct(userId, finalPrice, "Promosiya planlaşdırıldı: {name}")
      ├─ Else (service_balance):
      │   └─ balanceService.deductServiceBalance(userId, entityType, entityId, finalPrice)
      │
      └─ Save promotion: status = SCHEDULED, meta.scheduledAt = now
```

### Create Scheduled Promotion (External Payment)

```
createScheduledPromotionFromPayment(userId, listingId, type, scheduledStartDate, paymentRef)
  ├─ Same validations as above
  ├─ No balance deduction (payment already made externally)
  └─ Save promotion: status = SCHEDULED, paymentRef = ref
```

### Cancel Scheduled Promotion

```
cancelScheduledPromotion(userId, promotionId)
  ├─ Verify ownership (listing.ownerId === userId)
  ├─ Must be SCHEDULED status
  │
  ├─ REFUND:
  │   ├─ If paid via service balance (no paymentRef):
  │   │   └─ addServiceBalance(userId, entityType, entityId, budget)
  │   └─ If paid via personal balance/external: no auto-refund (manual admin process)
  │
  └─ Set status = INACTIVE, meta.cancelledAt, meta.cancelledBy
```

---

## 6. Auto-Renewal

### Cron Job (every 5 minutes)

```
autoRenewPromotions()
  │
  ├─ FIND candidates:
  │   ├─ status = EXPIRED
  │   ├─ autoRenew = true
  │   ├─ endAt within last 1 hour (not too old)
  │   └─ autoRenewFailedAt IS NULL (haven't already tried and failed)
  │
  └─ For each candidate:
      │
      ├─ 1. Try service balance:
      │   └─ tryPromoteWithServiceBalance(userId, listingId, type)
      │
      ├─ 2. If null → try personal balance:
      │   └─ tryPromoteWithPersonalBalance(userId, listingId, type)
      │
      ├─ 3. SUCCESS:
      │   ├─ Copy autoRenew = true to new promotion
      │   ├─ Increment meta.renewalCount
      │   ├─ Set meta.renewedAt
      │   └─ Send success email: "Premium xidmətiniz avtomatik yeniləndi"
      │
      └─ 4. BOTH FAILED:
          ├─ Set autoRenewFailedAt = now (prevents retry)
          └─ Send failure email: "Premium xidmət avtomatik yenilənə bilmədi"
              with "Balansı artır" CTA button
```

### Important: Retry Behavior

Once `autoRenewFailedAt` is set, the cron will NOT retry. User must:
1. Toggle auto-renew OFF then ON again (clears `autoRenewFailedAt`)
2. Or manually renew the promotion

### Toggle Auto-Renewal

```
toggleAutoRenewal(userId, promotionId, autoRenew)
  ├─ Verify ownership (listing.ownerId === userId)
  ├─ Must be ACTIVE status
  ├─ Set autoRenew flag
  ├─ If enabling → clear autoRenewFailedAt
  └─ Save
```

---

## 7. Bulk Purchase

### Purchase Multiple Promotions at Once

```
bulkPurchasePromotions(userId, items[], paymentSource)
  │
  ├─ items: Array<{ listingId, type }>
  ├─ paymentSource: 'service_balance' | 'personal_balance'
  │
  ├─ For each item:
  │   ├─ Validate listing exists + ownership
  │   ├─ Check no existing active promotion of same type
  │   │
  │   ├─ If service_balance:
  │   │   └─ tryPromoteWithServiceBalance() → null = insufficient
  │   ├─ If personal_balance:
  │   │   └─ tryPromoteWithPersonalBalance() → throws if insufficient
  │   │
  │   ├─ Success → add to successful[]
  │   └─ Failure → add to failed[] with error message
  │
  └─ Return { successful: Promotion[], failed: [{ listingId, type, error }] }
```

### Calculate Bulk Price

```
calculateBulkPromotionPrice(userId, items[])
  ├─ For each item: calculatePromotionPrice()
  └─ Return {
       items: [{ listingId, type, basePrice, discount, finalPrice }],
       totalBasePrice, totalDiscount, totalFinalPrice
     }
```

---

## 8. Promotion Lifecycle & Status

### Status Transitions

```
                        ┌─────────────────┐
                        │    SCHEDULED     │
                        └────────┬────────┘
                                 │ cron: startAt reached
                                 ▼
┌─────────────┐       ┌─────────────────┐       ┌─────────────┐
│  (created)  │ ───→  │     ACTIVE      │ ───→  │   EXPIRED   │
└─────────────┘       └────────┬────────┘       └──────┬──────┘
                               │                        │
                               │ user/admin deactivate  │ autoRenew
                               ▼                        ▼
                        ┌─────────────────┐      ┌─────────────┐
                        │    INACTIVE     │      │   ACTIVE    │ (new)
                        └─────────────────┘      └─────────────┘
```

### Key Queries

| Query | Method | Filter |
|-------|--------|--------|
| Active promotions for listing | `getActivePromotions(listingId)` | status=ACTIVE, startAt<now, endAt>now |
| All promotions for listing | `getPromotions(listingId)` | All statuses |
| User's promotions | `getUserPromotions(userId, status?)` | Via listing ownership |
| User's scheduled | `getScheduledPromotions(userId)` | status=SCHEDULED |
| Check if promoted | `hasActivePromotion(listingId)` | count > 0 |
| Get promoted listings | `getPromotedListings(type, limit)` | For homepage sections |

---

## 9. Re-Promotion of Expired Listings

When a user promotes a listing that has `status = EXPIRED`:

1. **Auto-republish**: `status = PUBLISHED`, new `publishedAt`, new `expiresAt` (+30 days)
2. **Create promotion** normally
3. Homepage cache invalidated automatically

Only `PUBLISHED` and `EXPIRED` listings can be promoted. Any other status is rejected with:
- "Yalnız dərc edilmiş və ya müddəti bitmiş elanlar promosiya edilə bilər"

---

## 10. Impression & Click Tracking

### Atomic JSONB Updates

Impressions and clicks are tracked via atomic PostgreSQL JSONB updates to prevent race conditions:

```sql
-- incrementImpressions(promotionId)
UPDATE promotions
SET meta = jsonb_set(
  COALESCE(meta, '{}'),
  '{impressions}',
  (COALESCE((meta->>'impressions')::int, 0) + 1)::text::jsonb
)
WHERE id = :id

-- incrementClicks(promotionId)
UPDATE promotions
SET meta = jsonb_set(
  COALESCE(meta, '{}'),
  '{clicks}',
  (COALESCE((meta->>'clicks')::int, 0) + 1)::text::jsonb
)
WHERE id = :id
```

### Promotion Meta Fields

```typescript
meta: {
  budget: number;        // Price paid for this promotion
  impressions: number;   // How many times the listing was shown
  clicks: number;        // How many times the listing was clicked
  scheduledAt?: string;  // ISO date when scheduled
  activatedAt?: string;  // ISO date when activated (for scheduled)
  cancelledAt?: string;  // ISO date when cancelled
  cancelledBy?: string;  // UserId who cancelled
  renewedAt?: string;    // ISO date of last auto-renewal
  renewalCount?: number; // How many times auto-renewed
  lastExpiryNotificationSent?: string; // YYYY-MM-DD to prevent duplicate daily emails
}
```

---

## 11. Analytics

### User Promotion Analytics

```
getUserPromotionAnalytics(userId) → {
  totalPromotions: number,
  activePromotions: number,
  expiredPromotions: number,
  totalSpent: number,          // Sum of all meta.budget
  totalImpressions: number,
  totalClicks: number,
  averageCTR: number,          // (clicks / impressions × 100)
  byType: {
    [type]: { count, impressions, clicks, spent }
  },
  recentPerformance: [         // Last 7 days
    { date: 'YYYY-MM-DD', impressions, clicks }
  ]
}
```

### Spending Tracking

```
getUserPromotionSpending(userId)
  ├─ Find all user's listings
  ├─ Find all non-expired promotions for those listings
  └─ Sum meta.budget across all promotions
```

---

## 12. Admin Operations

| Operation | Description | Notes |
|-----------|-------------|-------|
| **Gift** | Create free promotion | No payment, audit trail |
| **Extend** | Add days to active/expired promotion | Can reactivate expired |
| **Deactivate** | Set status to INACTIVE | Immediate |
| **Refund** | Credit back to service balance | Full or partial amount |
| **Renew** | Create new promotion (same type) for expired | Same as createPromotion |
| **Bulk deactivate** | Mass deactivate promotions | Admin batch operation |
| **Update pricing** | Change promotion prices | Invalidates 5-min cache |

---

## 13. Cron Jobs

| Schedule | Method | Purpose |
|----------|--------|---------|
| Every minute | `activateScheduledPromotions()` | Activate SCHEDULED promotions when startAt reached |
| Every 5 min | `expirePromotions()` | Expire ACTIVE promotions past endAt, send expiry emails |
| Every 5 min | `autoRenewPromotions()` | Auto-renew expired promotions (1h window) |
| Daily 9 AM | `sendExpiryNotifications()` | Send 2-day expiry warnings (prevents duplicates via meta) |

### Activation Cron Detail

```
activateScheduledPromotions() — every minute
  ├─ Find: status = SCHEDULED, startAt < now
  ├─ For each: set status = ACTIVE, meta.activatedAt = now
  └─ Log count activated
```

### Expiration Cron Detail

```
expirePromotions() — every 5 minutes
  ├─ Find: status = ACTIVE, endAt < now
  │   (with relations: listing, listing.owner)
  ├─ For each:
  │   ├─ Set status = EXPIRED
  │   └─ Send sendPromotionExpiredNotification(listingId, promotionTypeAz)
  └─ Log count expired
```

### Expiry Warning Detail

```
sendExpiryNotifications() — daily 9 AM
  ├─ Find: status = ACTIVE, endAt within next 2 days
  ├─ For each:
  │   ├─ Check meta.lastExpiryNotificationSent !== today (prevent duplicates)
  │   ├─ Calculate daysRemaining
  │   ├─ Send email: "Premium xidmətin müddəti bitir — {N} gün qalıb"
  │   │   with listing title, promotion type, end date, CTA button
  │   └─ Update meta.lastExpiryNotificationSent = today
```

---

## 14. API Endpoints

### User Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/v1/listings/:id/promote` | Yes | Promote listing (service or personal balance) |
| POST | `/api/v1/listings/:id/promote/schedule` | Yes | Schedule future promotion |
| DELETE | `/api/v1/listings/:id/promote/schedule/:promotionId` | Yes | Cancel scheduled promotion |
| POST | `/api/v1/listings/:id/renew` | Yes | Renew expired promotion |
| GET | `/api/v1/listings/:id/promotions/pricing` | Yes | Get prices with package discount |
| GET | `/api/v1/promotions/my` | Yes | My active promotions |
| GET | `/api/v1/promotions/scheduled` | Yes | My scheduled promotions |
| PATCH | `/api/v1/promotions/:id/auto-renew` | Yes | Toggle auto-renewal |
| GET | `/api/v1/promotions/analytics` | Yes | Promotion analytics dashboard |
| POST | `/api/v1/promotions/bulk` | Yes | Bulk purchase promotions |
| POST | `/api/v1/promotions/bulk/calculate` | Yes | Calculate bulk purchase price |

### Admin Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/admin/promotions/gift` | Gift free promotion |
| PATCH | `/api/v1/admin/promotions/:id/extend` | Extend duration |
| PATCH | `/api/v1/admin/promotions/:id/deactivate` | Deactivate promotion |
| POST | `/api/v1/admin/promotions/:id/refund` | Full/partial refund to service balance |
| POST | `/api/v1/admin/promotions/bulk-deactivate` | Bulk deactivate |
| PUT | `/api/v1/admin/promotions/pricing` | Update promotion pricing |
| GET | `/api/v1/admin/promotions/pricing` | Get current pricing |
| GET | `/api/v1/admin/promotions/stats` | Platform-wide promotion statistics |

### Public Endpoints

| Method | Path | Cache | Description |
|--------|------|:-----:|-------------|
| GET | `/api/v1/listings/featured` | 5 min | All promoted listings (VIP + Premium + Highlight) |
| GET | `/api/v1/listings/vip` | 5 min | VIP (TOP_PLACEMENT) listings |
| GET | `/api/v1/listings/premium` | 5 min | Premium (FEATURED) listings |

---

*Last Updated: February 2026*
