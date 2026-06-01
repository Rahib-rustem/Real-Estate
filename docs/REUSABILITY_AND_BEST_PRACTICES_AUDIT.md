# Reusability & Best Practices Audit

> Deep investigation of apps (public, admin, API), libraries, repeated code, and professional approaches for consolidation.

**Last Updated:** March 2026

## Implementation Status (March 2026)

| Phase | Status | Notes |
|-------|--------|-------|
| Phase 1: Error utils to shared | ✅ Done | `getApiErrorMessage`, `parseFieldErrors`, `humanizeValidationMessage` in `@apartments/shared` |
| Phase 1: Remove admin duplicates | ✅ Done | Deleted `contexts/AuthContext`, `hooks/usePermissions`, `hooks/useWebSocket`, `hooks/useNotificationWebSocket`, `utils/apiError` |
| Phase 1: Public app error handling | ✅ Done | Public app uses `getApiErrorMessage` from shared |
| Phase 2: API client package | ✅ Done | `packages/api-client` with `createApiClient`, `getApiBaseUrl`, `safeParseJson` |
| Phase 2: api-client integration | ✅ Done | Public and admin use `createApiClient()` for base axios instance |
| Phase 3: formatPrice, formatDate | ✅ Done | In `@apartments/shared` utils |
| Phase 3: packages/ui | ✅ Done | `EmptyState`, `EmptyStateIcons`, `ApiErrorBoundary`, `useAsyncData`, `usePagedQuery`, `useDebouncedValue`, `GooglePlacesAutocomplete`, `DataTable` |
| Phase 3: EmptyState migration | ✅ Done | Admin uses `@apartments/ui` EmptyState; public design-system re-exports from `@apartments/ui` |
| Phase 4: Hooks & patterns | ✅ Done | `useAsyncData`, `usePagedQuery`, `useDebouncedValue`, `ApiErrorBoundary` in `@apartments/ui` |
| Phase 5: DataTable | ✅ Done | Shared `DataTable` in `@apartments/ui`; public design-system re-exports. Admin keeps full-featured DataTable (search, pagination, virtualize) |
| Phase 6: Hooks & error handling | ✅ Done | `useConfirmModal`, `useFieldErrors` in `@apartments/ui`; admin re-exports. Public app uses `getApiErrorMessage` in 15+ files |
| Phase 7: ImageUpload | ✅ Done | Shared `ImageUpload` in `@apartments/ui` (drag-drop, onUpload/onRemove); public re-exports. Admin uses `ImageUploadControlled` from `@apartments/ui` via wrapper |
| Phase 8: Validation schemas | ✅ Done | Shared Zod schemas in `@apartments/shared`: `createListingSchema`, `updateListingSchema`, `addressSchema` |
| Phase 9: Button/Input/Badge/Modal | ✅ Done | Extracted to `packages/design-system`. Public uses shared components; admin keeps its own (different APIs/styling). See "Design-system consolidation" below |

---

## Executive Summary

| Area | Current State | Priority | Effort |
|------|---------------|----------|--------|
| **Shared types** | Good in `@apartments/shared` | — | — |
| **Error handling** | Admin: centralized; Public: ad-hoc | High | Low |
| **API clients** | Duplicated (public Axios, admin Axios+RTK) | High | Medium |
| **UI components** | Two separate design systems | High | High |
| **Duplicate code** | AuthContext, hooks, Google components | Medium | Low |
| **Validation** | Zod (public) vs class-validator (API) | Medium | Medium |
| **Loading/empty states** | Inconsistent patterns | Medium | Low |

---

## 1. Project Structure

```
realestate/
├── apps/
│   ├── api/          # NestJS 10 (Port 9002 dev / 9003 prod)
│   ├── public/       # Next.js 15 (Port 9004 dev / 9005 prod)
│   └── admin/        # React 18 + Vite 5 (Port 9000 dev / 9001 prod)
├── packages/
│   ├── api-client/   # Shared axios client, config, error parsing (NEW)
│   ├── database/     # TypeORM entities, migrations
│   ├── shared/       # Types, DTOs, i18n, formatTimeAgo, apiError, format, formatPrice
│   └── ui/           # EmptyState, ApiErrorBoundary, useAsyncData (NEW)
├── docs/
└── tests/            # Playwright E2E
```

---

## 2. Library Usage by App

### Public App (`apps/public`)

