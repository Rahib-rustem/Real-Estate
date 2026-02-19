# API: Promotions System

## Overview

Three promotion tiers boost listing visibility on homepage and search results.

**Files:** `listings/services/promotion.service.ts`, `promotion-pricing/promotion-pricing.service.ts`, `admin/services/promotions-admin.service.ts`

## Promotion Types

| Type | DB Value | Price | Duration | Display |
|------|----------|:-----:|:--------:|---------|
| VIP | `top_placement` | 7 AZN | 7 days | Pinned to top, crown icon |
| Premium | `featured` | 5 AZN | 7 days | In VIP Elanlar section, diamond icon |
| Highlight | `highlight` | 3 AZN | 7 days | Special background on card |

## Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/listings/:id/promote` | Yes | Promote listing |
| POST | `/api/listings/:id/renew` | Yes | Renew expired promotion |
| GET | `/api/listings/:id/promotions/pricing` | Yes | Get prices with package discount |
| GET | `/api/promotions/my` | Yes | My active promotions |

### Admin Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/promotions/gift` | Gift free promotion |
| PATCH | `/api/admin/promotions/:id/extend` | Extend duration |
| PATCH | `/api/admin/promotions/:id/deactivate` | Deactivate |
| POST | `/api/admin/promotions/:id/refund` | Full/partial refund |
| PUT | `/api/admin/promotions/pricing` | Update pricing |
| GET | `/api/admin/promotions/stats` | Promotion statistics |

## Payment Flow

```
POST /listings/:id/promote { type, paymentMethod }

1. If paymentMethod === 'personal_balance':
   → Deduct from personal account → create promotion
2. Else try service balance (agency/complex):
   → Check entity's service balance → deduct → create promotion
3. Else fall back to external payment:
   → Create payment intent → redirect to Kapital Bank
```

## Pricing & Discounts

- Prices stored in `PromotionPricing` entity (admin-configurable)
- Cached 5 min in memory, admin update invalidates cache
- Package holders get discount: BASIC 0%, SILVER 10%, GOLD 15%, PLATINUM 20%
- `finalPrice = basePrice × (1 - discount/100)`

## Promotion Lifecycle

```
SCHEDULED → ACTIVE      (cron: every 5 min, when startAt reached)
ACTIVE → EXPIRED        (cron: every 5 min, when endAt passed)
ACTIVE → INACTIVE       (admin deactivates)
EXPIRED → ACTIVE        (auto-renewal or manual renew)
```

## Auto-Renewal

```
CRON: autoRenewPromotions() — every 5 minutes

Finds: status=EXPIRED, autoRenew=true, ended within 1 hour, not already failed

1. Try service balance → create new promotion
2. If failed → try personal balance
3. Success → copy autoRenew, increment renewalCount, email
4. Both failed → set autoRenewFailedAt, send failure email
   (user must toggle autoRenew off/on to retry)
```

## Re-Promotion of Expired Listings

When promoting a listing with `status=EXPIRED`:
1. Auto-republish: set `status=PUBLISHED`, reset `publishedAt`/`expiresAt` (+30 days)
2. Create the promotion
3. Invalidate homepage cache

## Cache Invalidation

After every successful promotion:
- Redis pattern-based deletion: `cache:GET:*/listings/featured*`, `*/vip*`, `*/premium*`
- In-memory fallback for dev environments

## Status: COMPLETE

- 3 promotion types ✅
- Service balance payment ✅
- Personal balance payment ✅
- External payment (Kapital Bank) ✅
- Package discounts ✅
- Auto-renewal with retry logic ✅
- Scheduling (future start date) ✅
- Admin operations (gift, extend, refund, deactivate) ✅
- Cache invalidation ✅
- Re-promotion of expired listings ✅
