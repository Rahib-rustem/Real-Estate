# apartments.az — Business Flows & System Architecture

> **Single source of truth** for all business logic: balances, packages, promotions, trials, business applications, listing display, and filtering.

---

## Table of Contents

1. [Business Application Lifecycle](#1-business-application-lifecycle)
2. [Trial System](#2-trial-system)
3. [Balance Architecture](#3-balance-architecture)
4. [Packages System](#4-packages-system)
5. [Promotions System](#5-promotions-system)
6. [Listing Creation & Payment](#6-listing-creation--payment)
7. [Listing Display & Filtering](#7-listing-display--filtering)
8. [Homepage Sections](#8-homepage-sections)
9. [Cron Jobs](#9-cron-jobs)
10. [Revenue & KPI Metrics](#10-revenue--kpi-metrics)

---

## 1. Business Application Lifecycle

### Overview

Users apply to become **agencies**, **residential complexes**, or **individual agents**. Admin reviews and approves/rejects. On approval, entities are created and users can publish brand pages.

### Status Flow

```
PENDING ─── admin approves ──→ APPROVED
   │
   └─── admin rejects ──→ REJECTED (reason required)
```

- Cannot: REJECTED → APPROVED (must submit new application)
- Cannot: APPROVED → REJECTED

### Step-by-Step Flow

#### Step 1: User Submits Application
```
POST /business/apply
  ├─ Validate: email, serviceType, companyName (if not individual)
  ├─ Check: no existing PENDING application for this user
  ├─ Create BusinessApplication (status: PENDING)
  └─ Send in-app notification
```

#### Step 2: Admin Reviews

| Action | Endpoint | Result |
|--------|----------|--------|
| **Approve** | `PATCH /admin/business-applications/:id/approve` | Creates entity (DRAFT), sets userType='agent', sends email |
| **Reject** | `PATCH /admin/business-applications/:id/reject` | Requires reason, sends email with rejection reason |
| **Send Note** | `PATCH /admin/business-applications/:id/note` | For PENDING only, sends email with note |
| **Link to Existing** | `POST /admin/business-applications/:id/link-entity` | Links user to existing agency/complex |

**On Approve — Entity Creation:**
- AGENCY → Create Agency (DRAFT) + AgencyMember record
- RESIDENTIAL_COMPLEX → Create ResidentialComplex (DRAFT)
- INDIVIDUAL_AGENT → No entity, link to userId directly

#### Step 3: User Publishes Entity Page

```
PATCH /business/my-agency/publish (or /my-complex/publish)

PRE-CHECKS (in order):
  1. Has active package? → canPublish = true
  2. Has positive service balance? → canPublish = true
  3. Neither? → Check trial via ensureTrialOnPublish()
     ├─ Trial active → canPublish = true
     ├─ Trial expired → throw "Trial expired, buy package"
     └─ Trial disabled → throw "Buy package"

PUBLISH:
  4. Set entityStatus = ACTIVE, isActive = true
  5. Activate any pending packages for this entity
  6. Send notification
```

### Entity Status Values

| Status | Meaning |
|--------|---------|
| DRAFT | Created by admin, not yet linked |
| PENDING_REVIEW | Linked to user, waiting for publish |
| ACTIVE | Published, visible on site |
| INACTIVE | Unpublished or trial expired |
| SUSPENDED | Admin action |

### Individual Agent Differences

- No entity creation (no Agency, no ResidentialComplex)
- No brand page to publish
- `entityId = userId` (linked to user directly)
- Not eligible for trial
- Uses `IndividualAgentListingBalance` instead of `ListingBalance`
- No service balance

**Files:** `business-applications.service.ts`, `business-applications.controller.ts`, `business-applications-admin.controller.ts`

---

## 2. Trial System

### Overview

New agencies and residential complexes get a **free 10-day trial** when they first publish their brand page. During trial, they can create listings without purchasing a package. After trial expires, a **3-day grace period** gives time to buy a package.

### Configuration (Admin-configurable via AdminSettings)

| Setting | Default |
|---------|---------|
| Trial enabled | `true` |
| Duration | 10 days |
| Agency listing quota | 15 |
| Complex listing quota | 20 |

### Trial Fields on Entity (Agency / ResidentialComplex)

| Field | Type | Description |
|-------|------|-------------|
| trialStartAt | TIMESTAMPTZ | When trial began |
| trialEndAt | TIMESTAMPTZ | When trial ends |
| trialListingQuota | INT | Total listings allowed |
| trialListingUsed | INT | Listings consumed (never decreases) |
| trialIsActive | BOOLEAN | Currently running |
| trialGracePeriodEndAt | TIMESTAMPTZ | When grace period ends |

### Trial Lifecycle

```
Day 0:  User publishes brand page → trial starts
        ├─ trialStartAt = now
        ├─ trialEndAt = now + 10 days
        ├─ trialListingQuota = 15 (agency) or 20 (complex)
        ├─ trialIsActive = true
        └─ Send "Trial started" email

Day 7:  Send "Trial expiring in 3 days" email
Day 9:  Send "Trial expiring tomorrow" email

Day 10: Trial expires (cron: expireBusinessTrials, hourly)
        ├─ trialIsActive = false
        ├─ trialGracePeriodEndAt = now + 3 days
        ├─ Send "Trial expired, grace period started" email
        └─ Entity stays ACTIVE (page still visible)

Day 10-13: GRACE PERIOD
        ├─ Page still visible to public
        ├─ New listing creation BLOCKED
        ├─ Existing listings still visible
        └─ User has 3 days to buy a package

Day 13: Grace period expires (cron: expireBusinessTrials, hourly)
        ├─ Has active PAID package? → Clear grace period, stay ACTIVE
        └─ No package? → entityStatus = INACTIVE, page unpublished
```

### Grace Period States

| Phase | trialIsActive | Grace End | Status | New Listings |
|-------|:------------:|:---------:|:------:|:----------:|
| Trial active | true | null | ACTIVE | Allowed (up to quota) |
| Grace period | false | future | ACTIVE | Blocked |
| Grace expired + package | false | cleared | ACTIVE | Via package |
| Grace expired + no package | false | cleared | INACTIVE | None |

---

## 3. Balance Architecture

### Three Balance Types

| Balance | Owner | Purpose | Created When |
|---------|-------|---------|-------------|
| **Personal Account** | User (Customer) | Top-up, packages, listings, promotions (fallback) | First use (`getOrCreateAccount`) |
| **Service Balance** | User + Entity (agency/complex) | Promotions only; topped up from personal or via packages | Package activation or first top-up |
| **Listing Balance** | Agency only | Listing publish quota | Agency package activation only |

### Personal Account

Every user has a wallet storing AZN balance.

**Top-Up Flow:**
```
User requests top-up (amount, paymentMethod)
  → createTopUpIntent() → PENDING transaction + PaymentProvider.createOrder()
  → User pays on gateway (Kapital Bank HPP)
  → Gateway redirects to /payment-callback
  → verifyAndCompletePayment() → check isPaid
  → completeTransaction() with pessimistic locks
  → Balance updated atomically
```

**Deduction:** Lock account → validate balance ≥ amount → create PURCHASE transaction → subtract balance

**Refund:** Lock account → create REFUND transaction → add to balance

**Safety Guarantees:**
- Double-completion prevention (idempotent `completeTransaction`)
- Negative balance prevention (CHECK constraint at DB level)
- Pessimistic locking on all write operations
- Atomic cross-service transactions via `deductWithManager(manager)`

### Service Balance

Promotional credits for agencies/residential complexes. Keyed by `(userId, entityType, entityId)`.

| Operation | When |
|-----------|------|
| Initialize | Package activation → `initializeServiceBalance()` (adds to existing or creates) |
| Deduct | Promotion purchase → `deductServiceBalance()` |
| Top-up | From personal account → `topUpServiceBalanceAtomic()` (both operations atomic) |
| Reset | Package expiry → set to 0 |
| Admin adjust | `adjustServiceBalance()` with audit trail |

### Listing Balance (Agency Only)

| Operation | When |
|-----------|------|
| Initialize | Agency package activation → `initializeListingBalance(agencyId, quota)` |
| Use quota | Listing publish → `useListingQuota(agencyId)` — increments `used` |
| Release quota | Listing rejected → `releaseListingQuota(agencyId)` — decrements `used` |
| Reset | Package expiry → set to 0 |

**Residential complexes have NO listing balance.** Complex listing quota is trial-only; after trial they use free listing or personal balance.

### Transfer Matrix

| From | To | How |
|------|----|-----|
| Personal → Service | `POST /packages/balance/service/top-up` (after agency/complex access check) |
| Personal → (consumed) | Package purchase, listing payment, promotion (personal_balance) |
| Service → (consumed) | Promotion purchase only |
| Admin → Personal | Admin top-up |
| Admin → Service/Listing | Admin balance adjustments |

**No reverse transfers:** Service → Personal and Listing → Personal do not exist.

---

## 4. Packages System

### Overview

Packages give entities (agencies, complexes, individual agents) service balance, listing quota, and promotion discounts. Five tiers: TRIAL, BASIC, SILVER, GOLD, PLATINUM.

### Package Template

| Field | Description |
|-------|-------------|
| type | RESIDENTIAL_COMPLEX, AGENCY, INDIVIDUAL_AGENT |
| tier | TRIAL, BASIC, SILVER, GOLD, PLATINUM |
| price | Base price for 30 days |
| durationDays | Default 30 |
| serviceBalance | Promotional credits included |
| listingBalance | Listing quota (agencies only) |
| discountPercent | Promotion discount (0, 10, 15, 20%) |

### Purchase Flow

```
POST /packages/purchase { packageId, entityId, durationDays? }

1. VALIDATE: Package exists, type matches entity, user has access
2. SCALE: durationDays ∈ [10, 30, 60, 90]
   ├─ multiplier = durationDays / 30
   ├─ scaledPrice = price × multiplier
   ├─ scaledServiceBalance = serviceBalance × multiplier
   └─ scaledListingBalance = listingBalance × multiplier
3. PAY: Deduct from personal account (if scaledPrice > 0)
4. STACK: If active package exists → new starts when old ends
5. CREATE: UserPackage (status: PENDING)
6. ACTIVATE: activatePackage() called immediately
   ├─ Set status = ACTIVE
   ├─ Initialize ServiceBalance (agency/complex)
   ├─ Initialize ListingBalance (agency only) or IndividualAgentListingBalance
   └─ Send emails
```

### Activation Conditions

Package activates when ALL true:
- Status is PENDING (not already ACTIVE/EXPIRED)
- `startDate` has passed
- **Entity page is published**: Agency `isActive === true`, Complex `status === 'active'`, Individual Agent always true

If entity not published → stays PENDING → bulk-activated on publish or by cron (every 5 min).

### Expiration Flow

```
CRON: expirePackages() — every 5 minutes

Find: status = ACTIVE AND endDate < now

For each:
  IF autoRenew = true:
    ├─ Try purchasePackage() with same params
    ├─ Success → mark old EXPIRED, send success email
    └─ Failure → set autoRenewFailedAt, send failure email, fall through

  NORMAL EXPIRATION:
    ├─ status = EXPIRED
    ├─ Reset service balance → 0
    ├─ Reset listing balance → 0
    └─ Save
```

### Package Upgrade

```
upgradePackage(userId, currentPackageId, newPackageId)

1. Current must be ACTIVE, new price > old price, same entity type
2. PRO-RATA CREDIT:
   ├─ daysRemaining / totalDays = percentRemaining
   ├─ creditAmount = percentRemaining × originalPrice / 100
   └─ upgradePrice = max(0, newPrice - creditAmount)
3. Deduct upgradePrice from personal account
4. Create new ACTIVE package, cancel old
5. Adjust service + listing balances
```

---

## 5. Promotions System

### Overview

Promotions boost listing visibility. Three tiers with different pricing and display effects.

### Promotion Types

| Type | DB Value | Default Price | Duration | Display Effect |
|------|----------|:------------:|:--------:|---------------|
| **VIP** | `top_placement` | 7 AZN | 7 days | Pinned to top of search results |
| **Premium** | `featured` | 5 AZN | 7 days | Appears in "VIP Elanlar" section |
| **Highlight** | `highlight` | 3 AZN | 7 days | Special background on listing card |

**Display priority:** VIP > Premium > Highlight > Regular

### Pricing & Discounts

- Prices stored in `PromotionPricing` entity (admin-configurable, cached 5 min)
- Package holders get discounts: 0% (BASIC), 10% (SILVER), 15% (GOLD), 20% (PLATINUM)
- `finalPrice = basePrice × (1 - discount/100)`

### Payment Methods (Priority Order)

1. **Service Balance** — Deducted from entity's service balance (default for agencies/complexes)
2. **Personal Account** — Deducted from user's personal wallet (default for individuals)
3. **External Payment** — Redirect to payment gateway (Kapital Bank)

**Entity resolution for promotions:**
- Listing belongs to residential complex → entityType = RESIDENTIAL_COMPLEX
- Listing owner is agent → AgencyMember lookup → entityType = AGENCY
- Individual user → personal balance or external payment only

### Promotion Lifecycle

```
Status Transitions:
  SCHEDULED → ACTIVE    (cron activates when startAt reached)
  ACTIVE → EXPIRED      (cron expires when endAt passed)
  ACTIVE → INACTIVE     (admin deactivates)
  EXPIRED → ACTIVE      (auto-renewal or admin renewal)
```

### Auto-Renewal Flow

```
CRON: autoRenewPromotions() — every 5 minutes

Find: status = EXPIRED, autoRenew = true, endAt within last 1 hour,
      autoRenewFailedAt IS NULL

For each:
  1. Try service balance
  2. If failed → try personal balance
  3. Success → copy autoRenew flag, increment renewalCount, send email
  4. Both failed → set autoRenewFailedAt, send failure email
     (user must toggle autoRenew off/on to retry)
```

### Re-Promotion of Expired Listings

When promoting a listing that has `status = EXPIRED`:
1. Auto-republish: set `status = PUBLISHED`, reset `publishedAt` and `expiresAt` (+30 days)
2. Create the promotion
3. Invalidate homepage cache (featured/vip/premium keys)

Only `PUBLISHED` and `EXPIRED` listings can be promoted. Other statuses are rejected.

### Admin Operations

| Operation | Description |
|-----------|-------------|
| Gift free promotion | Free promotion with audit trail |
| Extend duration | Add days, reactivate if expired |
| Deactivate | Set INACTIVE |
| Refund (full/partial) | Credit back to service balance |
| Renew expired | Create new active period |
| Bulk deactivate | Mass deactivate |
| Update pricing | Change prices, invalidate cache |

---

## 6. Listing Creation & Payment

### Payment Method Resolution

When creating/publishing a listing, the system resolves payment method in this order:

**Agency Listings:**
1. Package listing quota → `agency_package` (use `ListingBalance`)
2. Trial quota → `trial` (if trial active + quota remaining)
3. Personal balance → `personal_balance`
4. Blocked (no quota, no balance)

**Residential Complex Listings:**
1. Trial quota → `trial` (if trial active + quota remaining)
2. Personal balance → `personal_balance`
3. No listing balance from packages (complexes have none)

**Individual Users:**
1. Free listing (1 per 30 days) → `free`
2. Personal balance → `personal_balance`

### Listing Status Flow

```
DRAFT → PENDING (submitted for review)
  → APPROVED (admin approves)
    → PUBLISHED (user publishes or auto-publish)
      → EXPIRED (cron: expiresAt passed, or 30-day cycle)
        → PUBLISHED (re-promoted or manually re-published)
  → REJECTED (admin rejects, reason required)
    → PENDING (user edits and resubmits)
PUBLISHED → ARCHIVED (user archives)
```

---

## 7. Listing Display & Filtering

### Filter Parameters

| Filter | API Param | Description |
|--------|-----------|-------------|
| Property Category | `propertyCategory` | apartments, houses, land, commercial, new_construction |
| Listing Type | `listingType` | sale, rent |
| Price Range | `minPrice` / `maxPrice` | Price filter |
| Cities | `cities[]` | Multiple cities |
| District | `district` | District filter |
| Room Count | `roomCount` / `roomCounts[]` | Single or multiple |
| Area | `minArea` / `maxArea` | Square meters |
| Sort | `sortBy` / `sortOrder` | price, area, publishedAt, updatedAt |
| Promotion Type | `promotionType` | top_placement, featured, highlight |
| Exclude Promoted | `excludePromoted` | Exclude all promoted |
| Exclude VIP+Premium | `excludeVIPAndPremium` | For Elanlar section |
| Skip Promotion Priority | `skipPromotionPriority` | Mix all types together |
| Exclude Listing IDs | `excludeListingIds` | Prevents duplicates with VIP section |
| Only Recently Promoted | `onlyRecentlyPromoted` | Only promotions from last N days |
| Recently Promoted Days | `recentlyPromotedDays` | Threshold (default: 30) |
| Bounding Box | `swLat/swLng/neLat/neLng` | Map-based geo search |

### Sort Options

| Label (AZ) | sortBy | sortOrder |
|-------------|--------|-----------|
| Tarix uzre (default) | publishedAt | desc |
| Artan sahe uzre | area | asc |
| Azalan sahe uzre | area | desc |
| Artan qiymet uzre | price | asc |
| Azalan qiymet uzre | price | desc |

---

## 8. Homepage Sections

### Without Filters (Homepage `/`)

```
┌─────────────────────────────────────────┐
│  Residential Complexes                  │
├─────────────────────────────────────────┤
│  Agency Listings                        │
├─────────────────────────────────────────┤
│  VIP Elanlar                            │  ← VIP + Premium MIXED (~8 items)
│  (randomized on each reload)            │
│  → "Daha cox" link                      │
└─────────────────────────────────────────┘
```

### With Filters Applied

```
┌─────────────────────────────────────────┐
│  VIP Elanlar                            │  ← VIP + Premium MIXED, filtered
├─────────────────────────────────────────┤
│  Elanlar (3450)                         │  ← ALL listings with sort options
│  Sort: [Tarix uzre ▼]                   │
│                                         │
│  Contains: VIP, Premium, Highlight,     │
│  Regular — ALL mixed together           │
│  Ordered by user-selected sort only     │
│  (no promotion priority in this section)│
└─────────────────────────────────────────┘
```

### VIP Elanlar Section Logic

- Shows VIP (`TOP_PLACEMENT`) + Premium (`FEATURED`) **mixed together**
- ~8 items, **randomized** on each page reload for fair exposure
- Fetches pool of 15+ VIP and 15+ Premium, randomly selects 8
- Ordered by `publishedAt DESC` within the random selection

### Elanlar Section Logic

- Shows **ALL listings mixed** (VIP, Premium, Highlight, Regular)
- **No promotion priority ordering** — all types mixed together
- Ordered by user-selected sort only (default: most recent first)
- **Excludes VIP section listings** (prevents duplicates via `VIPSectionContext`)
- VIP/Premium/Highlight listings show their icons (crown, diamond, highlight)

### Recently Promoted Filter (30-Day Window)

The Elanlar section only shows promoted listings that were **promoted within the last 30 days**:
- Keeps the section fresh
- Prevents old promotions from dominating
- Regular (non-promoted) listings have no time restriction

```
IF listing has active promotion:
    IF promotion started within last 30 days → SHOW
    ELSE → DO NOT SHOW (even if still active)
ELSE (no promotion):
    SHOW (regular listing, no time restriction)
```

### Duplicate Prevention Algorithm

1. VIP section fetches ~8 VIP + Premium listings
2. VIP section stores its listing IDs in `VIPSectionContext`
3. Elanlar section reads those IDs → excludes them via `excludeListingIds`
4. Result: no listing appears in both sections

### Map Search View

Toggle "Xeritede" button switches between list and map views:
- **Desktop**: Split-view — left sidebar (380px, scrollable listing cards) + right panel (Google Map)
- **Mobile**: Full-screen map + touch-driven bottom sheet (collapsed/peek/expanded)
- Map shows custom price-label markers (Google Maps OverlayView)
- Grid-based clustering (no external library)
- Pan/zoom triggers debounced (500ms) API call with `swLat/swLng/neLat/neLng` bounds
- URL synced: `?view=map`

---

## 9. Cron Jobs

| Schedule | Service | Method | Purpose |
|----------|---------|--------|---------|
| Every 5 min | UserPackageService | `expirePackages()` | Expire packages, auto-renewal, reset balances |
| Every 5 min | UserPackageService | `activateScheduledPackages()` | Activate PENDING packages when startDate reached |
| Daily 9 AM | UserPackageService | `sendPackageExpiryNotifications()` | 3-day and 1-day expiry warnings |
| Every 5 min | PromotionService | `expirePromotions()` | Expire active promotions past endDate |
| Every 5 min | PromotionService | `activateScheduledPromotions()` | Activate scheduled promotions at startAt |
| Every 5 min | PromotionService | `autoRenewPromotions()` | Auto-renew expired promotions (1h window) |
| Hourly | BusinessApplicationsService | `expireBusinessTrials()` | Phase 1: expire trials, Phase 2: enforce grace period |
| Daily 9 AM | BusinessApplicationsService | `sendTrialExpiryNotifications()` | Trial 3-day and 1-day warnings |
| Every 5 min | ListingExpirationService | `expireListings()` | Expire listings past expiresAt |

---

## 10. Revenue & KPI Metrics

### Revenue Streams

| Stream | Source | Pricing |
|--------|--------|---------|
| Package sales | Agency/Complex/Individual packages | BASIC → PLATINUM tiers |
| Promotion sales | VIP (7₼), Premium (5₼), Highlight (3₼) | Per 7-day period |
| Balance top-ups | Personal account top-ups via Kapital Bank | Any amount |
| Listing payments | Pay-per-listing for individuals | Per listing |

### Key Metrics to Track

| Metric | Source |
|--------|--------|
| Monthly Recurring Revenue (MRR) | Active packages × monthly price |
| Promotion Revenue | Sum of promotion purchases per period |
| Top-up Volume | Sum of personal account top-ups |
| Trial → Paid Conversion | Users who buy package after trial |
| Auto-renewal Success Rate | Successful / total auto-renewal attempts |
| Average Revenue Per User (ARPU) | Total revenue / active users |
| Churn Rate | Expired packages without renewal / total active |

### Payment Infrastructure

| Component | Production | Development |
|-----------|-----------|-------------|
| Payment Gateway | Kapital Bank REST API | Mock provider |
| SMS (OTP) | Twilio | Console log |
| Email | SendGrid or AWS SES | Console log |

---

## Key Files Reference

| System | Files |
|--------|-------|
| Personal Balance | `packages/personal-account.service.ts`, `personal-account.controller.ts` |
| Service Balance | `packages/balance.service.ts`, `packages.controller.ts` |
| Listing Balance | `packages/balance.service.ts`, `listings/listings.service.ts` |
| Packages | `packages/user-package.service.ts`, `packages.controller.ts` |
| Promotions | `listings/services/promotion.service.ts`, `listings/listings.controller.ts` |
| Business Applications | `business-applications/business-applications.service.ts` |
| Listing Filtering | `listings/listings.service.ts`, `listings/services/listing-payment.service.ts` |
| Payment Gateway | `payments/payment-provider.interface.ts`, `payments/providers/kapitalbank.provider.ts` |
| Notifications | `notifications/notification.service.ts` |
| Admin Balance | `admin/services/balance-admin.service.ts` |
| Admin Promotions | `admin/services/promotions-admin.service.ts` |

---

*Last Updated: February 2026*
