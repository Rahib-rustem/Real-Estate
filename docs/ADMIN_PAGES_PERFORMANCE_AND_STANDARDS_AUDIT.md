# Admin Panel — Page Standards, Performance & Duplication Audit

**Date:** January 24, 2026  
**Scope:** All admin pages/modules, performance, design-system usage, duplication

---

## 0. Logic Changes from Jan 24 TS/Fix Session

**Did we change logic?** A few **targeted** behavior changes; most edits were type/unused-only.

| Change | Logic changed? | What |
|--------|----------------|------|
| **LocationsView** | Yes (intended) | Switched from local Toast (`ToastContainer` + `toasts` state) to **`useToast`**. Same API (message, type). Toasts now use global `ToastProvider`. |
| **ListingDetailView** | Yes (bug fix) | Removed `!listing.read` from `?action=approve` URL handler. `ListingResponse` has no `read`. Now we always run approve when `action=approve` and listing exists. |
| **Residential** | Yes (removal) | Removed **`handleToggleFeatured`** and **`toggleComplexFeatured`** (unused). If “toggle featured” was never wired, no runtime change. |
| **Home** | No | Button variants fixed (`default`/`outline` → `primary` + `noDefaultVariant` / `ghost`). Custom `className` kept; visuals unchanged. |
| **Register** | No | Stopped destructuring `login` from `useAuth`. Auto-login still via `localStorage`; flow unchanged. |
| **Remaining fixes** | No | Types, unused vars, Skeleton `variant`, `loading`→`isLoading`, utils (e.g. `className` null check, `slugGenerator` param rename), etc. |

**Summary:** Logic changes are limited to Locations (useToast), ListingDetail (approve URL fix), and Residential (toggle-featured removal). Everything else is type/unused/refactor only.

---

## 1. Page-by-Page Standard vs Non-Standard Audit

**Standard pattern:** PageHeader + shared components (Card, DataTable, etc.) + `useToast` for feedback + useConfirmModal where needed + i18n.

| # | Route | Page / View | Standard? | Notes |
|---|--------|-------------|-----------|--------|
| 1 | `/` | **Home** | ❌ No | No PageHeader. Custom landing (hero, features, stats). Uses Card, Button but **invalid** `variant="default"` and `variant="outline"` (Button only has primary, success, danger, secondary, ghost). Inline SVGs, custom gradients. Stats show "—" (no API). |
| 2 | `/statistics` | **StatisticsView** | ✅ Yes | PageHeader, Card, Skeleton, DateRangePicker, Tabs, Recharts. useAuth, usePermissions. No useToast (errors likely inline). |
| 3 | `/moderation-queue` | **ModerationQueueView** | ✅ Yes | PageHeader, Card, DataTable-like cards, ConfirmModal, useToast, useConfirmModal. TS: Badge `title` prop, unused RefreshIcon, etc. |
| 4 | `/listings` | **ListingsView** | ✅ Yes | PageHeader, Card, DataTable, ConfirmModal, useToast, usePagedQuery, useConfirmModal. |
| 5 | `/listings/:id` | **ListingDetailView** | ✅ Yes | PageHeader, Card, Modal, useToast. TS: Badge variant "secondary", property `read` on ListingResponse, etc. |
| 6 | `/agencies` | **AgenciesView** | ✅ Yes | PageHeader, Card, AgencyCard, ConfirmModal, useToast, useConfirmModal. |
| 7 | `/audit-logs` | **AuditLogsView** | ⚠️ Partial | PageHeader, DataTable, Card. **No useToast** — errors via DataTable `error` / local state only. |
| 8 | `/users` | **UsersView** | ✅ Yes | PageHeader, Card, DataTable, ConfirmModal, useToast, usePagedQuery, useConfirmModal. |
| 9 | `/admin-users` | **AdminUsersView** | ✅ Yes | PageHeader, DataTable, ConfirmModal, useToast, useConfirmModal. |
| 10 | `/roles-permissions` | **RolesPermissionsView** | ✅ Yes | PageHeader, Card, useToast. No DataTable (custom role cards). |
| 11 | `/locations` | **LocationsView** | ❌ No | **Uses local Toast:** `ToastContainer` + `toasts` state + custom `showToast` / `removeToast` instead of `useToast`. Otherwise PageHeader, Card, DataTable, Tabs, ConfirmModal. TS: unused `Column`, `selectedTownship`, `align` type, etc. |
| 12 | `/notifications` | **AllNotificationsView** | ✅ Yes | PageHeader, Card, SegmentedControl, useToast. No DataTable (custom card list). |
| 13 | `/promotions` | **PromotionsView** | ⚠️ Partial | PageHeader, Tabs. Tab content in ActivePromotions, FeaturedManagement, etc. **No useToast** in module. Skeleton `variant="card"` used but Skeleton only supports `text` \| `circular` \| `rectangular` → **invalid**. |
| 14 | `/transactions` | **TransactionsView** | ⚠️ Partial | PageHeader, Tabs, DataTable (list, refunds, disputes), usePagedQuery. **No useToast** — errors via `error` state + DataTable `error` prop; mutation errors only `console.error`. |
| 15 | `/cms` | **CMSView** | ⚠️ Partial | PageHeader, Tabs, DataTable (Pages, Banners, Email, SMS). **No useToast** in module. getApiErrorMessage used; errors likely inline. TS: status type, etc. |
| 16 | `/settings` | **SettingsView** | ✅ Yes | PageHeader, Card, Tabs, useToast. |
| 17 | `/taxonomy` | **TaxonomyView** | ✅ Yes | PageHeader, Card, DataTable, useToast, useConfirmModal. |
| 18 | `/user-management` | **UserManagementView** | ✅ Yes | PageHeader, Card, DataTable (tabs), useToast. |
| 19 | `/support-tickets` | **SupportTicketsView** | ✅ Yes | PageHeader, Card, Tabs, useToast. No DataTable (custom ticket list). |
| 20 | `/residential-complexes` | **ResidentialComplexesView** | ⚠️ Partial | PageHeader, DataTable, useToast. TS: PageHeader `action` shape, Accordion `tone`, create/update handler types, etc. |
| 21 | `/newsletter-subscribers` | **NewsletterSubscribersView** | ✅ Yes | PageHeader, Card, DataTable, ConfirmModal, useToast, useConfirmModal. |
| 22 | `/business-applications` | **BusinessApplicationsView** | ✅ Yes | PageHeader, Card, DataTable, useToast, useConfirmModal. |
| 23 | `/login` | **Login** | ⚠️ Partial | Card, Input, Button, Alert, Skeleton, useToast. No PageHeader (auth page). Forgot-password flow. |
| 24 | `/register` | **Register** | ⚠️ Partial | Card, Input, Button, Alert, Skeleton. No useToast, no PageHeader. |
| 25 | `/500` | **ServerError** | ⚠️ Partial | Card, Button. Error page. |
| 26 | `/error` | **ErrorPage** | ⚠️ Partial | Card, Button, Alert. Error page. |
| 27 | `*` | **NotFound** | ⚠️ Partial | Card, Button. 404 page. |

