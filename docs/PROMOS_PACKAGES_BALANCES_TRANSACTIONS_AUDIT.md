# Promosiyalar, Paketlər, Balanslar, Tranzaksiyalar Audit Report

**Generated:** 2026-02-07
**Updated:** 2026-02-07
**Scope:** Admin + Public UI, Hooks, API services, and docs.

---

## Executive Summary
Core flows for promotions, packages, balances, and transactions are largely implemented. The system is **not fully production‑ready** due to missing real payment confirmation (webhooks) and untested edge‑cases in trial/quotas.

**Top blockers (current):**
1. Real payment confirmation (webhooks) not wired for top‑ups and purchases.
2. End‑to‑end QA for business trial rules + admin tuning.
3. Payment gateway integration plan needs implementation (see separate plan doc).

---

## Promosiyalar (Promotions)
### What is OK
- Backend lifecycle covers create, schedule, activate, expire, auto‑renew, discount pricing.
  - `apps/api/src/listings/services/promotion.service.ts`
- Admin visibility: active promotions, analytics, featured management.
  - `apps/admin/src/modules/promotions/components/*`
- Public UI covers purchase, scheduled, active, expired, analytics.
  - `apps/public/src/modules/packages/views/PackagesAndPromotionsView.tsx`

### Previously Broken (Now Fixed)
- **Service balance payment selection was broken in UI.**
  - Fixed in `apps/public/src/modules/packages/components/PromotionPurchaseModal.tsx`.
- **Scheduled promotions lacked personal balance support.**
  - Now supported in `apps/public/src/modules/packages/components/PromotionPurchaseModal.tsx`
  - `apps/api/src/listings/services/promotion.service.ts` handles both payment methods.
- **Admin analytics relied on last 100 promotions only.**
  - Added aggregate endpoint and UI now uses it.

### Improvements Needed
- Real payment confirmation for promotion purchases (webhooks).
- Additional audit reporting for scheduled promotions (optional).

---

## Paketlər (Packages)
### What is OK
- Package model, purchase, stacking, upgrade with proration, auto‑renew, activation on publish.
  - `apps/api/src/packages/user-package.service.ts`
- Public UI for purchase, status, history, upgrade.
  - `apps/public/src/modules/packages/views/PackagesAndPromotionsView.tsx`
- Admin CRUD + user subscriptions view.
  - `apps/admin/src/modules/packages/views/PackagesView.tsx`

### What is NOT OK
- **Real payment gateway not integrated**. Purchases rely on personal account balance (mock top‑ups).
  - `apps/api/src/packages/personal-account.service.ts`
  - `apps/public/src/modules/packages/hooks/usePersonalAccount.ts`
- Docs claim expiry notifications at 7/3/1 days; code sends **only 3/1 days**.
  - `docs/CABINET_PACKAGES_PROMOTIONS_COMPLETE.md`
  - `apps/api/src/packages/user-package.service.ts`
- Admin UI has no input for `features` field.
  - `apps/admin/src/modules/packages/views/PackagesView.tsx`

### Improvements Needed
- Align doc vs code on expiry notifications (implement 7‑day or update docs).
- Add payment confirmation flow (webhooks) for real payments.
- Expose `features` editing or remove unused field.

---

## Balanslar (Balances)
### What is OK
- Service balance + listing quota logic, admin adjustment history, and resets.
  - `apps/api/src/packages/balance.service.ts`
  - `apps/admin/src/modules/packages/views/BalancesView.tsx`
- Concurrency protection via pessimistic locking.

### What is NOT OK
- **Real payment confirmation missing** for top‑ups and service balance purchases.
  - Service balance top‑up depends on personal account, not external payment.

### Improvements Needed
- Admin search/lookup instead of manual UUID entry.

---

## Tranzaksiyalar (Transactions)
### What is OK
- Public cabinet merges multiple sources into one timeline with filters.
  - `apps/public/src/modules/cabinet/hooks/useTransactions.ts`
  - `apps/public/src/modules/cabinet/components/TransactionsTable.tsx`
- Admin transactions, refunds, and disputes for listing/payment transactions.
  - `apps/admin/src/modules/transactions/views/TransactionsView.tsx`

### Previously Broken (Now Fixed)
- **No admin view for personal account transactions**.
  - Admin now has Personal Account tab in Transactions.

### What is NOT OK
- **Personal account top‑ups auto‑complete** without real payment confirmation.

### Improvements Needed
- Add admin view for personal account transactions with export/filters.
- Wire personal account top‑ups to real payment confirmation (webhooks).

---

## Doc / Spec Drift
- `docs/research/BINA_AZ_PAKET_SYSTEM_ANALYSIS.md` says package system missing; code shows it exists.
- `docs/CABINET_PACKAGES_PROMOTIONS_COMPLETE.md` says 7/3/1 expiry notices; code uses 3/1.

---

## Priority Fix List
1. Integrate real payment confirmation for top‑ups and purchases.
2. QA business trial flow + admin tuning.
3. Align docs with final trial and quota enforcement rules.

---

## Suggested Next Steps
1. Implement bug fix in `PromotionPurchaseModal.tsx` (paymentMethod).
2. Add scheduled promotions payment method logic (service / personal / external).
3. Create admin page for personal account transactions.
4. Update docs to match actual system behavior.
