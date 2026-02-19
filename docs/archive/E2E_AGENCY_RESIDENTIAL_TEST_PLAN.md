# End-to-End Test Plan: Agency & Residential Complex Flows

## Scope
- Public app: registration, brand page publish, trial behavior, listing creation, package purchase, promotions
- Admin app: business requests approval, entity approval, promotions moderation
- API behavior validation (state synchronization between admin and public)

## Out of Scope
- Load/performance testing
- Third-party payments (use test balance top-up)

## Environments
- Public app base URL: **TBD**
- Admin app base URL: **TBD**
- API base URL: **TBD**

## Test Accounts & Data
Create or provide:
- Admin user: **admin@company** (role: super/admin)
- Agency user: **994506709222** (fresh, no prior trial)
- Residential complex user: **994553986690** (fresh, no prior trial)
- Optional: user already used trial
- Test data: dummy company name, logo, address, contact

**Phone number format:** use **994XXXXXXXXX** (country code) for OTP login.
**Note:** swap these numbers if they become “used” to keep tests deterministic.

## Preconditions
- Trial starts automatically when eligibility is met (e.g., after brand page publish)
- Balance top-up can be performed with large test value
- Promotions feature enabled

## Global Expected Behaviors
- Status changes in admin reflect in public within a reasonable sync time (<= 1–2 min)
- Trial status is consistent across public app and admin
- Package purchase with balance exactly equal to price succeeds without error toast

---

## A. Agency Flow (Public + Admin)

### A1. Business Request → Admin Approval
1. Public: register as Agency user.
2. Public: submit agency/business request.
3. Admin: open Business Requests, approve the request.
4. Public: refresh; agency entity should exist and be accessible.

**Expected:** Approved entity visible in public; status is Active.

### A2. Publish Brand Page → Trial Auto-Start
1. Public: open agency brand page setup.
2. Publish page.
3. Public: go to Packages tab.

**Expected:** Trial auto-starts (trial status shows active and remaining quota/days).

### A3. Trial Listing Usage
1. Public: create listing during trial.
2. Publish listing.
3. Public: check trial remaining quota.

**Expected:** Trial quota decreases; listing published.

### A4. Trial Exhausted → Package Required
1. Use up trial quota.
2. Try to publish another listing.

**Expected:** UI requires package purchase or payment; trial no longer applies.

### A5. Buy Package (Balance = Price)
1. Top up balance to exactly package price.
2. Select package (e.g., Gümüş Paket) and purchase.

**Expected:** Success toast; package active; no error shown.

### A6. Promotion Purchase
1. Open a listing and buy a promotion.

**Expected:** Promotion applied; listing shows promoted state; admin sees promotion.

### A7. Admin State Change → Public Sync
1. Admin: move listing to package or change payment state.
2. Public: check trial/package status.

**Expected:** Public reflects admin state consistently.

---

## B. Residential Complex Flow (Public + Admin)

### B1. Business Request → Admin Approval
1. Public: register as Residential Complex user.
2. Submit business request.
3. Admin: approve request.

**Expected:** Approved entity visible; status Active.

### B2. Publish Brand Page → Trial Auto-Start
1. Public: publish brand page.
2. Public: open Packages tab.

**Expected:** Trial auto-starts and shows remaining quota/days.

### B3. Trial Listing Usage
1. Create and publish listings under trial.

**Expected:** Trial quota decreases per listing.

### B4. Package Purchase and Usage
1. Top up balance.
2. Buy package.
3. Publish listings after trial expiration.

**Expected:** Package balance/quotas used correctly.

---

## C. Cross-Cutting Negative/Edge Cases

### C1. Blocked Trial
1. User without published brand page.
2. Open packages view.

**Expected:** Trial shows blocked message (from backend) and no activation.

### C2. Purchase Error but Package Created
1. Simulate API returning error but purchase actually succeeds.

**Expected:** UI verifies package creation and shows success, not error.

### C3. Promotion Not Applied
1. Buy promotion.
2. Listing remains non-promoted.

**Expected:** Flag bug; check admin for applied promotion status.

---

## D. Reporting & Bug Template

### Bug Report Template
- Title:
- Environment:
- User Type:
- Preconditions:
- Steps to Reproduce:
- Expected Result:
- Actual Result:
- Screenshots/Logs:
- Severity: (Blocker/Critical/Major/Minor)

---

## Known Issues to Verify
- Promotions purchase not applied to listing.
- Admin shows “moved to package” but public still shows trial.

---

## Notes
- If flows require additional backend flags or admin actions, document exact steps.
- Capture network logs for payment/promotion APIs when mismatches appear.
