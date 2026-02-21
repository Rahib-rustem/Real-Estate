# API: Packages & Balance System

> Complete documentation for the three-balance architecture, package tiers, purchase/upgrade/renewal flows, and all financial operations.

**Source Files:**
- `packages/balance.service.ts` (960 lines) — Service, listing, and individual agent balance operations
- `packages/packages.service.ts` (371 lines) — Package definitions and CRUD
- `packages/user-package.service.ts` (999 lines) — Purchase, activate, upgrade, renew, expire
- `packages/personal-account.service.ts` (878 lines) — Personal wallet, top-up, deduct, refund, receipts

---

## Table of Contents

1. [Three Balance Types](#1-three-balance-types)
2. [Personal Account](#2-personal-account)
3. [Service Balance](#3-service-balance)
4. [Listing Balance](#4-listing-balance)
5. [Individual Agent Listing Balance](#5-individual-agent-listing-balance)
6. [Package Definitions](#6-package-definitions)
7. [Package Purchase Flow](#7-package-purchase-flow)
8. [Package Activation](#8-package-activation)
9. [Package Upgrade](#9-package-upgrade)
10. [Package Stacking](#10-package-stacking)
11. [Package Expiration & Auto-Renewal](#11-package-expiration--auto-renewal)
12. [Service Balance Top-Up](#12-service-balance-top-up)
13. [Audit Trail](#13-audit-trail)
14. [Safety Guarantees](#14-safety-guarantees)
15. [Cron Jobs](#15-cron-jobs)
16. [API Endpoints](#16-api-endpoints)

---

## 1. Three Balance Types

| Balance | Entity | Key | Used For | Created When |
|---------|--------|-----|----------|-------------|
| **Personal Account** | User (Customer) | `userId` | Top-up, package purchases, listing fees, promotions (fallback) | First use via `getOrCreateAccount()` |
| **Service Balance** | User + Entity | `(userId, entityType, entityId)` | Promotion purchases only | Package activation or manual top-up |
| **Listing Balance** | Agency | `agencyId` | Listing publish quota (1 credit = 1 listing) | Agency package activation |
| **Individual Agent Listing Balance** | User | `userId` | Listing publish quota for individual agents | Individual agent package activation |

### Transfer Matrix

| From | To | Method | Notes |
|------|----|--------|-------|
| External (Kapital Bank) | Personal Account | `createTopUpIntent()` + `verifyAndCompletePayment()` | Gateway payment |
| Personal Account | Package Purchase | `purchasePackage()` → `deduct()` | Deduction on purchase |
| Personal Account | Service Balance | `topUpServiceBalanceAtomic()` | Atomic cross-service transaction |
| Personal Account | Listing Fee | `processListingPayment('personal_balance')` | 3 AZN per listing |
| Personal Account | Promotion | `tryPromoteWithPersonalBalance()` | Fallback for individuals |
| Service Balance | Promotion | `deductServiceBalance()` | Primary for agencies/complexes |
| Package Activation | Service Balance | `initializeServiceBalance()` | Adds to existing balance |
| Package Activation | Listing Balance | `initializeListingBalance()` | Adds to existing quota |
| Admin | Personal Account | `issueRefund()` | Admin-only |
| Admin | Service Balance | `addServiceBalance()` | Admin-only |

**No reverse transfers:** Service → Personal and Listing → Personal do not exist.

---

## 2. Personal Account

Every user has a wallet storing AZN balance. All operations use pessimistic locking.

### Top-Up Flow (Kapital Bank)

```
User clicks "Balansı artır" (amount, paymentMethod)
  │
  ▼
createTopUpIntent(userId, amount, paymentMethod)
  ├─ Validate: amount > 0, amount ≤ 10,000 AZN
  ├─ Create PersonalAccountTransaction (PENDING)
  ├─ Call paymentGateway.createOrder({
  │     amount, description, redirectUrl, referenceId, language: 'AZ'
  │   })
  ├─ Save orderId as paymentRef on transaction
  └─ Return { transaction, paymentUrl, orderId, orderSecret }
      │
      ▼
User redirected to Kapital Bank HPP → completes payment
      │
      ▼
Gateway redirects to /payment-callback?orderId=xxx&orderSecret=yyy
      │
      ▼
verifyAndCompletePayment(orderId, orderSecret)
  ├─ Find transaction by paymentRef = orderId
  ├─ If already COMPLETED → return (idempotent)
  ├─ Call paymentGateway.getOrderStatus(orderId, orderSecret)
  │   ├─ isPaid = true → completeTransaction()
  │   ├─ isFailed = true → mark FAILED, throw error
  │   └─ else → throw "Ödəniş hələ tamamlanmayıb"
  │
  ▼
completeTransaction(transactionId) — WITHIN TRANSACTION:
  ├─ Lock transaction row (pessimistic_write) → prevent double-completion
  ├─ If already COMPLETED → return (idempotent)
  ├─ Lock account row (pessimistic_write) → prevent race conditions
  ├─ Set transaction.status = COMPLETED, completedAt = now
  ├─ Update account.balance += amount
  ├─ Save both atomically
  └─ Send email via setImmediate() (non-blocking)
```

### Deduction Flow

```
deduct(userId, amount, description, relatedEntityType?, relatedEntityId?)
  ├─ WITHIN TRANSACTION:
  │   ├─ Lock account (pessimistic_write)
  │   ├─ Check balance >= amount
  │   │   └─ If not: throw "Balans kifayət deyil. Mövcud: X AZN, Tələb olunan: Y AZN"
  │   ├─ Create PURCHASE transaction (COMPLETED immediately)
  │   ├─ Subtract from account.balance
  │   └─ Save both atomically
  └─ Return saved transaction
```

### Deduction with External Manager

`deductWithManager(manager, userId, amount, ...)` — Same as `deduct()` but uses a provided EntityManager for cross-service atomic transactions. Used by `topUpServiceBalanceAtomic()`.

### Refund Flow

```
refund(userId, amount, description)
  ├─ Validate: amount > 0, amount ≤ 50,000 AZN
  ├─ WITHIN TRANSACTION:
  │   ├─ Lock account (pessimistic_write)
  │   ├─ Create REFUND transaction (COMPLETED immediately)
  │   ├─ Add to account.balance
  │   └─ Save both atomically
  └─ Return saved transaction
```

### Receipt Generation

```
generateReceipt(transactionId, userId)
  ├─ Load transaction + customer
  ├─ Generate receipt number: QBZ-YYYYMMDD-XXXXXX (last 6 chars of txId)
  ├─ Map types to Azerbaijani:
  │   TOP_UP → "Balansın artırılması"
  │   PURCHASE → "Alış"
  │   REFUND → "Geri ödəmə"
  ├─ Map statuses: PENDING → "Gözləyir", COMPLETED → "Tamamlandı", etc.
  ├─ Map payment methods: BANK_CARD → "Bank kartı", TERMINAL, PORTMANAT
  └─ Generate styled HTML receipt (printable)
```

### Transaction Types

| Type | Description | Balance Effect |
|------|-------------|---------------|
| `TOP_UP` | Balance added via payment gateway | +amount |
| `PURCHASE` | Deduction for package/listing/promotion | -amount |
| `REFUND` | Admin refund or cancellation refund | +amount |

### Transaction Statuses

| Status | Meaning |
|--------|---------|
| `PENDING` | Payment initiated, awaiting gateway confirmation |
| `COMPLETED` | Payment confirmed, balance updated |
| `FAILED` | Payment failed at gateway |
| `CANCELLED` | Payment cancelled by user or system |

---

## 3. Service Balance

Promotional credits for agencies and residential complexes. Keyed by `(userId, entityType, entityId)`.

**Individual agents have NO service balance** — `serviceBalance: 0` in all individual agent package definitions.

### Operations

| Method | When Called | Locking | Audit |
|--------|-----------|---------|-------|
| `initializeServiceBalance(userId, entityType, entityId, amount)` | Package activation | pessimistic_write | PACKAGE_GRANT |
| `deductServiceBalance(userId, entityType, entityId, amount, options?)` | Promotion purchase | pessimistic_write | DEBIT (default) |
| `addServiceBalance(userId, entityType, entityId, amount, options?)` | Admin credit, refund | pessimistic_write | CREDIT (default) |
| `topUpServiceBalance(userId, entityType, entityId, amount)` | From personal account | pessimistic_write | — |
| `topUpServiceBalanceAtomic(userId, entityType, entityId, amount, deductFn)` | Cross-service atomic | pessimistic_write | CREDIT |
| `resetServiceBalance(userId, entityType, entityId)` | Package expiry | pessimistic_write | EXPIRY |
| `getServiceBalance(userId, entityType, entityId)` | Read | none | — |
| `getOrCreateServiceBalance(userId, entityType, entityId)` | Ensure exists | none | — |

### Initialize Behavior

`initializeServiceBalance()` is **additive**:
- If balance row exists → adds `initialBalance` to current balance
- If no row → creates new row with `initialBalance`
- This handles package stacking correctly

### Deduction Error Format

```json
{
  "message": "Insufficient balance. Available: 50.00 AZN, Required: 75.00 AZN",
  "messageAz": "Balans kifayət deyil. Mövcud: 50.00 AZN, Tələb olunan: 75.00 AZN",
  "messageRu": "Недостаточно средств. Доступно: 50.00 AZN, Требуется: 75.00 AZN"
}
```

---

## 4. Listing Balance

Agency-only listing quota. Keyed by `agencyId`. One credit = one listing publish.

### Operations

| Method | When Called | Locking |
|--------|-----------|---------|
| `initializeListingBalance(agencyId, quota)` | Agency package activation | pessimistic_write |
| `useListingQuota(agencyId, options?)` | Listing published | pessimistic_write |
| `releaseListingQuota(agencyId, options?)` | Listing rejected after payment | pessimistic_write |
| `addListingBalance(agencyId, amount)` | Admin or upgrade | pessimistic_write |
| `resetListingBalance(agencyId)` | Package expiry | pessimistic_write |
| `hasListingQuota(agencyId)` | Check availability | none |
| `getRemainingListingQuota(agencyId)` | Get remaining count | none |
| `getListingQuotaStatus(agencyId)` | Status with warning levels | none |

### Quota Warning Levels

| Level | Condition | Message (AZ) |
|-------|-----------|-------------|
| `normal` | < 70% used | (none) |
| `warning` | 70-89% used | "{N} elan qaldı ({X}% istifadə olunub)" |
| `critical` | 90-99% used | "Yalnız {N} elan qaldı ({X}% istifadə olunub). Tezliklə yeniləməyi düşünün." |
| `exhausted` | 100% used | "Elan limitiniz bitdi. Paketinizi yeniləyin və ya əlavə limit alın." |

### Trial Quota Fallback

`getRemainingListingQuota()` and `getListingQuotaStatus()` check agency trial quota (via raw SQL) if no package listing balance exists. This allows agencies in trial to see their remaining trial quota.

---

## 5. Individual Agent Listing Balance

Listing quota for individual agents (fərdi agent). Keyed by `userId`. Same concept as agency listing balance but per-user.

### Operations

| Method | When Called | Locking |
|--------|-----------|---------|
| `initializeIndividualAgentListingBalance(userId, quota)` | Individual agent package activation | pessimistic_write |
| `useIndividualAgentListingQuota(userId, options?)` | Listing published | pessimistic_write |
| `releaseIndividualAgentListingQuota(userId, options?)` | Listing rejected | pessimistic_write |
| `resetIndividualAgentListingBalance(userId)` | Package expiry | pessimistic_write |
| `hasIndividualAgentListingQuota(userId)` | Check availability | none |
| `getRemainingIndividualAgentListingQuota(userId)` | Get remaining count | none |

### Error Messages (Azerbaijani)

- No quota: "Fərdi agent elan limitiniz yoxdur. Paket alın və ya balansınızdan ödəyin."
- Exhausted: "Fərdi agent elan limitiniz bitib. Paket yeniləyin və ya balansınızdan ödəyin."

---

## 6. Package Definitions

### Residential Complex Packages

| Tier | Price (30d) | Service Balance | Listing Balance | Discount |
|------|:-----------:|:---------------:|:---------------:|:--------:|
| BASIC | 600 AZN | 300 | — | 0% |
| SILVER | 1,000 AZN | 600 | — | 10% |
| GOLD | 1,400 AZN | 1,000 | — | 15% |
| PLATINUM | 1,800 AZN | 1,500 | — | 20% |

### Agency Packages

| Tier | Price (30d) | Service Balance | Listing Balance | Discount |
|------|:-----------:|:---------------:|:---------------:|:--------:|
| BASIC | 300 AZN | 150 | 75 | 0% |
| SILVER | 500 AZN | 250 | 150 | 0% |
| GOLD | 1,000 AZN | 500 | 400 | 10% |
| PLATINUM | 1,500 AZN | 1,000 | 500 | 15% |

### Individual Agent Packages

| Tier | Price (30d) | Service Balance | Listing Balance | Discount |
|------|:-----------:|:---------------:|:---------------:|:--------:|
| TRIAL | 0 (free) | 0 | 5 | 0% |
| BASIC | 30 AZN | 0 | 15 | 0% |
| SILVER | 60 AZN | 0 | 40 | 0% |
| GOLD | 100 AZN | 0 | 80 | 0% |
| PLATINUM | 150 AZN | 0 | 150 | 0% |

**Key differences:**
- Individual agents have **no service balance** (always 0)
- Individual agents have **no discount** on promotions
- TRIAL is only available for individual agents (10 days, 5 listings)
- Residential complexes have **no listing balance** from packages

### Duration Scaling

Packages can be purchased for 10, 30, 60, or 90 days. All values scale proportionally:

```
multiplier = selectedDuration / 30
scaledPrice = price × multiplier
scaledServiceBalance = round(serviceBalance × multiplier)
scaledListingBalance = round(listingBalance × multiplier)
```

**TRIAL packages are exempt from scaling** — they use their hardcoded 10-day/5-listing values.

### Admin Package Management

- `initializePackages()` — Seeds default packages (run once at startup)
- `create(data)` — Custom package (validates duration ∈ {10,30,60,90}, discount ∈ {0,10,15,20})
- `update(id, data)` — Update package properties
- `deactivate(id)` — Soft delete (isActive = false)

---

## 7. Package Purchase Flow

```
POST /packages/purchase { packageId, entityType, entityId, durationDays? }

purchasePackage(userId, packageId, entityType, entityId, durationDays?)
  │
  ├─ 1. VALIDATE PACKAGE
  │   ├─ Package exists and isActive
  │   └─ Package.type matches entityType
  │
  ├─ 2. VERIFY OWNERSHIP
  │   ├─ AGENCY: verifyAgencyMembership(userId, entityId) — checks AgencyMember
  │   ├─ RESIDENTIAL_COMPLEX: check ownerId === userId
  │   └─ INDIVIDUAL_AGENT: check entityId === userId
  │
  ├─ 3. VALIDATE DURATION
  │   ├─ selectedDuration = durationDays || pkg.durationDays
  │   └─ Must be ∈ {10, 30, 60, 90}
  │
  ├─ 4. SCALE VALUES
  │   ├─ isTrial? multiplier = 1 : multiplier = selectedDuration / 30
  │   ├─ scaledServiceBalance = round(serviceBalance × multiplier)
  │   ├─ scaledListingBalance = round(listingBalance × multiplier) (if exists)
  │   └─ scaledPrice = round(price × multiplier × 100) / 100
  │
  ├─ 5. DEDUCT PAYMENT
  │   ├─ If scaledPrice > 0: personalAccountService.deduct(userId, scaledPrice, ...)
  │   └─ If trial (price = 0): skip payment
  │
  ├─ 6. CHECK STACKING
  │   ├─ getActivePackage(userId, entityType, entityId)
  │   ├─ If active package exists:
  │   │   startDate = activePackage.endDate  ← new starts when old ends
  │   │   endDate = startDate + selectedDuration
  │   └─ If no active package:
  │       startDate = now
  │       endDate = now + selectedDuration
  │
  ├─ 7. CREATE USER PACKAGE
  │   └─ UserPackage { userId, packageId, entityType, entityId,
  │       startDate, endDate, status: PENDING,
  │       serviceBalanceInitial, listingBalanceInitial }
  │
  ├─ 8. SEND EMAIL NOTIFICATION
  │   └─ sendPackagePurchasedNotification(email, packageName, entityName, ...)
  │
  └─ 9. ACTIVATE IMMEDIATELY
      └─ activatePackage(saved.id) — see next section
```

---

## 8. Package Activation

```
activatePackage(userPackageId, skipPageCheck = false)
  │
  ├─ 1. LOAD
  │   └─ Find UserPackage with relations: ['package']
  │
  ├─ 2. GUARD CHECKS
  │   ├─ If ACTIVE → return (already active)
  │   ├─ If EXPIRED → throw "Cannot activate expired package"
  │   └─ If startDate > now → log "scheduled for later", return
  │
  ├─ 3. PAGE PUBLISHED CHECK (unless skipPageCheck)
  │   ├─ AGENCY: agency.isActive === true
  │   ├─ RESIDENTIAL_COMPLEX: complex.status === 'active'
  │   ├─ INDIVIDUAL_AGENT: always true (no brand page)
  │   └─ If not published → log "not activated: page not published", return
  │
  ├─ 4. ACTIVATE
  │   ├─ status = ACTIVE, activatedAt = now
  │   │
  │   ├─ Initialize Service Balance (skip for INDIVIDUAL_AGENT):
  │   │   └─ balanceService.initializeServiceBalance(userId, entityType, entityId, initialBalance)
  │   │
  │   └─ Initialize Listing Balance:
  │       ├─ AGENCY → balanceService.initializeListingBalance(entityId, quota)
  │       └─ INDIVIDUAL_AGENT → balanceService.initializeIndividualAgentListingBalance(userId, quota)
  │
  ├─ 5. SAVE
  │
  └─ 6. SEND EMAIL
      └─ sendPackageActivatedNotification(email, packageName, entityName, serviceBalance, listingBalance)
```

### Bulk Activation on Entity Publish

When an agency or complex is published (`PATCH /business/my-agency/publish`):

```
activatePendingPackagesForEntity(entityType, entityId)
  ├─ Find all PENDING packages for this entity
  ├─ For each: activatePackage(pkg.id, skipPageCheck: true)
  └─ Log count activated
```

---

## 9. Package Upgrade

```
upgradePackage(userId, currentPackageId, newPackageId)
  │
  ├─ 1. VALIDATE
  │   ├─ Current package must be ACTIVE
  │   ├─ New package price > current package price (must be higher tier)
  │   ├─ Same entity type (can't upgrade agency to complex)
  │   └─ Re-verify ownership (user may have left agency since purchase)
  │
  ├─ 2. CALCULATE PRO-RATED CREDIT
  │   ├─ totalDays = endDate - startDate (in days)
  │   ├─ daysRemaining = endDate - now (in days, min 0)
  │   ├─ percentRemaining = daysRemaining / totalDays × 100
  │   ├─ creditAmount = percentRemaining / 100 × originalPrice
  │   ├─ serviceBalanceCredit = percentRemaining / 100 × serviceBalanceInitial
  │   └─ listingBalanceCredit = floor(percentRemaining / 100 × listingBalanceInitial)
  │
  ├─ 3. CALCULATE UPGRADE PRICE
  │   └─ upgradePrice = max(0, newPrice - creditAmount)
  │
  ├─ 4. DEDUCT UPGRADE PRICE
  │   └─ personalAccountService.deduct(userId, upgradePrice,
  │       "Paket yüksəltməsi: OldName → NewName (X AZN kredit tətbiq edildi)")
  │
  ├─ 5. CREATE NEW PACKAGE
  │   └─ New UserPackage (ACTIVE, startDate: now, endDate: now + newDuration)
  │       autoRenew preserved from old package
  │
  ├─ 6. CANCEL OLD PACKAGE
  │   └─ status = CANCELLED, expiredAt = now
  │
  └─ 7. ADJUST BALANCES
      ├─ Service balance diff = newServiceBalance - serviceBalanceCredit
      │   If diff > 0 → topUpServiceBalance(userId, entityType, entityId, diff)
      └─ Listing balance diff = newListingBalance - listingBalanceCredit
          If diff > 0 → addListingBalance(entityId, diff)
```

### Upgrade Options API

```
getUpgradeOptions(userId, userPackageId)
  ├─ Load current UserPackage
  ├─ Calculate pro-rated credit
  ├─ Find all packages of same type with higher price
  └─ Return: currentPackage, proRatedCredit, upgradeOptions[{
       package, originalPrice, upgradePrice, savings
     }]
```

---

## 10. Package Stacking

When purchasing a new package while one is already active:

- New package's `startDate` = current package's `endDate`
- New package's `endDate` = startDate + selectedDuration
- New package starts as `PENDING`, activated by cron when its startDate arrives

This allows users to queue their next package before the current one expires.

---

## 11. Package Expiration & Auto-Renewal

### Expiration Cron (every 5 min)

```
expirePackages()
  │
  ├─ Find: status = ACTIVE AND endDate < now
  │
  └─ For each expired package:
      │
      ├─ IF autoRenew = true AND package exists:
      │   ├─ TRY: purchasePackage(same params)
      │   │   ├─ SUCCESS:
      │   │   │   ├─ Mark old as EXPIRED
      │   │   │   └─ Send "Paketiniz avtomatik yeniləndi" email
      │   │   └─ CATCH (insufficient balance, etc.):
      │   │       ├─ Set autoRenewFailedAt = now
      │   │       ├─ Send "Paketiniz avtomatik yenilənə bilmədi" email
      │   │       └─ Fall through to normal expiration
      │   └─ CONTINUE (skip normal expiration if success)
      │
      └─ NORMAL EXPIRATION:
          ├─ status = EXPIRED, expiredAt = now
          ├─ resetServiceBalance(userId, entityType, entityId) → set to 0
          ├─ AGENCY: resetListingBalance(entityId) → quota=0, used=0
          └─ INDIVIDUAL_AGENT: resetIndividualAgentListingBalance(userId) → quota=0, used=0
```

### Auto-Renewal Toggle

```
toggleAutoRenewal(userId, userPackageId, autoRenew)
  ├─ Package must be ACTIVE or PENDING
  ├─ Set autoRenew flag
  ├─ If enabling: clear autoRenewFailedAt
  └─ Save
```

---

## 12. Service Balance Top-Up

### Atomic Top-Up (from Personal Account)

```
topUpServiceBalanceAtomic(userId, entityType, entityId, amount, personalAccountDeduct)
  ├─ Validate: amount > 0, amount ≤ 10,000 AZN
  │
  └─ SINGLE TRANSACTION:
      ├─ Step 1: personalAccountDeduct(manager, userId, amount,
      │          "Xidmət balansının artırılması - {amount} AZN")
      │   └─ Locks personal account, deducts, creates PURCHASE transaction
      │
      ├─ Step 2: Lock service balance (pessimistic_write)
      │   ├─ If exists → add amount to balance
      │   └─ If not → create with amount
      │
      └─ Step 3: Create audit trail (BalanceAdjustment, type: CREDIT)
```

Both operations happen in the **same database transaction** — if service balance credit fails, personal account deduction is rolled back.

---

## 13. Audit Trail

Every balance change creates a `BalanceAdjustment` record:

| Field | Description |
|-------|-------------|
| `userId` | User who performed/received the action |
| `entityType` | 'agency', 'residential_complex', etc. |
| `entityId` | Entity ID |
| `balanceType` | SERVICE, LISTING |
| `adjustmentType` | PACKAGE_GRANT, DEBIT, CREDIT, REFUND, EXPIRY |
| `amount` | Absolute value of change |
| `balanceBefore` | Balance before the operation |
| `balanceAfter` | Balance after the operation |
| `reason` | Human-readable description |
| `referenceType` | Related entity type (listing, promotion, etc.) |
| `referenceId` | Related entity ID |

---

## 14. Safety Guarantees

### Pessimistic Locking
Every financial operation uses `lock: { mode: 'pessimistic_write' }`:
- Personal account: deduct, refund, complete transaction
- Service balance: initialize, deduct, add, reset, atomic top-up
- Listing balance: initialize, use, release, add, reset
- Individual agent listing balance: initialize, use, release, reset

### Database CHECK Constraints
- `personal_accounts.balance >= 0` (migration `1770800000000`)
- `service_balances.balance >= 0` (migration `1771000000000`)
- `listing_balances.used <= listing_balances.quota` (migration `1771000000000`)
- `individual_agent_listing_balances.used <= quota` (migration `1771100000000`)

### Idempotent Completion
`completeTransaction()` checks if already COMPLETED before processing — safe against double-callbacks from payment gateway.

### Atomic Cross-Service Transactions
`topUpServiceBalanceAtomic()` wraps personal account deduction and service balance credit in a single transaction — no money lost if either fails.

### Maximum Limits
- Top-up: max 10,000 AZN per transaction
- Refund: max 50,000 AZN per refund
- Service balance top-up: max 10,000 AZN

---

## 15. Cron Jobs

| Schedule | Method | Purpose |
|----------|--------|---------|
| Every 5 min | `expirePackages()` | Expire active packages past endDate, auto-renew, reset balances |
| Every 5 min | `activateScheduledPackages()` | Activate PENDING packages when startDate has passed |
| Daily 9 AM | `sendPackageExpiryNotifications()` | Send 3-day and 1-day expiry warnings |

### Expiry Notifications

Notifications sent for packages expiring in **3 days** and **1 day**:
- Finds active packages with endDate between startOfDay and endOfDay for target date
- Sends `sendPackageExpiringNotification(email, packageName, entityName, entityType, daysRemaining, endDate)`

---

## 16. API Endpoints

### Personal Account

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/v1/personal-account` | Yes | Get balance and account info |
| POST | `/api/v1/personal-account/top-up` | Yes | Create top-up intent (returns paymentUrl) |
| POST | `/api/v1/personal-account/payment-callback` | No | Payment gateway callback |
| GET | `/api/v1/personal-account/transactions` | Yes | Transaction history (paginated) |
| GET | `/api/v1/personal-account/transactions/:id` | Yes | Single transaction detail |
| GET | `/api/v1/personal-account/transactions/:id/receipt` | Yes | Generate HTML receipt |

### Packages

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/v1/packages` | No | List available packages (by type) |
| GET | `/api/v1/packages/:id` | No | Package details |
| POST | `/api/v1/packages/purchase` | Yes | Purchase package |
| POST | `/api/v1/packages/upgrade` | Yes | Upgrade active package |
| GET | `/api/v1/packages/upgrade-options/:id` | Yes | Get upgrade options with pricing |
| PATCH | `/api/v1/packages/:id/auto-renew` | Yes | Toggle auto-renewal |
| GET | `/api/v1/packages/my` | Yes | My packages |
| GET | `/api/v1/packages/current` | Yes | Current active or pending package |

### Balance

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/v1/packages/balance/service` | Yes | Get service balance |
| POST | `/api/v1/packages/balance/service/top-up` | Yes | Top up service from personal |
| GET | `/api/v1/packages/balance/listing` | Yes | Get listing balance (agency) |
| GET | `/api/v1/packages/balance/listing/status` | Yes | Listing quota with warning level |

### Admin

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/admin/personal-account/:userId/top-up` | Admin top-up |
| POST | `/api/v1/admin/personal-account/:userId/refund` | Issue refund |
| GET | `/api/v1/admin/personal-account/transactions` | All transactions (filtered) |
| GET | `/api/v1/admin/personal-account/stats` | Transaction statistics |
| PATCH | `/api/v1/admin/balance/service/adjust` | Adjust service balance |
| PATCH | `/api/v1/admin/balance/listing/adjust` | Adjust listing balance |
| GET | `/api/v1/admin/packages` | List all packages |
| POST | `/api/v1/admin/packages` | Create package |
| PUT | `/api/v1/admin/packages/:id` | Update package |
| DELETE | `/api/v1/admin/packages/:id` | Deactivate package |
| GET | `/api/v1/admin/user-packages` | All user packages |

---

*Last Updated: February 2026*
