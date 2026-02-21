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
| **API: Promotions** | 12 | 1 | 13 | [api/PROMOTIONS.md](./api/PROMOTIONS.md) |
| **API: Packages & Balance** | 13 | 1 | 14 | [api/PACKAGES.md](./api/PACKAGES.md) |
| **API: Auth & Payments** | 7 | 3 | 10 | [api/AUTH_PAYMENTS.md](./api/AUTH_PAYMENTS.md) |
| **View: Public Frontend** | 17 | 5 | 22 | [views/public/FRONTEND.md](./views/public/FRONTEND.md) |
| **View: Admin Panel** | 12 | 5 | 17 | [views/admin/ADMIN.md](./views/admin/ADMIN.md) |
| **Infrastructure** | 8 | 3 | 11 | [infrastructure/INFRA.md](./infrastructure/INFRA.md) |
| **TOTAL** | **82** | **22** | **104** | |

---

## Top Priority Tasks (P1+)

| # | Task | Domain | Priority | Status |
|---|------|--------|:--------:|:------:|
| 1 | Test Kapital Bank integration end-to-end | API: Payments | P1 | TODO |
| 2 | Test Twilio SMS in production | API: Auth | P1 | TODO |
| 3 | Test SendGrid email delivery | API: Notifications | P1 | TODO |
| 4 | Configure production environment variables | Infrastructure | P1 | TODO |
| 5 | Set up SSL certificates | Infrastructure | P1 | DONE |
| 6 | Test Docker deployment | Infrastructure | P1 | TODO |
| 7 | Database backup strategy | Infrastructure | P1 | DONE |
| 8 | SEO optimization (meta tags, structured data) | Frontend | P1 | DONE |
| 9 | Performance optimization (images, code splitting) | Frontend | P1 | IN PROGRESS |
| 10 | Responsive design audit | Frontend | P1 | IN PROGRESS |

## Recently Completed (Feb 2026)

| Task | Domain | Notes |
|------|--------|-------|
| Validate agency membership on package upgrade | API: Packages | Was already implemented |
| Add refund amount limit to `refund()` | API: Packages | Was already implemented (50K AZN) |
| CHECK constraints on all balance tables | API: Packages | Migrations `1771000000000` + `1771100000000` |
| Individual agent discount in promotions | API: Promotions | `resolvePromotionPayment` + `calculatePromotionPrice` |
| Fix promotion refund entity resolution | API: Promotions | Correct entity from listing relations |
| SEO optimization (meta tags, structured data) | Frontend | Open Graph, JSON-LD structured data, meta tags on all pages |
| Error states and loading skeletons | Frontend | `error.tsx`, `loading.tsx`, `not-found.tsx` for all routes |
| CI/CD pipeline (GitHub Actions) | Infrastructure | `ci.yml` — lint, build, test, Docker, security audit |
| SSL certificates script | Infrastructure | `init-letsencrypt.sh` + nginx HTTPS config |
| Enhanced backup service | Infrastructure | `backup.service.ts` improved |
