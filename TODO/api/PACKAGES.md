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

| 10 | Re-validate agency membership on package upgrade | DONE | Already in `upgradePackage()` lines 643-653 |
| 11 | Add refund amount limit to `refund()` method | DONE | Already in `refund()` lines 419-424 (50,000 AZN) |
| 12 | CHECK constraints on service_balances and listing_balances | DONE | Migration `1771000000000` |
| 13 | CHECK constraints on individual_agent_listing_balances | DONE | Migration `1771100000000` |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Invoice generation for package purchases | P2 | `packages/invoice.service.ts` | Service exists but may not be complete. Verify PDF generation and email attachment |
