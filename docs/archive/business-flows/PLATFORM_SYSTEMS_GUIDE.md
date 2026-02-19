# Platform Systems Guide — Advanced Documentation

> Complete reference for Balance, Packages, Promotions, Business Applications, and Trial systems.

---

## Table of Contents

1. [Personal Account (Balance) System](#1-personal-account-balance-system)
2. [Service Balance System](#2-service-balance-system)
3. [Listing Balance (Quota) System](#3-listing-balance-quota-system)
4. [Packages System](#4-packages-system)
5. [Promotions System](#5-promotions-system)
6. [Business Application Flow](#6-business-application-flow)
7. [Trial System](#7-trial-system)
8. [Cron Jobs Summary](#8-cron-jobs-summary)
9. [Known Issues & Recommendations](#9-known-issues--recommendations)

---

## 1. Personal Account (Balance) System

### Overview
Every user has a **personal account** (wallet) storing AZN balance. Used to pay for listings, packages, promotions, and service balance top-ups.

**Files:**
- `apps/api/src/packages/personal-account.service.ts`
- `packages/database/src/entities/personal-account.entity.ts`

### Entity: `PersonalAccount`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| userId | FK → Customer | One account per user (unique) |
| balance | DECIMAL(10,2) | Current balance in AZN |
| lastUpdated | TIMESTAMPTZ | Last modification |
| createdAt / updatedAt | TIMESTAMPTZ | Timestamps |

### Entity: `PersonalAccountTransaction`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| userId | FK → Customer | Owner |
| type | ENUM | TOP_UP, PURCHASE, REFUND |
| amount | DECIMAL(10,2) | Transaction amount |
| status | ENUM | PENDING, COMPLETED, FAILED, CANCELLED, REFUNDED, DISPUTED |
| paymentMethod | ENUM | BANK_CARD, TERMINAL, PORTMANAT |
| paymentRef | string | Payment gateway order ID (Kapital Bank / mock) |
| description | text | Human-readable description |
| relatedEntityType / relatedEntityId | string | Links to listing, package, etc. |
| completedAt | TIMESTAMPTZ | When completed |

### Operations

#### Top-Up Flow
```
User requests top-up (amount, paymentMethod)
  ↓
createTopUpIntent()
  ├─ Create PENDING transaction
  ├─ Call PaymentProvider.createOrder() → get paymentUrl + orderId
  └─ Return paymentUrl to frontend (user redirected to gateway HPP)
  ↓
User pays on Kapital Bank / gateway hosted page
  ↓
Gateway redirects to /payment-callback?orderId=...&password=...
  ↓
verifyAndCompletePayment(orderId, orderSecret)
  ├─ Call PaymentProvider.getOrderStatus() → verify isPaid
  ├─ If paid → completeTransaction()
  └─ If failed → mark FAILED, redirect with error
  ↓
completeTransaction(transactionId)
  ├─ Lock transaction row (pessimistic_write)
  ├─ Check idempotency (already completed → return early)
  ├─ Lock personal account row (pessimistic_write)
  ├─ Update transaction status → COMPLETED
  ├─ Add amount to account balance
  ├─ Send email notification (async, non-blocking)
  └─ Commit atomically
```

**Payment Gateway Architecture:**
- Abstract `PaymentProvider` interface at `apps/api/src/payments/`
- Providers: `kapitalbank` (Kapital Bank REST API), `mock` (development)
- Set `PAYMENT_PROVIDER=kapitalbank` + credentials for production
- Easy to add Epoint/AzeriCard: create new provider, add case to factory

#### Deduction Flow
```
deduct(userId, amount, description)
  ├─ Lock personal account (pessimistic_write)
  ├─ Check balance >= amount (throw if insufficient)
  ├─ Create PURCHASE transaction (immediately COMPLETED)
  ├─ Subtract from balance
  └─ Return transaction
```

#### Refund Flow
```
refund(userId, amount, description)
  ├─ Lock personal account (pessimistic_write)
  ├─ Create REFUND transaction (immediately COMPLETED)
  ├─ Add amount to balance
  └─ Return transaction
```

### Safety Guarantees
- **Double-completion prevention**: `completeTransaction()` checks if already COMPLETED and returns early (idempotent)
- **Negative balance prevention**: `deduct()` validates `balance >= amount` before subtracting
- **Pessimistic locking**: All write operations use `pessimistic_write` locks on both transaction and account rows
- **Atomic cross-service**: `deductWithManager(manager)` accepts external EntityManager for use in cross-service transactions (e.g., service balance top-up)

### Admin Operations
- `issueRefund(userId, amount, reason, adminUserId)` — Admin-issued refund (max 50,000 AZN)
- `getAllTransactions(filters)` — Filtered transaction list
- `getTransactionStats()` — Aggregate statistics
- `generateReceipt(transactionId)` — HTML receipt generation

---

## 2. Service Balance System

### Overview
**Service balance** is promotional credit granted through packages. Used to pay for listing promotions (highlight, featured, top placement). Each balance is tied to an entity (agency or residential complex).

**Files:**
- `apps/api/src/packages/balance.service.ts`
- `packages/database/src/entities/service-balance.entity.ts`
- `packages/database/src/entities/balance-adjustment.entity.ts`

### Entity: `ServiceBalance`
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| userId | FK → Customer | Balance owner |
| entityType | ENUM | residential_complex, agency |
| entityId | UUID | Agency or complex ID |
| balance | DECIMAL(10,2) | Current credits in AZN |
| lastUpdated | TIMESTAMPTZ | Last modification |

**Unique index:** (userId, entityType, entityId)

### Entity: `BalanceAdjustment` (Audit Trail)
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| userId | FK → Customer | Who |
| entityType / entityId | string | Which entity |
| balanceType | ENUM | SERVICE, LISTING |
| adjustmentType | ENUM | CREDIT, DEBIT, REFUND, PACKAGE_GRANT, ADMIN_GRANT, ADMIN_DEDUCT, PROMOTION_PURCHASE, EXPIRY |
| amount | DECIMAL(10,2) | Always positive |
| balanceBefore / balanceAfter | DECIMAL(10,2) | Snapshot |
| reason | text | Description |
| referenceType / referenceId | string | Links to source |
| adminId | UUID | For admin operations |
| createdAt | TIMESTAMPTZ | When |

### Operations

#### Initialize (on package activation)
```
initializeServiceBalance(userId, entityType, entityId, amount)
  ├─ Find existing balance
  ├─ If exists: ADD amount to current balance
  └─ If not: CREATE new balance record with amount
```

#### Deduct (for promotion purchase)
```
deductServiceBalance(userId, entityType, entityId, amount)
  ├─ Lock balance row (pessimistic_write)
  ├─ Validate balance >= amount
  ├─ Subtract amount
  ├─ Create BalanceAdjustment audit record
  └─ Return updated balance
```

#### Add (admin grant or package upgrade)
```
addServiceBalance(userId, entityType, entityId, amount, reason?)
  ├─ Lock balance row (pessimistic_write)
  ├─ Add amount
  ├─ Create BalanceAdjustment audit record
  └─ Return updated balance
```

#### Atomic Top-Up (from personal account)
```
topUpServiceBalanceAtomic(userId, entityType, entityId, amount, deductCallback)
  ├─ BEGIN TRANSACTION
  ├─ Deduct from personal account (pessimistic_write)
  ├─ Lock service balance row (pessimistic_write)
  ├─ Add to service balance
  ├─ Create BalanceAdjustment record
  └─ COMMIT (both operations atomic)
```

#### Reset (on package expiry)
```
resetServiceBalance(userId, entityType, entityId)
  └─ Set balance = 0 (if exists)
```

---

## 3. Listing Balance (Quota) System

### Overview
**Listing balance** tracks how many listings an agency or individual agent can create. Granted through packages or trials. Two separate entities: `ListingBalance` (for agencies) and `IndividualAgentListingBalance` (for individual agents).

### Entity: `ListingBalance` (Agency)
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| agencyId | FK → Agency | Unique per agency |
| quota | INT | Total listings allowed |
| used | INT | Listings consumed |
| lastUpdated | TIMESTAMPTZ | Last modification |

**Computed:** `remaining = MAX(0, quota - used)`, `hasQuota = remaining > 0`

### Entity: `IndividualAgentListingBalance`
Same structure as ListingBalance but keyed by `userId` instead of `agencyId`.

### Operations

#### Use Quota (on listing creation)
```
useListingQuota(agencyId, options?)
  ├─ Lock row (pessimistic_write)
  ├─ Validate: used < quota (throw if exhausted)
  ├─ Increment used by 1
  ├─ Create optional BalanceAdjustment record
  └─ Return updated balance
```

#### Release Quota (on listing rejection)
```
releaseListingQuota(agencyId)
  ├─ Lock row (pessimistic_write)
  ├─ If used > 0: decrement used by 1
  └─ Save
```

#### Trial Quota (separate from package quota)
Trial quota is stored directly on the Agency/ResidentialComplex entity:
- `trialListingQuota` — Total allowed during trial
- `trialListingUsed` — Consumed during trial (never decreases)

```
getAgencyTrialQuotaInfo(agencyId)
  ├─ Fetch agency with trial fields
  ├─ If trialIsActive AND trialEndAt > now:
  │   └─ Return { quota, used, remaining, isActive: true }
  └─ Else: Return { isActive: false }
```

#### Quota Priority
When creating a listing, the system checks in order:
1. **Package listing quota** (ListingBalance or IndividualAgentListingBalance)
2. **Trial listing quota** (if no package quota available)
3. **Neither** → listing creation blocked

---

## 4. Packages System

### Overview
Packages provide agencies, residential complexes, and individual agents with service balance (promotional credits), listing quota, and discounts. Packages have tiers (TRIAL, BASIC, SILVER, GOLD, PLATINUM) and configurable durations.

**Files:**
- `apps/api/src/packages/user-package.service.ts`
- `apps/api/src/packages/packages.service.ts`
- `packages/database/src/entities/package.entity.ts`
- `packages/database/src/entities/user-package.entity.ts`

### Entity: `Package` (Template)
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| type | ENUM | RESIDENTIAL_COMPLEX, AGENCY, INDIVIDUAL_AGENT |
| tier | ENUM | TRIAL, BASIC, SILVER, GOLD, PLATINUM |
| name / nameAz | string | Display name |
| price | DECIMAL(10,2) | Base price for 30 days |
| durationDays | INT | Default 30 |
| serviceBalance | DECIMAL(10,2) | Promotional credits included |
| listingBalance | INT | Listing quota (agencies only) |
| discountPercent | INT | Promotion discount (0, 10, 15, 20) |
| features | JSONB | Feature list for UI |
| isActive | BOOLEAN | Soft-delete |

### Entity: `UserPackage` (Purchase Record)
| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| userId | FK → Customer | Purchaser |
| packageId | FK → Package | Which package |
| entityType | ENUM | RESIDENTIAL_COMPLEX, AGENCY, INDIVIDUAL_AGENT |
| entityId | string | Target entity |
| startDate / endDate | TIMESTAMPTZ | Active period |
| status | ENUM | PENDING, ACTIVE, EXPIRED, CANCELLED |
| serviceBalanceInitial | DECIMAL(10,2) | Scaled balance at purchase |
| listingBalanceInitial | INT | Scaled quota at purchase |
| paymentRef | string | Payment reference |
| activatedAt / expiredAt | TIMESTAMPTZ | Lifecycle timestamps |
| autoRenew | BOOLEAN | Auto-renewal flag |
| autoRenewFailedAt | TIMESTAMPTZ | Last failed renewal attempt |

### Purchase Flow (Step by Step)

```
POST /packages/purchase { packageId, entityId, durationDays? }
  ↓
VALIDATION:
  1. Package exists and isActive
  2. Package type matches entity type
  3. User owns/has access to entity
  4. durationDays ∈ [10, 30, 60, 90] (default: package.durationDays)
  ↓
SCALING:
  5. multiplier = durationDays / 30 (trial: multiplier = 1)
  6. scaledPrice = price × multiplier
  7. scaledServiceBalance = serviceBalance × multiplier
  8. scaledListingBalance = listingBalance × multiplier
  ↓
PAYMENT:
  9. If scaledPrice > 0: deduct from personal account balance
  ↓
STACKING:
  10. Check for existing active package for same entity
  11. If active exists → new package starts when old ends (queued)
  12. If no active → new package starts now
  ↓
CREATION:
  13. Create UserPackage (status: PENDING)
  14. Store scaled balances as snapshots
  ↓
ACTIVATION:
  15. activatePackage() called immediately
      ├─ Set status = ACTIVE, activatedAt = now
      ├─ Initialize ServiceBalance (agency/complex only)
      ├─ Initialize ListingBalance (agency) or IndividualAgentListingBalance
      └─ Send "Package Activated" email
  ↓
NOTIFICATION:
  16. Send "Package Purchased" email
  ↓
RETURN: UserPackage with initialized balances
```

### Activation Conditions
A package can be activated when ALL of these are true:
- Status is not already ACTIVE or EXPIRED
- startDate has passed (or is now)
- **Entity page is published** (critical requirement):
  - Agency: `isActive === true`
  - Residential Complex: `status === 'active'`
  - Individual Agent: always true (no page)

If entity is not published, package stays PENDING until:
- User publishes → `activatePendingPackagesForEntity()` bulk-activates all pending packages
- Cron job → `activateScheduledPackages()` checks every 5 minutes

### Expiration Flow

```
CRON: expirePackages() — every 5 minutes

Find: status = ACTIVE AND endDate < now

For each expired package:
  ↓
  IF autoRenew = true:
    ├─ Try: purchasePackage() with same params
    ├─ On SUCCESS:
    │   ├─ Mark old package as EXPIRED
    │   ├─ Send "Auto-renewal success" email
    │   └─ Skip normal expiration
    └─ On FAILURE:
        ├─ Set autoRenewFailedAt = now
        ├─ Send "Auto-renewal failed" email
        └─ Fall through to normal expiration
  ↓
  NORMAL EXPIRATION:
    ├─ Set status = EXPIRED, expiredAt = now
    ├─ Reset service balance → 0
    ├─ Reset listing balance → 0 (agencies only)
    └─ Save
```

### Package Upgrade

```
upgradePackage(userId, currentPackageId, newPackageId)
  ↓
VALIDATION:
  1. Current package must be ACTIVE
  2. New package price > old package price
  3. Same entity type
  ↓
PRO-RATA CREDIT:
  4. daysRemaining = ceil((endDate - now) / day)
  5. percentRemaining = daysRemaining / totalDays × 100
  6. creditAmount = percentRemaining × originalPrice / 100
  7. serviceBalanceCredit = percentRemaining × serviceBalanceInitial / 100
  8. listingBalanceCredit = floor(percentRemaining × listingBalanceInitial / 100)
  ↓
PAYMENT:
  9. upgradePrice = max(0, newPackagePrice - creditAmount)
  10. If upgradePrice > 0: deduct from personal account
  ↓
CREATE NEW:
  11. Create new UserPackage (ACTIVE, starts now)
  12. Cancel old package (status = CANCELLED)
  ↓
ADJUST BALANCES:
  13. Service: add (newBalance - creditBalance)
  14. Listing: add (newQuota - creditQuota) [agencies only]
```

### Auto-Renewal Toggle
```
toggleAutoRenewal(userId, userPackageId, autoRenew: boolean)
  ├─ Package must be ACTIVE or PENDING
  ├─ If enabling: clear autoRenewFailedAt
  └─ Save
```

### Expiry Notifications
**Cron:** Daily at 9 AM
**Days before:** [3, 1]
- Sends "Package expiring in X days" email to package owner

---

## 5. Promotions System

### Overview
Promotions boost listing visibility. Three types with different display effects and pricing.

**Files:**
- `apps/api/src/listings/services/promotion.service.ts`
- `apps/api/src/promotion-pricing/promotion-pricing.service.ts`
- `apps/api/src/admin/services/promotions-admin.service.ts`

### Promotion Types

| Type | Default Price | Duration | Effect |
|------|--------------|----------|--------|
| HIGHLIGHT | 3 AZN | 7 days | Special background on listing card |
| FEATURED | 5 AZN | 7 days | Appears in "VIP" section |
| TOP_PLACEMENT | 7 AZN | 7 days | Pinned to top of search results |

**Display priority:** TOP_PLACEMENT > FEATURED > HIGHLIGHT

### Pricing
- Stored in `PromotionPricing` entity (admin-configurable)
- Cached for 5 minutes in memory
- Falls back to hardcoded defaults if no DB record
- Admin updates invalidate cache immediately

### Discount Logic
```
resolvePromotionPayment(userId, listingId, type)
  ├─ Get base price from PromotionPricing
  ├─ Determine entity context:
  │   ├─ If listing belongs to residential complex → entityType = RC
  │   └─ If listing owner is agent → entityType = AGENCY
  ├─ Get package discount (0%, 10%, 15%, or 20%)
  └─ finalPrice = basePrice × (1 - discount/100)
```

### Payment Methods
1. **Service Balance** (default) — Deducted from entity's service balance
2. **Personal Account** — Deducted from user's personal wallet
3. **External Payment** — Payment handled externally (paymentRef provided)

### Promotion Lifecycle

```
Status Transitions:
  SCHEDULED → ACTIVE (cron activates when startAt reached)
  ACTIVE → EXPIRED (cron expires when endAt passed)
  ACTIVE → INACTIVE (admin deactivates)
  EXPIRED → ACTIVE (auto-renewal or admin renewal)
```

### Auto-Renewal Flow
```
CRON: autoRenewPromotions() — every 5 minutes

Find: status = EXPIRED, autoRenew = true, endAt within last 1 hour,
      autoRenewFailedAt IS NULL (skip already-failed)

For each:
  1. TRY service balance → create new promotion
  2. IF failed → TRY personal balance → create new promotion
  3. IF either succeeded:
     ├─ Copy autoRenew flag to new promotion
     ├─ Set meta.renewalCount++
     └─ Send success email
  4. IF both failed:
     ├─ Set autoRenewFailedAt (prevents infinite retries)
     └─ Send failure email
     └─ User must toggle autoRenew off/on to retry
```

### Admin Operations
| Operation | Method | Description |
|-----------|--------|-------------|
| Gift free promotion | `createFreePromotion()` | Free promotion with audit trail |
| Extend duration | `extendPromotion()` | Add days, reactivate if expired |
| Deactivate | `deactivatePromotion()` | Set INACTIVE |
| Full/Partial refund | `refundPromotion()` | Credit back to service balance |
| Renew expired | `renewPromotion()` | Create new active period |
| Bulk deactivate | `bulkDeactivatePromotions()` | Mass deactivate |
| Update pricing | `updatePromotionPricing()` | Change prices, invalidate cache |

### Display in Listings

**Mixed featured section** (`getFeaturedListings()`):
```
1. Fetch IDs for each type separately
2. Combine: TOP_PLACEMENT first, then FEATURED, then HIGHLIGHT
3. Deduplicate (Set)
4. Fetch listing details
5. Preserve priority order
```

**Dedicated sections:**
- `getVIPListings()` — TOP_PLACEMENT only
- `getPremiumListings()` — FEATURED only

---

## 6. Business Application Flow

### Overview
Users apply to become agencies, residential complexes, or individual agents. Admin reviews, approves/rejects. On approval, entities are created and users can publish their brand pages.

**Files:**
- `apps/api/src/business-applications/business-applications.service.ts`
- `apps/api/src/business-applications/business-applications.controller.ts`
- `apps/api/src/business-applications/business-applications-admin.controller.ts`

### Application Status Flow

```
PENDING → APPROVED (admin approves)
PENDING → REJECTED (admin rejects, reason required)

Cannot: REJECTED → APPROVED (must submit new application)
Cannot: APPROVED → REJECTED
```

### Complete Application Flow

#### Step 1: User Submits Application
```
POST /business/apply
  ├─ Validate: email, serviceType, companyName (if not individual)
  ├─ Check: no existing PENDING application for this user
  ├─ Create BusinessApplication (status: PENDING)
  ├─ Send in-app notification "Application submitted"
  └─ Return application
```

#### Step 2: Admin Reviews
**Option A — Approve:**
```
PATCH /admin/business-applications/:id/approve
  ├─ Validate: status is PENDING
  ├─ Set status = APPROVED, reviewedAt = now
  ├─ AUTO-CREATE entity based on serviceType:
  │   ├─ AGENCY → Create Agency (DRAFT) + AgencyMember record
  │   ├─ RESIDENTIAL_COMPLEX → Create ResidentialComplex (DRAFT)
  │   └─ INDIVIDUAL_AGENT → No entity, link to userId
  ├─ Update customer.userType = 'agent'
  ├─ Link application.entityId = created entity ID
  └─ Send email + in-app notification
```

**Option B — Reject:**
```
PATCH /admin/business-applications/:id/reject
  ├─ Validate: status is PENDING, rejectReason not empty
  ├─ Set status = REJECTED, adminNotes = reason, reviewedAt = now
  └─ Send email + in-app notification with reason
```

**Option C — Send Note (before decision):**
```
PATCH /admin/business-applications/:id/note
  ├─ Only for PENDING applications
  ├─ Store note in applicantNote + applicantNoteAt
  └─ Send email notification with note content
```

**Option D — Link to Existing Entity:**
```
POST /admin/business-applications/:id/link-entity
  ├─ Can be PENDING or APPROVED
  ├─ NOT for INDIVIDUAL_AGENT
  ├─ Set entity.ownerId = applicant's userId
  ├─ Set entity.entityStatus = PENDING_REVIEW
  ├─ Create/update AgencyMember (for agencies)
  ├─ Set application status = APPROVED
  └─ Send in-app notification
```

#### Step 3: User Publishes Entity Page
```
PATCH /business/my-agency/publish (or /my-complex/publish)
  ↓
PRE-CHECKS (in order):
  1. Has active package? → canPublish = true
  2. Has positive service balance? → canPublish = true
  3. Neither? → Check trial via ensureTrialOnPublish()
     ├─ Trial active → canPublish = true
     ├─ Trial expired → throw "Trial expired, buy package"
     └─ Trial disabled → throw "Buy package"
  ↓
PUBLISH:
  4. Set entityStatus = ACTIVE
  5. Set isActive = true (agency backward compat)
  6. Create audit log
  7. Activate pending packages for entity
  8. Send in-app notification
```

### Entity Status Values

| Status | Meaning | Set By |
|--------|---------|--------|
| DRAFT | Created by admin, not yet linked | System (on approval) |
| PENDING_REVIEW | Linked to user, waiting for publish | System (on link) |
| ACTIVE | Published, visible on site | User (publish) / Admin |
| INACTIVE | Unpublished or trial expired | User (unpublish) / Cron |
| SUSPENDED | Admin action | Admin |

### Individual Agent Differences
- No entity creation (no Agency, no ResidentialComplex)
- No brand page to publish
- Direct access to packages + listing balance
- `entityId = userId` (linked to user directly)
- Not eligible for trial
- Uses `IndividualAgentListingBalance` instead of `ListingBalance`
- No service balance (skipped on package activation)

---

## 7. Trial System

### Overview
New agencies and residential complexes get a **free trial period** when they first publish their brand page. During trial, they can create a limited number of listings without purchasing a package. After trial expires, a **3-day grace period** gives them time to buy a package before their page is unpublished.

### Configuration (Admin-configurable)
```
DEFAULT_TRIAL_CONFIG = {
  enabled: true,
  durationDays: 10,
  agencyListingQuota: 15,       // Agencies get 15 free listings
  complexListingQuota: 20       // Complexes get 20 free listings
}
```

Stored in `AdminSetting.business` object. Can be changed by admin.

### Trial Fields on Entity (Agency / ResidentialComplex)
| Field | Type | Description |
|-------|------|-------------|
| trialStartAt | TIMESTAMPTZ | When trial began |
| trialEndAt | TIMESTAMPTZ | When trial ends |
| trialListingQuota | INT | Total listings allowed |
| trialListingUsed | INT | Listings consumed (never decreases) |
| trialIsActive | BOOLEAN | Whether trial is currently running |
| trialGracePeriodEndAt | TIMESTAMPTZ | When grace period ends |

### Trial Lifecycle

```
Day 0: User publishes brand page
  ↓
  ensureTrialOnPublish()
  ├─ If trial not started → Initialize:
  │   ├─ trialStartAt = now
  │   ├─ trialEndAt = now + 10 days
  │   ├─ trialListingQuota = 15 (agency) or 20 (complex)
  │   ├─ trialIsActive = true
  │   └─ Send "Trial started" email
  └─ If trial already started → Return current status
  ↓
Days 1-7: Trial active, listings allowed (up to quota)
  ↓
Day 7: Expiry notification sent (3 days before)
  ↓
Day 9: Expiry notification sent (1 day before)
  ↓
Day 10: Trial expires
  ↓
  expireBusinessTrials() — PHASE 1 (Cron, hourly)
  ├─ Set trialIsActive = false
  ├─ Set trialGracePeriodEndAt = now + 3 days
  ├─ Send "Trial expired, grace period started" email
  └─ Entity stays ACTIVE (page still visible)
  ↓
Days 10-13: GRACE PERIOD
  ├─ Page still visible to public
  ├─ New listing creation BLOCKED
  ├─ Existing listings still visible
  └─ User gets 3 days to buy a package
  ↓
Day 13: Grace period expires
  ↓
  expireBusinessTrials() — PHASE 2 (Cron, hourly)
  ├─ Check: Does user have active PAID package?
  │   ├─ YES → Clear grace period, entity stays ACTIVE
  │   └─ NO → Set entityStatus = INACTIVE, entity unpublished
  └─ Clear trialGracePeriodEndAt
```

### Trial Quota Enforcement
When creating a listing under trial:
1. System checks `trialIsActive = true` AND `trialEndAt > now`
2. Checks `trialListingUsed < trialListingQuota`
3. On publish: increments `trialListingUsed` (only if listing not rejected)
4. Rejected listings release their quota (via `releaseListingQuota`)

### Grace Period States

| Phase | trialIsActive | trialGracePeriodEndAt | entityStatus | New Listings |
|-------|--------------|----------------------|-------------|-------------|
| Trial active | true | null | ACTIVE | Allowed (up to quota) |
| Grace period | false | future date | ACTIVE | Blocked |
| Grace expired (has package) | false | cleared | ACTIVE | Via package |
| Grace expired (no package) | false | cleared | INACTIVE | None |

---

## 8. Cron Jobs Summary

| Cron | Frequency | Service | Method | Purpose |
|------|-----------|---------|--------|---------|
| `*/5 * * * *` | Every 5 min | UserPackageService | `expirePackages()` | Expire packages, handle auto-renewal, reset balances |
| `*/5 * * * *` | Every 5 min | UserPackageService | `activateScheduledPackages()` | Activate PENDING packages when startDate reached |
| `0 9 * * *` | Daily 9 AM | UserPackageService | `sendPackageExpiryNotifications()` | Send 3-day and 1-day expiry warnings |
| `*/5 * * * *` | Every 5 min | PromotionService | `expirePromotions()` | Expire active promotions past endDate |
| `*/5 * * * *` | Every 5 min | PromotionService | `activateScheduledPromotions()` | Activate scheduled promotions at startAt |
| `*/5 * * * *` | Every 5 min | PromotionService | `autoRenewPromotions()` | Auto-renew expired promotions (1h window, skips already-failed) |
| `0 * * * *` | Hourly | BusinessApplicationsService | `expireBusinessTrials()` | Phase 1: expire trials, Phase 2: enforce grace period |
| `0 9 * * *` | Daily 9 AM | BusinessApplicationsService | `sendTrialExpiryNotifications()` | Send trial 3-day and 1-day warnings |
| `*/5 * * * *` | Every 5 min | ListingExpirationService | `expireListings()` | Expire listings past expiresAt date |

---

## 9. Known Issues & Recommendations

### Fixed Issues (February 2026)

| # | Issue | Fix Applied |
|---|-------|-------------|
| 1 | `initializeServiceBalance()` race condition — no lock during concurrent package activations | Wrapped in transaction with `pessimistic_write` lock + `PACKAGE_GRANT` audit trail |
| 2 | `initializeListingBalance()` / `initializeIndividualAgentListingBalance()` same race condition | Wrapped in transaction with `pessimistic_write` lock |
| 3 | `resetServiceBalance()` / `resetListingBalance()` race condition — could overwrite concurrent deductions | Wrapped in transaction with `pessimistic_write` lock + `EXPIRY` audit trail |
| 4 | Individual agent listing balance never reset on package expiry | Added `resetIndividualAgentListingBalance()` method + wired into `expirePackages()` cron |
| 5 | `releaseListingQuota()` / `releaseIndividualAgentListingQuota()` had no audit trail | Now create `REFUND` BalanceAdjustment records |
| 6 | Promotion auto-renewal 5-minute window too tight — missed renewals if cron delayed | Widened to 1-hour window + `autoRenewFailedAt IS NULL` filter to prevent infinite retries |
| 7 | Scheduled promotion payment not atomic — money lost if promotion save failed after deduction | Wrapped payment deduction + promotion creation in single `dataSource.transaction()` |

### Remaining Medium Issues

| # | Issue | Location | Impact |
|---|-------|----------|--------|
| 1 | Agency membership not re-validated on package upgrade | user-package.service.ts | Unauthorized upgrades possible |
| 2 | Promotion discount only applies to agents/RC owners (individual users get 0%) | promotion.service.ts | Fairness gap |
| 3 | `refund()` method has no upper amount limit | personal-account.service.ts | Unlimited refund possible |

### Recently Completed Production Hardening

| # | Improvement | Details |
|---|-------------|---------|
| 1 | **DB CHECK constraint** on personal_accounts.balance >= 0 | Migration `1770800000000` — prevents negative balances at DB level |
| 2 | **Payment gateway adapter** (Kapital Bank) | Abstract `PaymentProvider` interface, easy to add Epoint/AzeriCard |
| 3 | **Full-text search** (tsvector + GIN index) | Migration `1770900000000` — replaces ILIKE, weighted search across title/city/district/description |
| 4 | **Bounding-box geo search** | `swLat/swLng/neLat/neLng` filter params for map-based listing search |
| 5 | **Sentry error tracking** | `@sentry/node` in main.ts + exception filter, PII scrubbing enabled |
| 6 | **Production startup validation** | Hard-fail on missing critical env vars, warnings for dev-mode providers |
| 7 | **23 email notifications** | All user-facing emails implemented and wired to trigger points |
| 8 | **SMS integration** (Twilio) | OTP service ready, just set `SMS_PROVIDER=twilio` + credentials |

### Recommended Future Improvements

1. **Re-validate agency membership** in `upgradePackage()` before allowing upgrade
2. **Add refund amount validation** in `refund()` method (e.g., max 50,000 AZN like `issueRefund()`)
3. **Add discount support** for individual agent package holders on promotions
4. **Add CHECK constraints** to service_balances and listing_balances tables

---

*Generated: February 2026*
*Last updated: February 2026 — Payment gateway, search, Sentry, and production hardening completed*
*Covers: balance.service.ts, personal-account.service.ts, user-package.service.ts, promotion.service.ts, business-applications.service.ts, payments/*
