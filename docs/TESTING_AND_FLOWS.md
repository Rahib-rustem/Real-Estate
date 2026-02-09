# Testing and Flow Guide

How to start services, run tests, and the trusted flow cases (trial → paid → promotions).

## Quick start

### 1. Start dependencies (Docker)

```bash
# From project root
docker compose up -d
```

Ensure PostgreSQL, Redis, and MinIO are running. If Docker isn’t running, start Docker Desktop first.

### 2. Run API E2E tests (NestJS + Supertest)

```bash
# From project root
npm run test --workspace=@apartments/api -- --testPathPattern=e2e
```

Or from `apps/api`:

```bash
cd apps/api && npx jest --config ./test/jest-e2e.json --runInBand
```

### 3. Run Playwright E2E (full-stack, optional)

Requires API + public app running and `.env.e2e` with test accounts (admin, agency, complex mobiles, etc.).

```bash
# From project root
npm run test:e2e
```

---

## Flow cases (trusted)

### Trial → Paid plan → Promote (fixed)

- **Issue:** After free trial, user bought a paid plan but could not promote listings (no service balance).
- **Cause:** Package was only activated when `paymentRef` was sent. When paying with balance, the frontend often didn’t send `paymentRef`, so the package stayed PENDING and service balance was never created.
- **Fix:** Package is always activated after a successful purchase (payment is already done via personal balance deduction). Service balance and listing balance are created so promotions and listings work.

**Trusted flow:**

1. User on **free trial** (agency published, trial active).
2. User **buys paid plan** (with personal balance; `paymentRef` optional).
3. Package is **activated** and **service balance** is created.
4. User can **promote listings** using service balance (e.g. POST `/listings/:id/promote` with `type: 'highlight'`).

**E2E coverage:** `apps/api/test/agency-flow.e2e-spec.ts` → describe `4.1 Trial then paid then promote`.

### Other checked cases (API E2E)

- **Business application:** apply, approve, duplicate rejection.
- **Agency publish & trial:** start trial on first publish, 10 days, quota 15, no restart on re-publish.
- **Trial usage:** create listing, payment status, quota exhausted.
- **Package purchase:** success, balance deduction, activation (draft → publish or already published), insufficient balance.
- **Promotions:** create (service balance), balance deduction, insufficient balance, list, listing details.
- **Admin vs public sync:** trial status, package purchase, trial extension.
- **Trial expiration, package expiration/renewal.**
- **Balance management:** service/listing balance, top-up, warning levels.
- **Edge cases:** non-owner publish, package type mismatch, 404, auth.

---

## Finding problems

1. **Run API E2E**
   ```bash
   npm run test --workspace=@apartments/api -- --testPathPattern=e2e --runInBand
   ```
   Failures point to broken flows (e.g. trial → paid → promote).

2. **Run a single file**
   ```bash
   cd apps/api && npx jest --config ./test/jest-e2e.json --runInBand --testPathPattern=agency-flow
   ```

3. **Check logs**
   - Package activation: “Package X activated successfully” or “not activated: entity page not published yet”.
   - Promotion: service balance is used when `entityType`/`entityId` are set (agency/complex) and balance exists.

4. **Manual checks**
   - After buying a package (with balance), call `GET /packages/my-packages/active?entityType=agency&entityId=<id>` → should return active package.
   - `GET /packages/balance/service?entityType=agency&entityId=<id>` → should show balance.
   - `POST /listings/:id/promote` with `type: 'highlight'` → should return `paidWithServiceBalance: true` when balance is sufficient.

---

## Environment

- **API E2E:** Uses in-memory/DB from Jest config; no `.env.e2e` needed.
- **Playwright:** Copy `.env.e2e.example` to `.env.e2e` and set `E2E_PUBLIC_URL`, `E2E_API_URL`, `E2E_ADMIN_MOBILE`, `E2E_AGENCY_MOBILE`, etc.

See `docs/E2E_AGENCY_RESIDENTIAL_TEST_PLAN.md` for full E2E scenarios.