### Summary — Standard vs Non-Standard

| Status | Count | Modules |
|--------|-------|---------|
| ✅ Standard | 15 | Statistics, Moderation, Listings, ListingDetail, Agencies, Users, AdminUsers, RolesPermissions, Notifications, Settings, Taxonomy, UserManagement, Support, Newsletter, BusinessApplications |
| ⚠️ Partial | 10 | Audit, Promotions, Transactions, CMS, Residential, Login, Register, ServerError, ErrorPage, NotFound |
| ❌ Non-standard | 2 | **Home**, **Locations** |

**Why non-standard:**
- **Home:** No PageHeader; custom landing layout; invalid Button variants (`default`, `outline`); no table/list pattern.
- **Locations:** Local Toast (ToastContainer + custom state) instead of `useToast`.

**Partial (main gaps):**
- **Audit, Promotions, Transactions, CMS:** No `useToast`; errors only via local state / DataTable / console.
- **Residential:** TypeScript issues (action, Accordion, handlers).
- **Promotions:** Invalid Skeleton `variant="card"`.
- **Auth/error pages:** Intentionally different (no PageHeader); Register has no useToast.

---

## 2. Performance — View Load & API Response Time

### 2.1 Build & Bundle

- **Production build:** ❌ **Fails** (TypeScript errors in multiple modules; see Section 4).
- **Bundle size:** Not measured (build blocked).
- **Route-level code splitting:** Not used; all routes loaded upfront (no `React.lazy`).

### 2.2 View Load

- **Initial load:** Single JS bundle; no lazy routes → first load includes all pages.
- **Navigation:** Client-side only; no full reloads.
- **Dev server:** Runs successfully (Vite). **Initial document fetch** for `http://localhost:9000/`: ~**35 ms** (curl, no API). Full app bootstrap (JS parse, React mount, API calls) not measured.
- **Metrics:** No runtime instrumentation (e.g. Performance API, Web Vitals) in codebase.

### 2.3 API Response Time

- **Client:** Axios in `lib/api.ts`; `logApiEvent` records `durationMs` in **dev only** (`isDev()`).
- **Caching:** `cachedGet` with in-memory Map, default TTL 30s; request-group deduping. Mutations clear full cache.
- **Observed timing:** API is proxied to `http://localhost:9002`. No automated run (API + DB) was executed for this audit. API response times not measured. In dev, `logApiEvent` logs `durationMs` to console for each request.

