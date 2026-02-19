# TODO: API — Packages & Balance

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Package CRUD (admin) | DONE | 5 tiers |
| 2 | Package purchase with scaling (10/30/60/90 days) | DONE | |
| 3 | Package upgrade with pro-rata credit | DONE | |
| 4 | Package stacking (queue next after current) | DONE | |
| 5 | Auto-renewal with failure tracking | DONE | |
| 6 | Service balance init/deduct/topup/reset | DONE | All with pessimistic locks |
| 7 | Listing balance init/use/release/reset | DONE | Agency only |
| 8 | Personal account top-up via payment gateway | DONE | Kapital Bank |
| 9 | DB CHECK constraint: `balance >= 0` | DONE | Migration `1770800000000` |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Re-validate agency membership on package upgrade | P0 | `user-package.service.ts:upgradePackage()` | Currently doesn't re-check if user still has access to agency. Could allow unauthorized upgrades |
| 2 | Add refund amount limit to `refund()` method | P0 | `personal-account.service.ts:refund()` | No upper limit on refund amount. `issueRefund()` has 50,000 AZN limit but `refund()` doesn't |
| 3 | Add CHECK constraints to service_balances and listing_balances | P1 | New migration | Similar to personal_accounts `balance >= 0` |
| 4 | Invoice generation for package purchases | P2 | `packages/invoice.service.ts` | Service exists but may not be complete. Verify PDF generation and email attachment |