| Category | Library | Purpose |
|----------|---------|---------|
| Framework | Next.js 15, React 18 | SSR/SSG, routing |
| Styling | Tailwind, class-variance-authority, clsx, tailwind-merge | Design system |
| API | axios | REST client |
| Validation | zod | Form/API validation |
| UI | @dnd-kit, @emoji-mart, fabric, hls.js | Drag-drop, emoji, canvas, video |

### Admin App (`apps/admin`)

| Category | Library | Purpose |
|----------|---------|---------|
| Framework | React 18, Vite 5 | SPA |
| State | Redux Toolkit, react-redux | Global state |
| API | axios, RTK Query (fetchBaseQuery) | REST (dual usage) |
| Routing | react-router-dom | Client routing |
| UI | recharts | Charts |
| Realtime | socket.io-client | Notifications |
| Styling | Tailwind | Styling |

### API (`apps/api`)

| Category | Library | Purpose |
|----------|---------|---------|
| Framework | NestJS 10 | REST API |
| Database | TypeORM, pg | ORM |
| Auth | passport, passport-jwt, passport-local, bcrypt | Auth |
| Validation | class-validator, class-transformer | DTO validation |
| External | axios, Twilio, SendGrid, AWS SDK, BullMQ, ioredis | Integrations |
| Media | sharp, fluent-ffmpeg, @tensorflow/tfjs-node, nsfwjs | Processing |
| Search | @elastic/elasticsearch | Search |

### Code Reduction Opportunities

1. **Remove duplicate axios usage in admin** – Finish RTK Query migration; use RTK for all data fetching.
2. **Shared API client** – Create `packages/api-client` with base config, auth, retry, error parsing.
3. **Validation alignment** – Use Zod in frontend; keep class-validator in API; share schema definitions where possible.

---

## 3. Repeated Code & Duplicates

### 3.1 Admin Internal Duplicates (Same App)

| Item | Location 1 | Location 2 | Action |
|------|------------|------------|--------|
| AuthContext | `src/contexts/AuthContext.tsx` | `src/shared/contexts/AuthContext.tsx` | Remove `contexts/`, use `shared/` |
| apiError | `src/utils/apiError.ts` | `src/shared/utils/apiError.ts` | Consolidate to `shared/utils/` |
| usePermissions | `src/hooks/usePermissions.ts` | `src/shared/hooks/usePermissions.ts` | Use `shared/hooks/` |
| useWebSocket | `src/hooks/useWebSocket.ts` | `src/shared/hooks/useWebSocket.ts` | Use `shared/hooks/` |
| useNotificationWebSocket | `src/hooks/useNotificationWebSocket.ts` | `src/shared/hooks/useNotificationWebSocket.ts` | Use `shared/hooks/` |

### 3.2 Cross-App Duplicates (Public vs Admin)

| Component | Public | Admin | Recommendation |
|-----------|--------|-------|----------------|
| GooglePlacesAutocomplete | `shared/components/GooglePlacesAutocomplete.tsx` | `shared/components/GooglePlacesAutocomplete.tsx` | Move to `@apartments/shared` or `packages/ui` |
| EmptyState | `design-system/components/EmptyState/` | `shared/components/EmptyState.tsx` | Shared UI package |
| DataTable | `design-system/components/DataTable/` | `shared/components/DataTable.tsx` | Shared UI package |
| Button, Input, Badge, Modal | `design-system/` | `shared/components/` | Migrate admin to public design system or create shared package |
| ImageUpload | Both apps | Both apps | Shared component |

### 3.3 Error Handling

**Admin** – Centralized, used in 30+ files:

```typescript
// apps/admin/src/shared/utils/apiError.ts
getApiErrorMessage(error, fallbackMessage)
parseFieldErrors(error)
humanizeValidationMessage(rawMessage, t)
```

**Public** – Ad-hoc patterns:

```typescript
// Typical public app pattern (inconsistent)
showToast(error.message || 'Xəta baş verdi', 'error');
// vs
(response.data as any)?.message || "Failed to create listing"
```

**Recommendation:** Move `getApiErrorMessage`, `parseFieldErrors`, `humanizeValidationMessage` to `@apartments/shared` and use in both apps.

---

## 4. API Layer Analysis

### 4.1 Public API Client

- **File:** `apps/public/src/shared/libs/api/index.ts` (~2700+ lines)
- **Config:** baseURL `/api/v1`, timeout 30000, auth from `localStorage`
- **Features:** request-cache, batch-requests, retry on network errors
- **Pattern:** Large monolithic module with many endpoint helpers

