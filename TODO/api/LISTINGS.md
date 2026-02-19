# TODO: API — Listings

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Listing CRUD (create, read, update, delete) | DONE | `listings.service.ts` |
| 2 | Full filter system (20+ params) | DONE | Category, price, rooms, area, cities, sort |
| 3 | Full-text search (PostgreSQL tsvector + GIN) | DONE | Weighted: title(A), city(B), district(C), description(D) |
| 4 | Geo bounding box search | DONE | `swLat/swLng/neLat/neLng` params |
| 5 | Promotion priority ordering | DONE | VIP > Premium > Highlight > Regular |
| 6 | Listing payment method resolution | DONE | Agency package → trial → personal balance |
| 7 | Listing expiration cron (every 5 min) | DONE | 30-day cycle |
| 8 | Admin approve/reject | DONE | With reason for rejection |
| 9 | Listing status transitions | DONE | DRAFT → PENDING → APPROVED → PUBLISHED → EXPIRED |
| 10 | Auto-republish expired listings on re-promotion | DONE | Feb 2026 fix |
| 11 | Cache invalidation after promotion | DONE | Redis pattern-based deletion |
| 12 | `select: false` on tsvector to avoid loading in queries | DONE | Performance |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Elasticsearch integration for autocomplete | P2 | `common/search/` | Optional Elasticsearch for better autocomplete and "similar listings" |
| 2 | Listing view count tracking | P2 | `listings.service.ts` | Track unique views per listing for analytics |
| 3 | Similar listings algorithm | P2 | New service | Recommend similar listings based on category, price, location |
| 4 | Listing edit history | P3 | New entity | Track changes for audit (who changed what, when) |
| 5 | Bulk listing operations | P3 | `listings.controller.ts` | Admin bulk approve/reject/delete |
