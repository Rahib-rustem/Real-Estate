# Trial Flow QA Checklist (Agency + Residential Complex)

**Generated:** 2026-02-07

## 0. Preconditions
- Admin Settings → Biznes
- `Trial enabled = true`
- `Trial duration = 10 days`
- `Agency quota = 15`
- `Complex quota = 20`

## 1. Trial Start (Brand Page Publish)
### 1.1 Agency
1. Create business application → approve → agency entity created (DRAFT).
2. As agency owner: open agency page → publish.
3. Expected:
- Agency status becomes ACTIVE.
- Trial starts: `trialStartAt` set, `trialEndAt` = now + duration, `trialIsActive = true`, `trialListingQuota = 15`.
- Publishing works without package or service balance.

### 1.2 Residential Complex
1. Create business application → approve → complex entity created (DRAFT).
2. As owner: publish brand page.
3. Expected:
- Complex status becomes ACTIVE.
- Trial fields set same as above (quota 20).

## 2. Listing Creation During Trial
### 2.1 Agency
1. Create listings until quota reached.
2. Expected:
- Listings created successfully until quota.
- On quota+1: error: “trial listing limit reached”.
- Listing payment status shows `trial` and remaining count.

### 2.2 Residential Complex (owner)
1. Create listings for listings associated with the complex.
2. Expected:
- Trial allowance applies, count includes statuses: PENDING / APPROVED / PUBLISHED / PAYMENT_PENDING.
- When quota exceeded: blocked message.

## 3. Trial Not Started (Brand Page Not Published)
### 3.1 Agency
1. Create agency entity but do NOT publish brand page.
2. Attempt to create listing.
3. Expected:
- Blocked: “Trial not started. Publish agency page to start trial.”

### 3.2 Residential Complex
1. Create complex entity but do NOT publish brand page.
2. Attempt to create listing.
3. Expected:
- Blocked: “Trial not started. Publish brand page to start trial.”

## 4. Trial Expiry
1. Set trialEndAt in DB to past and run cron (or wait).
2. Expected:
- Brand page unpublished (agency: `isActive = false`, `entityStatus = INACTIVE`, complex: `entityStatus = INACTIVE`).
- `trialIsActive = false`.
- Existing listings remain in current status.
- New listing creation blocked unless package is active.

## 5. Package Overrides
### 5.1 Active Package Before Trial
1. Purchase agency/complex package before publish.
2. Publish brand page.
3. Expected:
- Listing creation allowed via package quota; trial not required.

### 5.2 Package Purchase During Trial
1. Use some trial listings.
2. Purchase package.
3. Expected:
- New listings use package quota.
- Trial remains active but not used when package quota exists.

## 6. Admin Settings Changes
1. Change trial duration or quotas in Admin Settings → Biznes.
2. Publish a NEW agency/complex.
3. Expected:
- New entities use new values.
- Existing trials are not altered (unless manually edited in DB).

## 7. Edge Cases
- Agency member creates listing: counts against agency trial quota.
- Complex listing auto-detected: if owner is same user, trial applies; if not owner, trial does not apply.
- Trial quota counts PENDING/APPROVED/PUBLISHED/PAYMENT_PENDING only.
- Trial enabled = false: publishing without package should be blocked.

## 8. API/UX Checks
- `GET /listings/my/listing-payment-status` returns `trial` or `blocked` correctly.
- Cabinet UI displays trial remaining and end date.
- Blocked message shown when trial not started or expired.

## 9. Expected Notifications
- Payment required notification should NOT trigger for trial listings.
- Trial expiry does not auto-notify user (optional future enhancement).