### 4.2 Admin API

- **Legacy admin Axios:** Removed; admin HTTP is RTK Query in `apps/admin/src/services/` (`baseApi`, `endpoints/`).
- **RTK Query:** `apps/admin/src/api/baseApi.ts` – `fetchBaseQuery`, tag-based invalidation
- **Both used** – RTK migration in progress (see `RTK_MIGRATION_AUDIT.md`)

### 4.3 Shared Patterns (Repeated)

| Pattern | Public | Admin | Consolidation |
|---------|--------|-------|---------------|
| Base URL | `/api/v1` | `/api/v1` | Shared config |
| Timeout | 30000 | 30000 | Shared config |
| Auth header | `Bearer ${token}` | Same | Shared interceptor |
| Error shape | `response.data.message` | Same | Shared parser |

**Recommendation:** Create `packages/api-client` with:

- Axios instance (base URL, timeout, auth interceptor)
- `getApiErrorMessage` (or import from shared)
- Optional caching/batching utilities
- Support both `NEXT_PUBLIC_*` and `VITE_*` env vars

---

## 5. UI Components

### 5.1 Public Design System

**Path:** `apps/public/src/design-system/`

**Components:** Button, Input, Select, Checkbox, Radio, Card, Badge, Alert, Loading, Skeleton, Container, Grid, Stack, DataTable, EmptyState, Modal, SearchInput, ImageUpload, Progress, Switch

**Features:** class-variance-authority, Tailwind, `cn()` utility, WCAG 2.1 AA, documented in `design-system/README.md`

### 5.2 Admin Shared Components

**Path:** `apps/admin/src/shared/components/`

**Components:** Button, Input, Badge, Modal, DataTable, EmptyState, ImageUpload, ConfirmModal, PageHeader, Sidebar, Toast, DateRangePicker, GooglePlacesAutocomplete, etc.

### 5.3 Overlap & Divergence

| Component | Public | Admin | Notes |
|-----------|--------|-------|-------|
| Button | design-system | shared | Different APIs |
| Input | design-system | shared | Different APIs |
| DataTable | design-system | shared | Different implementations |
| EmptyState | design-system | shared | Different implementations |
| ImageUpload | design-system | shared | Both needed |

**Recommendation:** Choose one of:

1. **Option A:** Create `packages/ui` – extract shared components, use in both apps
2. **Option B:** Migrate admin to public design system – more work but single source of truth
3. **Option C:** Document which app "owns" each component; admin imports from public (workspace dependency)

---

## 6. Reusable Patterns to Extract

### 6.1 Hooks

| Hook | Purpose | Current | Target |
|------|---------|---------|--------|
| `useAsyncData<T>` | loading, error, retry, refetch | Ad-hoc `useState` | `@apartments/shared` |
| `usePagedQuery` | Pagination | Admin has it | Shared |
| `useConfirmModal` | Confirm dialogs | Admin has it | Shared |
| `useFieldErrors` | Form validation errors | Admin | Shared |

### 6.2 Utilities

| Utility | Purpose | Current | Target |
|---------|---------|---------|--------|
| `formatPrice` | AZN formatting | Scattered | `@apartments/shared` |
| `formatDate` | Date formatting | `formatTimeAgo` exists | Extend shared |
| `getApiErrorMessage` | Error parsing | Admin only | `@apartments/shared` |
| `parseFieldErrors` | Field-level errors | Admin only | `@apartments/shared` |

### 6.3 Components

| Component | Purpose | Current | Target |
|-----------|---------|---------|--------|
| `ApiErrorBoundary` | Global API error handling | None | Shared |
| `ListingCard` | Listing preview | Both apps (different) | Shared |
| `EmptyState` | Empty list/state | Both apps (different) | Shared |

---

## 7. Professional Best Practices

### 7.1 Error Handling

- **Do:** Use `getApiErrorMessage(error, fallback)` everywhere for consistent UX
- **Do:** Use `parseFieldErrors` for form validation display
- **Do:** Use `humanizeValidationMessage` for localized validation messages
- **Don't:** Use `error.message` or `error.response?.data?.message` directly in UI

### 7.2 API Client

- **Do:** Single source of truth for base URL, timeout, auth
- **Do:** Centralized error parsing in response interceptor
- **Do:** Retry logic for transient network errors
- **Don't:** Duplicate axios config across apps

