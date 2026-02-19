# Balance, Transfer, Packages, Agencies & Residential Complexes – Full Flow Control

Deep control map for balances, transfers, packages, agencies, and residential complexes.

---

## 1. Balance types and where they live

| Balance | Entity | Key | Created when | Used for |
|--------|--------|-----|--------------|----------|
| **Personal account** | User (Customer) | `userId` | `getOrCreateAccount(userId)` on first use | Top-up (bank/admin), package purchase, service top-up, listing payment, promotion (fallback) |
| **Service balance** | User + entity (agency or complex) | `(userId, entityType, entityId)` | Package activation, or first top-up | Promotions; can be topped up from personal |
| **Listing balance** | Agency only | `agencyId` | Agency package activation only | Listing publish quota (agency only) |

- **Agency:** has service balance + listing balance (quota/used). Package defines both.
- **Residential complex:** has service balance only (no listing balance in schema). Package defines only `serviceBalance`; listing quota is trial-only, then personal/free.

---

## 2. Personal account flow

| Action | Entry point | Logic |
|--------|-------------|--------|
| **Get/create** | `PersonalAccountService.getOrCreateAccount(userId)` | Creates account with balance 0 if missing. |
| **Top-up** | `POST /personal-account/top-up` | `topUp(amount, paymentMethod, paymentRef)` – bank_card/portmanat or admin; creates PENDING transaction; if `paymentRef` provided, completes immediately. |
| **Deduct** | Internal only | `deduct(userId, amount, description, relatedEntityType?, relatedEntityId?)` – pessimistic lock, check balance ≥ amount, create PURCHASE transaction, decrease balance. Used by: package purchase, service top-up, listing payment, promotion (personal_balance). |

All deductions are transactional and lock the account row.

---

## 3. Service balance flow

| Action | Entry point | Logic |
|--------|-------------|--------|
| **Initialize** | `BalanceService.initializeServiceBalance(userId, entityType, entityId, initialBalance)` | Called from `UserPackageService.activatePackage` after package purchase. If row exists, adds to it; else creates. |
| **Top-up (from personal)** | `POST /packages/balance/service/top-up` | **Verify access:** agency → `verifyAgencyMembership(userId, entityId)`; residential complex → `verifyComplexOwnership(userId, entityId)`. Then deduct personal, then `topUpServiceBalance`. |
| **Deduct** | Promotion flow | `PromotionService.createPromotion` → `resolvePromotionPayment` (entity from listing: agency via AgencyMember, complex via listing.residentialComplex) → `deductServiceBalance`. |
| **Admin adjust** | Admin API | `BalanceAdminService.adjustServiceBalance` – credit/debit with reason and audit. |

- **Entity resolution for promotions:** agency = `AgencyMember(customerId, agencyId)`; complex = `listing.residentialComplex.id`. Service balance is always keyed by `(userId, entityType, entityId)` with `entityId` = agencyId or complexId.

---

## 4. Listing balance flow (agency only)

| Action | Entry point | Logic |
|--------|-------------|--------|
| **Initialize** | `BalanceService.initializeListingBalance(agencyId, initialQuota)` | Called from `activatePackage` only when `entityType === AGENCY` and `listingBalanceInitial` set. |
| **Use quota** | Listing publish | `ListingsService` (create/approve) → `balanceService.useListingQuota(agencyId)` when payment method is `agency_package`. |
| **Get** | Listing payment check, listing create | `getListingBalance(agencyId)` or `getOrCreateListingBalance(agencyId)`. |
| **Admin adjust** | Admin API | `BalanceAdminService.adjustListingBalance(agencyId, amount, reason)`. |

Residential complex has **no** listing balance table; complex packages do not define `listingBalance`. Complex listing quota is trial-only; after trial they use free listing or personal balance.

---

## 5. Package purchase and activation flow

| Step | Where | What happens |
|------|--------|----------------|
| 1. Validate | `UserPackageService.purchasePackage` | Package type matches entity; for agency: `verifyAgencyMembership(userId, entityId)`; for complex: `findOne(complexId, ownerId: userId)`. |
| 2. Deduct personal | Same | `personalAccountService.deduct(userId, scaledPrice, ...)`. |
| 3. Create UserPackage | Same | `status: PENDING`, `serviceBalanceInitial`, `listingBalanceInitial` (agency only), `startDate`/`endDate` (stacking if active package exists). |
| 4. Activate | Same | **Always** `activatePackage(saved.id)` (so service/listing balances exist even without `paymentRef`). |
| 5. Activation logic | `activatePackage` | If `startDate > now` (stacking), return without activating. If not `skipPageCheck`: agency → `agency.isActive`, complex → `complex.status === 'active'`. Then: `initializeServiceBalance(userId, entityType, entityId, serviceBalanceInitial)`; if agency and `listingBalanceInitial`, `initializeListingBalance(entityId, listingBalanceInitial)`; set status ACTIVE. |
| 6. Pending packages on publish | `BusinessApplicationsService.publishEntityByUser` | After publish, `userPackageService.activatePendingPackagesForEntity(entityType, entityId)` so any PENDING package for that entity activates. |

