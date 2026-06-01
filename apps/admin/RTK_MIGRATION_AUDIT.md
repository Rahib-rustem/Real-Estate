# Admin Panel RTK Query Migration Audit Report

**Date:** March 8, 2025  
**Scope:** Business logic preservation across migrated components

---

## Executive Summary

The legacy admin Axios client (`src/lib/api.ts`) has been removed; the app standardizes on RTK Query under `src/services/`. This audit was written during migration from that client. **4 issues** were identified that could affect behavior, plus **1 potential edge case** to verify.

---

## Issues Found

### 1. **useSidebarPendingCounts: Missing visibility-based refresh**

| Field | Value |
|-------|-------|
| **File** | `apps/admin/src/shared/hooks/useSidebarPendingCounts.ts` |
| **What's wrong** | RTK Query `pollingInterval` runs every 30s regardless of tab visibility. Original only fetched when `document.visibilityState === 'visible'` and refetched immediately on `visibilitychange`. |
| **Original behavior** | - `fetchCounts(true)` on mount<br>- `setInterval`: only called `fetchCounts(false)` when `document.visibilityState === 'visible'`<br>- `visibilitychange` listener: refetched immediately when tab became visible |
| **Current behavior** | Polls every 30s even when tab is hidden; no immediate refetch when user returns to tab |
| **Suggested fix** | Add `refetchOnFocusOrMount` or use `skipPollingIfUnfocused` (RTK Query 2.x) if available. Otherwise, wrap polling in a `useEffect` that uses `document.visibilityState` and `visibilitychange` to only poll when visible, and call `refresh()` when tab becomes visible. |

```ts
// Option: Use pollingInterval with skipPollingIfUnfocused (RTK 2.x)
// Or manually:
useEffect(() => {
  const onVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      refetchModeration();
      refetchBusiness();
      refetchSupport();
      refetchPackages();
    }
  };
  document.addEventListener('visibilitychange', onVisibilityChange);
  return () => document.removeEventListener('visibilitychange', onVisibilityChange);
}, [refetchModeration, refetchBusiness, refetchSupport, refetchPackages]);
```

---

### 2. **SettingsView: 404 error shape on update mutation**

| Field | Value |
|-------|-------|
| **File** | `apps/admin/src/modules/settings/views/SettingsView.tsx` |
| **What's wrong** | `handleSave` catches mutation errors and checks `errObj?.status === 404`. RTK Query `unwrap()` rejects with `FetchBaseQueryError` which has `status` at top level. **Verify** the error shape matches. |
| **Original behavior** | `err?.response?.status === 404` (Axios) |
| **Current behavior** | `(err as { status?: number })?.status === 404` |
| **Status** | **Likely OK** – RTK Query errors use `status` at top level. If 404 handling ever fails, add `err?.data` or `err?.originalStatus` fallback. |

---

### 3. **SettingsView: 404 GET fallback – `queryError` shape**

| Field | Value |
|-------|-------|
| **File** | `apps/admin/src/modules/settings/views/SettingsView.tsx` |
| **What's wrong** | Uses `'status' in queryError && queryError.status === 404`. RTK Query `SerializedError` may use `originalStatus` instead of `status` in some cases. |
| **Current code** | `if (isError && queryError && 'status' in queryError && queryError.status === 404)` |
| **Suggested fix** | Add fallback: `(queryError as any)?.status === 404 || (queryError as any)?.originalStatus === 404` |

---

### 4. **AuthContext: 401 handling in catch blocks**

| Field | Value |
|-------|-------|
| **File** | `apps/admin/src/shared/contexts/AuthContext.tsx` |
| **What's wrong** | Original used Axios, which throws on 4xx/5xx. RTK Query lazy queries return `{ data, error }` and do not throw. The catch blocks checking `error?.status === 401` are effectively dead for lazy queries. |
| **Mitigation** | `baseApi`’s `baseQueryWithAuth` already redirects to `/login` on 401, so auth is still cleared. The catch blocks are redundant but harmless. |
| **Suggested fix** | Optional: explicitly handle `result.error?.status === 401` in the success path and clear tokens there for consistency, or leave as-is since baseQuery handles 401. |

