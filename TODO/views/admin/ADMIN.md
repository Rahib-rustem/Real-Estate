# TODO: Admin Panel

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Dashboard with statistics | DONE | |
| 2 | Listing management (list, detail, approve/reject) | DONE | |
| 3 | Moderation queue | DONE | |
| 4 | User management (list, detail, suspend) | DONE | |
| 5 | Agency management | DONE | Cards, detail, members |
| 6 | Complex management | DONE | |
| 7 | Business applications (approve/reject/note/link) | DONE | |
| 8 | Package management (CRUD) | DONE | |
| 9 | Balance management (adjust service/listing) | DONE | |
| 10 | Promotion management (gift, extend, refund, deactivate, pricing) | DONE | Full module with 5 tabs |
| 11 | Transaction management (list, analytics, webhooks) | DONE | Full module with 7 tabs |
| 12 | Trial management | DONE | |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | Dashboard charts and graphs | P1 | `modules/statistics/views/StatisticsView.tsx` | Add visual charts (revenue over time, user growth, listing count) using a charting library |
| 2 | Real-time dashboard updates | P2 | `pages/Home.tsx` | WebSocket for live stats (new listings, new users, active promotions) |
| 3 | Export functionality (CSV/Excel) | P2 | Multiple views | Export listings, users, transactions to CSV/Excel for reporting |
| 4 | Bulk operations UI | P2 | `modules/listings/views/ListingsView.tsx` | Select multiple listings → bulk approve/reject/delete |
| 5 | Admin activity log dashboard | P3 | `modules/audit/views/AuditLogsView.tsx` | Enhanced visualization of admin actions with filters and charts |
