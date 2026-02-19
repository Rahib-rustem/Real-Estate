# TODO — Task Tracking System

> All tasks organized by domain and priority. Updated February 2026.

## Priority Legend

| Priority | Meaning | When |
|:--------:|---------|------|
| P0 | **Critical** — Blocks launch or causes data loss | Fix immediately |
| P1 | **High** — Important for production quality | Before launch |
| P2 | **Medium** — Improves UX or maintainability | After launch |
| P3 | **Low** — Nice to have | Backlog |

## Task Status

| Status | Meaning |
|:------:|---------|
| DONE | Completed and verified |
| IN PROGRESS | Currently being worked on |
| TODO | Not started |
| BLOCKED | Waiting on dependency |

---

## Summary by Domain

| Domain | Done | TODO | Total | Doc |
|--------|:----:|:----:|:-----:|-----|
| **API: Listings** | 12 | 5 | 17 | [api/LISTINGS.md](./api/LISTINGS.md) |
| **API: Promotions** | 10 | 3 | 13 | [api/PROMOTIONS.md](./api/PROMOTIONS.md) |
| **API: Packages & Balance** | 9 | 4 | 13 | [api/PACKAGES.md](./api/PACKAGES.md) |
| **API: Auth & Payments** | 7 | 3 | 10 | [api/AUTH_PAYMENTS.md](./api/AUTH_PAYMENTS.md) |
| **View: Public Frontend** | 14 | 8 | 22 | [views/public/FRONTEND.md](./views/public/FRONTEND.md) |
| **View: Admin Panel** | 12 | 5 | 17 | [views/admin/ADMIN.md](./views/admin/ADMIN.md) |
| **Infrastructure** | 5 | 6 | 11 | [infrastructure/INFRA.md](./infrastructure/INFRA.md) |
| **TOTAL** | **69** | **34** | **103** | |

---

## Top Priority Tasks (P0-P1)

| # | Task | Domain | Priority | Status |
|---|------|--------|:--------:|:------:|
| 1 | Validate agency membership on package upgrade | API: Packages | P0 | TODO |
| 2 | Add refund amount limit to `refund()` method | API: Packages | P0 | TODO |
| 3 | Test Kapital Bank integration end-to-end | API: Payments | P1 | TODO |
| 4 | Test Twilio SMS in production | API: Auth | P1 | TODO |
| 5 | Test SendGrid email delivery | API: Notifications | P1 | TODO |
| 6 | Configure production environment variables | Infrastructure | P1 | TODO |
| 7 | Set up SSL certificates | Infrastructure | P1 | TODO |
| 8 | Test Docker deployment | Infrastructure | P1 | TODO |
| 9 | Add CHECK constraints to service_balances | API: Packages | P1 | TODO |
| 10 | Add discount support for individual agents | API: Promotions | P1 | TODO |
