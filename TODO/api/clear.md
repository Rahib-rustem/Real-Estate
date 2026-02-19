# TODO: API — Promotions

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | 3 promotion types (VIP, Premium, Highlight) | DONE | |
| 2 | Service balance payment | DONE | Entity-based (agency/complex) |
| 3 | Personal balance payment | DONE | Feb 2026 fix — default for individuals |
| 4 | External payment (Kapital Bank) | DONE | Fallback |
| 5 | Package discount (0-20%) | DONE | Per tier |
| 6 | Auto-renewal with retry logic | DONE | 1h window, failure tracking |
| 7 | Scheduling (future start date) | DONE | Cron activates at startAt |
| 8 | Admin: gift, extend, refund, deactivate | DONE | Full admin ops |
| 9 | Pricing config (admin-configurable, cached) | DONE | 5-min cache |
| 10 | Re-promotion of expired listings | DONE | Feb 2026 — auto-republish + cache invalidation |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Add discount support for individual agent packages | P1 | `promotion.service.ts` | Currently individual users get 0% discount even with package. Should apply same discount logic |
| 2 | Fix promotion refund entity resolution | P2 | `promotions-admin.service.ts` | Refund credits service balance with `entityId = owner.id` instead of actual entity (agencyId/complexId). Should credit the listing's entity |
| 3 | Promotion analytics (impressions, clicks, CTR) | P2 | `promotion.service.ts` | Currently `meta.impressions/clicks` fields exist but are never updated. Need to track actual views and clicks |
