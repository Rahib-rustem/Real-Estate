# Admin Panel TODO

## ✅ Done
- 🧭 Added unified table pagination + row limits (10/20/30/50) via `DataTable`.
- 🧰 Persisted DataTable column visibility per page.
- 🧱 Table horizontal scroll contained in table (not whole page).
- 🧾 Added `rowsPerPage` i18n labels (EN/AZ/RU).
- 🧹 Removed debug console logs from admin pages and shared components.
- 🧠 Memoized heavy table columns (Users, Listings, Audit Logs, Promotions, Transactions).
- 🧩 Added `usePagedQuery` hook and adopted it in paginated pages.
- 🧭 Centralized API error message parsing via `getApiErrorMessage`.
- 🧾 Memoized remaining table columns (CMS, AdminUsers, ResidentialComplexes, Taxonomy, NewsletterSubscribers, Locations, UserManagement).
- 🧩 Added `useConfirmModal` hook and applied it across delete/approve flows (Users, Listings, AdminUsers, ResidentialComplexes, CMS, Locations, Taxonomy, Agencies, NewsletterSubscribers, ModerationQueue).
- 🧭 Added saved DataTable views (filters + column presets) with persistence.
- ⚡ Added debounced search for table filtering and server queries.
- 🧩 Added request cancellation + in-memory GET caching for fast filter/page changes.
- 🧱 Added DataTable row virtualization for large client-side lists.
- 🚨 Standardized inline error banners + retry actions for tables.
- 🕒 Added last-updated metadata display in tables when available.
- ♿ Added modal focus trap + ESC close for accessibility.
- 🏷️ Added route permission badges in headers (via ProtectedRoute context).
- 📈 Added dev-only API logging, admin action tracking, and error grouping.

## 🛠 Next Improvements (No Behavior Change)
- 🧾 Extend `useMemo` column memoization to remaining table pages (SupportTickets, CMS detail tables).
- 🧪 Add lightweight unit tests for shared components (DataTable, Select, Modal).

## ⚡ Performance & UX
- 🚀 Add memoized row renderers for heavy tables (Listings, Transactions, AuditLogs).
- 🧵 Debounce search inputs to reduce API calls.
- 🧠 Cache list responses in-memory for quick back/forward navigation.
- 📦 Lazy-load heavy pages with `React.lazy` + route-level suspense.
- ♿ Accessibility pass (focus traps in modals, aria labels on icon buttons).

## 🔌 API Client Improvements
- 📦 Centralize API response typing (`ApiResult<T>` with `data/error` shape).
- 🧯 Add request cancellation on rapid filter/page changes.
- 🔁 Add retry strategy for transient network failures.
- 🧾 Move request/response logging behind a dev-only flag.

## 🧭 Documentation Tasks
- 🧱 Add “Page-to-API map” table per page (Users, Listings, Transactions, CMS).
- 🔐 Document permission requirements per route.
- 🧩 Document shared UI components and usage patterns.

## 🧪 Optional Enhancements
- 🧾 Add CSV export utilities to shared helper.
- 🧰 Add feature-flag support for rolling out new admin modules.
- 📊 Add “saved filters” per table with localStorage.
