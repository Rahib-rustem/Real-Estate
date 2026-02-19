# Payment Gateway + Webhooks — Implementation Plan

**Generated:** 2026-02-07
**Scope:** Top‑ups, package purchases, promotion purchases, refunds, and chargebacks.

## 1. Goals
- Accept real payments (card, bank transfer, local provider) and **confirm** with webhooks.
- Keep balances and packages consistent, idempotent, and auditable.
- Support retries, partial failures, and manual admin resolution.

## 2. Core Concepts
- **Payment Intent**: a single external payment attempt.
- **Ledger Transaction**: internal, immutable record of money movement.
- **Idempotency**: same external event can be safely processed multiple times.
- **Separation**: external payment success ≠ internal business success (must reconcile).

## 3. Data Model (New or Extended)
### 3.1 Payment Intents (new table)
Fields:
- `id`, `userId`
- `provider` (e.g., Stripe, Payriff, PortManat)
- `providerIntentId`
- `amount`, `currency`
- `purpose` (`topup_personal`, `package_purchase`, `promotion_purchase`, `service_balance_topup`)
- `referenceId` (packageId / promotionId / listingId)
- `status` (`created`, `requires_action`, `processing`, `succeeded`, `failed`, `canceled`)
- `metadata` (jsonb)
- `idempotencyKey`
- timestamps

### 3.2 Ledger Transactions (existing `TransactionEntity`)
Extend or standardize:
- `paymentIntentId`
- `source` (`provider`, `admin_adjustment`, `system`)
- `type` (`topup`, `package_purchase`, `promotion_purchase`, `refund`, `chargeback`)
- `status` (`pending`, `completed`, `failed`, `reversed`)
- `meta` (jsonb), `providerEventId`

### 3.3 Webhook Events (new table)
- `providerEventId`, `provider`, `type`, `payload`, `receivedAt`, `processedAt`, `status`, `error`
- Unique index on `(provider, providerEventId)`

## 4. Payment Flows
### 4.1 Top‑up (Personal Account)
1. UI requests `POST /payments/intents` with purpose `topup_personal`.
2. API creates Payment Intent record and returns provider checkout URL or client secret.
3. User pays on provider.
4. Provider webhook `payment_succeeded` hits `POST /payments/webhooks/:provider`.
5. Webhook handler:
   - Verify signature.
   - Upsert Webhook Event (idempotency).
   - Load Payment Intent by `providerIntentId`.
   - If already `succeeded`, return 200.
   - Mark intent `succeeded`.
   - Create Ledger Transaction and credit personal account.

### 4.2 Package Purchase
1. UI calls `POST /payments/intents` with purpose `package_purchase` and `referenceId` = package plan.
2. After webhook success:
   - Create/extend `UserPackage`.
   - Create Ledger Transaction.
   - If package includes service balance, credit it.

### 4.3 Promotion Purchase
1. UI calls `POST /payments/intents` with purpose `promotion_purchase`, `referenceId` = listingId + type.
2. Webhook success:
   - Create Promotion (status `active` or `scheduled`).
   - Create Ledger Transaction.

### 4.4 Service Balance Top‑up
1. Same as top‑up but purpose `service_balance_topup`, with entity type + id in metadata.
2. Webhook success: credit service balance.

## 5. Webhook Handling (Hard Requirements)
- Verify signature using provider secret.
- Store raw payload and processing result.
- Idempotent: if event already processed, return 200.
- Use **transactional** DB updates:
  - Update PaymentIntent
  - Create Ledger Transaction
  - Apply business action (credit balance / create package / create promotion)

## 6. Idempotency Rules
- Client provides `Idempotency-Key` header when creating intents.
- API stores key and returns the **same** intent if repeated.
- Webhooks use provider event IDs as idempotency keys.

## 7. Failure + Retry Strategy
- If business step fails after payment success, mark intent `succeeded` but ledger `pending` and alert admin.
- Provide admin UI to **replay** a webhook or manually complete a ledger transaction.
- Use exponential backoff for webhook retries on 5xx.

## 8. Admin Tools Needed
- Payment Intent list + detail view (status, metadata, linked entity).
- Webhook Event log with replay.
- Transaction ledger with filters by user, purpose, status.

## 9. Minimal Implementation Steps (Phase Plan)
### Phase 1 (MVP – 1–2 weeks)
1. Add PaymentIntent + WebhookEvent tables + migrations.
2. Implement `/payments/intents` create endpoint.
3. Implement `/payments/webhooks/:provider` handler with signature verification.
4. Wire top‑up success to personal account credit.

### Phase 2 (Core Purchases – 1–2 weeks)
1. Hook package purchases to intents + webhook success.
2. Hook promotion purchases to intents + webhook success.
3. Implement refunds and chargeback handling.

### Phase 3 (Ops + Reliability – 1 week)
1. Admin UI for intents + webhook logs.
2. Retry/replay tooling.
3. Monitoring and alerting.

## 10. Notes for Provider Integration
- Stripe: use `PaymentIntent` API + webhooks `payment_intent.succeeded`.
- Local providers: verify event signatures and normalize fields into PaymentIntent.
- Always treat webhook as **source of truth** (not client redirect).

## 11. Testing Checklist
- Successful payment → balance credited.
- Duplicate webhook delivered → no double credit.
- Payment fails → no credit.
- Webhook late arrival → still processed.
- Manual retry of webhook works.
- Partial failure after payment success triggers admin alert.