**Recommendations:**
1. Fix TypeScript errors and restore production build.
2. Add route-level code splitting (`React.lazy` + `Suspense`) for heavy modules (e.g. Statistics, CMS, Transactions).
3. Add Web Vitals or similar (e.g. LCP, FID, CLS) and optional RUM for view load.
4. In production, log or sample API `durationMs` (e.g. via existing `logApiEvent` or backend metrics) for key admin endpoints.

---

## 3. Design System Usage & Duplication

### 3.1 Design System

- **Public design system** (`@/design-system` in `apps/public`): **Not used** in admin. No imports from `@/design-system` in `apps/admin`.
- **Admin tokens** (`apps/admin/src/design-system/tokens.ts`): **Unused.** No imports; components use Tailwind classes directly.
- **Admin UI:** Built from `shared/components` + Tailwind. All 29 shared components (including icons) are admin-local.

**Conclusion:** Design system is **not** used in admin. No design-system usage to “fix” per page; the gap is app-level.

### 3.2 Duplication

| Item | Location 1 | Location 2 | Used in app |
|------|------------|------------|-------------|
| **Components** | `src/shared/components/` | `src/components/` | `shared/` (via App, pages, modules) |
| **Contexts** | `src/shared/contexts/` | `src/contexts/` | `shared/` |
| **Utils** | `src/shared/utils/` | `src/utils/` | `shared/` (and some `utils/` imports) |
| **Hooks** | `src/shared/hooks/` | `src/hooks/` | `shared/` |

**Examples of duplicated files:** Sidebar, Toast, ToastContext, AuthContext, I18nContext, Button, Card, DataTable, Modal, PageHeader, all icons, etc. Same names and similar or identical logic in both trees.

**Impact:** Maintenance overhead, risk of drift, larger codebase. App and modules import from `shared/`; `components/`, `contexts/`, `hooks/`, `utils/` at `src` root appear redundant.

**Recommendation:** Remove `src/components/`, `src/contexts/`, `src/hooks/`, and `src/utils/`; keep only `shared/`. Update any remaining root-level imports to `shared/`.

---

## 4. TypeScript & Build Issues (Blocking Build)

Production build (`tsc && vite build`) fails. Summary of issues by area:

| Module | Examples |
|--------|----------|
| **AgencyFormModal** | `CreateAgencyDto` / `UpdateAgencyDto` not in `@apartments/shared` |
| **CMSView** | `status` type (string vs `"published"` \| `"draft"` \| …) |
| **ListingDetailView** | `ListingResponse.read`, Badge `variant="secondary"`, `address.district?.name` (`.name` on string) |
| **LocationsView** | Unused `Column`, `selectedTownship`, `districtName`, `townshipName`; `align` type; Toast type |
| **ModerationQueueView** | Unused `RefreshIcon`, `validationHistoryListingId`; Badge `title`; index type |
| **AllNotificationsView** | Unused `NotificationDropdown`; unused `category` |
| **RolesPermissionsView** | Unused `translations` |
| **Promotions** | Skeleton `variant="card"`; `nameRu` / `descriptionRu` on `PromotionPricing` |
| **ResidentialComplexesView** | PageHeader `action` shape; Accordion `tone`; create/update handler types; unused `handleToggleFeatured` |
| **StatisticsView** | `name`, `percent` possibly undefined |
| **General** | Various unused vars, prop mismatches |

Fixing these is required for a production build and for reliable performance testing.

---

## 5. Recommendations Summary

| Priority | Action |
|----------|--------|
| **High** | Fix TypeScript errors and restore production build. |
| **High** | **Locations:** Switch to `useToast`; remove local `ToastContainer` / `toasts` state. |
| **High** | **Home:** Use valid Button variants (e.g. `primary` / `secondary` or `ghost`); add PageHeader if it becomes a standard admin page. |
| **High** | Remove duplicate `src/components`, `contexts`, `hooks`, `utils`; use only `shared/`. |
| **Medium** | **Audit, Promotions, Transactions, CMS:** Introduce `useToast` for success/error feedback on mutations. |
| **Medium** | **Promotions:** Replace Skeleton `variant="card"` with `rectangular` (or add `card` to Skeleton). |
| **Medium** | Add route-level code splitting for heavy views. |
| **Low** | Add Web Vitals / RUM; optionally log API `durationMs` in production for key admin endpoints. |
| **Low** | Use or remove `design-system/tokens.ts`; align admin theming with a single token set. |

---

*End of audit.*
