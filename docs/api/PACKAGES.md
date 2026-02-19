# API: Packages & Balance System

## Overview

Packages provide service balance (promotional credits), listing quota, and promotion discounts. Three balance types: personal account, service balance, listing balance.

**Files:** `packages/user-package.service.ts`, `packages/balance.service.ts`, `packages/personal-account.service.ts`, `packages/packages.service.ts`

## Endpoints

### Personal Account

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/personal-account` | Yes | Get balance |
| POST | `/api/personal-account/top-up` | Yes | Top-up (creates payment intent) |
| GET | `/api/personal-account/transactions` | Yes | Transaction history |
| POST | `/api/personal-account/payment-callback` | No | Payment gateway callback |

### Packages

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/packages` | No | List available packages |
| GET | `/api/packages/:id` | No | Package details |
| POST | `/api/packages/purchase` | Yes | Purchase package |
| POST | `/api/packages/upgrade` | Yes | Upgrade active package |
| PATCH | `/api/packages/:id/auto-renew` | Yes | Toggle auto-renewal |
| GET | `/api/packages/my` | Yes | My packages |

### Balance

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/packages/balance/service` | Yes | Get service balance |
| POST | `/api/packages/balance/service/top-up` | Yes | Top up service from personal |
| GET | `/api/packages/balance/listing` | Yes | Get listing balance (agency) |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/admin/personal-account/:userId/top-up` | Admin top-up |
| POST | `/api/admin/personal-account/:userId/refund` | Issue refund |
| PATCH | `/api/admin/balance/service/adjust` | Adjust service balance |
| PATCH | `/api/admin/balance/listing/adjust` | Adjust listing balance |
| GET | `/api/admin/packages` | CRUD packages |

## Three Balance Types

| Balance | Owner | Key | Used For |
|---------|-------|-----|----------|
| **Personal Account** | User | `userId` | Top-up, packages, listings, promotions (fallback) |
| **Service Balance** | User + Entity | `(userId, entityType, entityId)` | Promotions only |
| **Listing Balance** | Agency only | `agencyId` | Listing publish quota |

## Package Tiers

| Tier | Price Range | Discount | Service Balance | Listing Quota |
|------|:-----------:|:--------:|:---------------:|:------------:|
| TRIAL | Free | 0% | 0 | 15 agency / 20 complex |
| BASIC | Low | 0% | Low | Low |
| SILVER | Medium | 10% | Medium | Medium |
| GOLD | High | 15% | High | High |
| PLATINUM | Highest | 20% | Highest | Highest |

## Purchase Flow

```
POST /packages/purchase { packageId, entityId, durationDays? }

1. Validate: package exists, type matches, user has access
2. Scale: multiplier = durationDays / 30
3. Deduct from personal account
4. Create UserPackage (PENDING)
5. Activate immediately if entity is published
6. Initialize service balance + listing balance (agency)
```

## Safety Guarantees

- Pessimistic locking on ALL balance operations
- CHECK constraint: `personal_accounts.balance >= 0` at DB level
- Atomic cross-service transactions via EntityManager
- Idempotent completion (double-payment prevention)
- Auto-renewal with failure tracking

## Status: COMPLETE

- Package purchase with scaling ✅
- Package upgrade with pro-rata credit ✅
- Package stacking (queue) ✅
- Auto-renewal ✅
- Personal account top-up via gateway ✅
- Service balance top-up from personal ✅
- Listing balance (agency) ✅
- Admin balance adjustments ✅
- Pessimistic locking ✅
- DB CHECK constraints ✅