So: **personal balance → package purchase → deduct personal → create UserPackage → activatePackage → service balance (+ listing balance for agency) created.**

---

## 6. Agency vs residential complex – differences

| Aspect | Agency | Residential complex |
|--------|--------|----------------------|
| **Access check (purchase, service top-up)** | `verifyAgencyMembership(userId, agencyId)` (member) | `verifyComplexOwnership(userId, complexId)` (owner) |
| **Listing balance** | Yes – quota/used, created on package activation | No – schema is agency-only |
| **Listing payment method** | `agency_package` \| trial \| free \| personal_balance | trial \| free \| personal_balance (no package quota) |
| **Package activation** | Service + listing balance initialized | Only service balance |
| **Promotion entity** | From `AgencyMember(userId)` → `agencyId` | From `listing.residentialComplex.id` |
| **Page publish check** | `agency.isActive` | `complex.status === 'active'` |

---

## 7. Listing creation – payment method resolution

**Order of checks (listings.service + listing-payment.service):**

1. **Agency:**  
   - If `getListingBalance(agencyId)` has quota → `agency_package`.  
   - Else trial (trial active + quota left) or blocked/trial expired.  
   - Else pay per listing from personal balance.
2. **Residential complex (owner):**  
   - Trial (complex trial active + quota left) or blocked/trial expired.  
   - No “complex package listing quota” – complex has no listing balance.
3. **Individual:**  
   - Free listing (1 per 30 days) or personal balance.

Publish path: same payment methods; for `agency_package` we call `useListingQuota(agencyId)`; for trial we don’t deduct listing balance (trial quota is counted separately in agency/complex trial info).

---

## 8. Promotion flow

1. **Resolve entity:** `resolvePromotionPayment(userId, listingId, type)`  
   - If listing has `residentialComplex` → entityType = RESIDENTIAL_COMPLEX, entityId = complex.id.  
   - Else if `ownerType === 'agent'` → AgencyMember(userId) → entityType = AGENCY, entityId = agencyId.
2. **Pay:**  
   - Try `tryPromoteWithServiceBalance` (service balance for that entity).  
   - Else `tryPromoteWithPersonalBalance` or external payment.
3. **Deduct:** Service balance: `deductServiceBalance(userId, entityType, entityId, finalPrice)`; personal: `personalAccountService.deduct(...)`.

So promotions are correctly tied to agency or complex via the same keys used for service balance.

---

## 9. Transfers (what moves where)

| From | To | How |
|------|----|-----|
| Personal | Service | `POST /packages/balance/service/top-up` (after agency/complex access check). |
| Personal | – | Package purchase (deduct), listing payment (deduct), promotion (deduct if paying from personal). |
| Service | – | Promotion only (deduct). |
| Admin | Personal | Admin top-up (personal-account admin flow). |
| Admin | Service / listing | `BalanceAdminService.adjustServiceBalance`, `adjustListingBalance`. |

There is no “service → personal” or “listing → personal” transfer in the current design.

---

## 10. Gaps and fixes applied

| Issue | Status |
|-------|--------|
| **topUpServiceBalance** only verified agency; complex could be any entityId | **Fixed:** `verifyComplexOwnership(userId, entityId)` added and used for `RESIDENTIAL_COMPLEX` in `packages.controller`. |
| Package not activated when purchasing with balance without `paymentRef` | **Fixed earlier:** always call `activatePackage(saved.id)` after purchase so service (and agency listing) balance exist. |

**Known limitation (no code change in this pass):** Promotion refund in admin credits service balance with `entityType = AGENCY` and `entityId = owner.id` (listing owner). Service balance is keyed by `(userId, entityType, entityId)` where `entityId` should be agencyId or complexId. So that refund creates/updates a balance that normal promotion flow does not use. Prefer crediting the listing’s entity (agencyId or complexId) when implementing refund fixes.

---

## 11. Where to look in code (deep control)

| Flow | Main files |
|------|------------|
| Personal balance | `packages/personal-account.service.ts`, `personal-account.controller.ts` |
| Service balance | `packages/balance.service.ts` (init, topUp, deduct), `packages.controller.ts` (top-up endpoint) |
| Listing balance | `packages/balance.service.ts` (agency only), `listings/listings.service.ts` (use quota), `listings/services/listing-payment.service.ts` (check) |
| Package purchase & activation | `packages/user-package.service.ts` (purchasePackage, activatePackage), `packages.controller.ts` (POST purchase) |
| Agency/complex access | `packages/user-package.service.ts` (verifyAgencyMembership, verifyComplexOwnership) |
| Listing payment resolution | `listings/listings.service.ts` (create), `listings/services/listing-payment.service.ts` (checkPaymentRequired) |
| Promotion payment | `listings/services/promotion.service.ts` (resolvePromotionPayment, tryPromoteWithServiceBalance, createPromotion) |
| Pending package activation on publish | `business-applications/business-applications.controller.ts` (publish) → `userPackageService.activatePendingPackagesForEntity` |
| Admin balance | `admin/services/balance-admin.service.ts`, `admin/controllers/balance-admin.controller.ts` |

Use this map to trace any balance or package flow and to add validations or new flows with consistent access control and keys.