### 7.3 State Management

- **Admin:** Prefer RTK Query over raw Axios for data fetching
- **Public:** Consider React Query/SWR for server state (instead of raw Axios)
- **Both:** Use `@apartments/shared` for types

### 7.4 Validation

- **API:** class-validator DTOs (source of truth)
- **Frontend:** Zod schemas aligned with DTOs
- **Recommendation:** Generate or manually sync Zod schemas from DTOs

### 7.5 Component Reuse

- **Do:** Use design system components (Button, Input, Card, etc.)
- **Do:** Compose with variants instead of one-off components
- **Don't:** Create duplicate implementations in each app

### 7.6 Loading & Empty States

- **Do:** Standardize skeleton patterns
- **Do:** Use `EmptyState` component consistently
- **Do:** Create `useAsyncState` or similar for loading/error/retry

---

## 8. Implementation Roadmap

### Phase 1: Quick Wins (1–2 days)

1. Remove admin duplicates: delete `contexts/AuthContext.tsx`, `hooks/usePermissions.ts`, etc.; update imports to `shared/`
2. Move `getApiErrorMessage`, `parseFieldErrors`, `humanizeValidationMessage` to `@apartments/shared`
3. Use shared error utils in public app

### Phase 2: API Consolidation (3–5 days)

1. Create `packages/api-client` with shared axios config
2. Add error parsing, auth interceptor, retry logic
3. Migrate public and admin to use it (or use as reference)

### Phase 3: UI Consolidation (1–2 weeks)

1. Decide: shared `packages/ui` vs migrate admin to public design system
2. Extract shared components (EmptyState, DataTable, GooglePlacesAutocomplete)
3. Add `formatPrice`, `formatDate` to shared

### Phase 4: Patterns & Hooks (1 week)

1. Add `useAsyncData`, `usePagedQuery` to shared
2. Add `ApiErrorBoundary`
3. Standardize loading/empty/error patterns

---

## 8.1 Design-system Consolidation (Button, Input, Badge, Modal)

**Status:** ✅ Implemented (March 2026).

**Current state:** `packages/design-system` contains Button, Input, Badge, Modal. Public app re-exports from it. Admin keeps its own components (different APIs: icon, iconPosition, responsive, tooltip; different styling: gradients, rounded-xl).

**Implementation:**
- `packages/design-system` – Button, Input, Badge, Modal, cn, ConfirmModal
- Public design-system `Button` wraps shared Button with Next.js `LinkComponent`
- Public design-system `Input`, `Badge`, `Modal` re-export from `@apartments/design-system`
- Consuming apps must extend Tailwind with theme tokens (primary, error, success, vip, premium, marked, gradients, shadows)

**Admin migration:** Optional future work. Admin has different API (icon vs leftIcon/rightIcon, iconOnly, responsive, tooltip, disabledReason) and styling.

---

## 9. Documentation Index

| Doc | Purpose |
|-----|---------|
| [docs/README.md](./README.md) | Platform overview, architecture |
| [docs/BUSINESS_FLOWS.md](./BUSINESS_FLOWS.md) | Business flows |
| [docs/PAID_SERVICES.md](./PAID_SERVICES.md) | External services |
| [docs/api/](./api/) | API docs (AUTH, LISTINGS, etc.) |
| [docs/views/public/](./views/public/) | Public app views |
| [docs/views/admin/ADMIN_PANEL.md](./views/admin/ADMIN_PANEL.md) | Admin panel |
| [apps/public/src/design-system/README.md](../../apps/public/src/design-system/README.md) | Public design system |
| [apps/admin/RTK_MIGRATION_AUDIT.md](../../apps/admin/RTK_MIGRATION_AUDIT.md) | RTK migration status |

---

## 10. Summary Table

| Area | Current | Recommendation |
|------|---------|----------------|
| Shared types | `@apartments/shared` | Add error parsing, validation schemas |
| API clients | Axios (public), Axios+RTK (admin) | Shared client package; finish RTK in admin |
| UI components | Two design systems | Shared UI package or migrate admin |
| Duplicates | AuthContext, hooks, Google components | Remove; use shared implementations |
| Error handling | Admin: centralized; Public: ad-hoc | Move to shared; use everywhere |
| Validation | Zod (public), class-validator (API) | Align schemas; share where possible |
| Loading/empty | Inconsistent | `useAsyncState`, shared EmptyState |