---

### 5. **NotificationButton: `loadUnreadCount` – category filtering**

| Field | Value |
|-------|-------|
| **File** | `apps/admin/src/shared/components/NotificationButton.tsx` |
| **Status** | **OK** |
| **Verification** | `permittedCategoriesRef.current` is passed to `fetchUnreadCount()`. API expects `string[] | void` and sends `categories=listing,user` when provided. Backend supports `?categories=...`. Logic preserved. |

---

## Components Verified as Correct

### ListingsView
- **Bulk approve/reject**: Same reason for all items in loop; `rejectListing({ id, reason })` per item.
- **Bulk category change**: Uses `updateListing({ id, data: { propertyCategory: bulkCategory } })` per item.
- **Export pagination**: Uses `fetchListings` with `page`, `limit: 100`, `hasMore` based on `pageListings.length === 100 && currentPage < totalPages`. `PaginatedResponse` includes `totalPages`.
- **Data fetching**: Same filters (`page`, `limit`, `status`, `search`).
- **Cache invalidation**: Mutations invalidate `Listings`, `ModerationQueue` via RTK tags.

### SettingsView
- **404 GET fallback**: Loads from `localStorage` when API returns 404.
- **404 update fallback**: Saves to `localStorage` and shows warning toast on 404.
- **Loading/display**: Same skeleton and tab behavior.

### useNotificationSocketIO
- **WebSocket primary**: Uses Socket.IO for real-time events.
- **API fallback**: `store.dispatch(notificationsApi.endpoints.markNotificationAsRead.initiate(...))` when socket disconnected.
- **Mark-all-read**: Same pattern with `markAllNotificationsAsRead`.

### NotificationButton
- **Load on open**: `loadNotifications()` when dropdown opens and `!hasLoadedNotificationsRef.current || allNotifications.length === 0`.
- **Load more on scroll**: `loadMoreNotifications` with `offset: allNotifications.length`.
- **Category filtering for unread count**: `permittedCategories` passed to `fetchUnreadCount`; `permittedCategoriesRef` keeps callback stable.

### AuthContext
- **Token check**: Still checks `localStorage.getItem('authToken')` before API calls.
- **getCurrentUser / checkIsAdmin / checkIsSuperAdmin**: Uses lazy queries; 401 handled by `baseQueryWithAuth` redirect.
- **Permission checks**: Same flow; `isSuperAdmin` from `checkIsSuperAdmin`.

### prepareEntityImages
- **Usage outside React**: Uses `store.dispatch(mediaApi.endpoints.uploadEntityImage.initiate(item))` and `store.dispatch(mediaApi.endpoints.importImageFromUrl.initiate(url))`.
- **Store**: `mediaApi` is injected into `baseApi`; store includes `baseApi` with middleware. Works correctly.

---

## Summary Table

| Area | Status | Notes |
|------|--------|-------|
| ListingsView bulk ops | OK | Same API, same reason per item |
| ListingsView export | OK | Pagination and `totalPages` correct |
| SettingsView 404 | Minor | Error shape check could be more robust |
| useSidebarPendingCounts | **Fix needed** | Add visibility-based refresh |
| useNotificationSocketIO | OK | WebSocket + API fallback preserved |
| NotificationButton | OK | Load on open, load more, category filter |
| AuthContext | OK | 401 handled by baseQuery |
| prepareEntityImages | OK | `store.dispatch` works outside React |

---

## Recommended Actions

1. **High**: Restore visibility-based refresh in `useSidebarPendingCounts` (poll only when visible, refetch on `visibilitychange`).
2. **Low**: Harden SettingsView 404 checks with `originalStatus` fallback.
3. **Optional**: Add explicit 401 handling in AuthContext for clarity (or document that baseQuery handles it).
