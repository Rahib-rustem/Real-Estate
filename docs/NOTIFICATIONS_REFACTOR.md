# Notifications System – Refactor Summary

## Overview

Optimizations applied to the messages/notifications system across public app, admin panel, and API. **Login and auth flow unchanged.**

## Changes Made

### 1. Shared `formatTimeAgo` Utility (`packages/shared`)

- **File:** `packages/shared/src/utils/formatTimeAgo.ts`
- **Purpose:** Single implementation for relative time (e.g. "2 min ago", "3 hours ago")
- **Usage:** Public app, admin panel
- **API:** `formatTimeAgo(date, labels?)` – optional i18n labels for localization

### 2. Removed Duplicate WebSocket Hooks (Admin)

- **Removed:** `useNotificationWebSocket` (raw WebSocket – legacy, unused)
- **Kept:** `useNotificationSocketIO` (Socket.IO – used by API)
- **Files removed:** `apps/admin/src/shared/hooks/useNotificationWebSocket.ts`, `apps/admin/src/hooks/useNotificationWebSocket.ts`
- **Updated:** `apps/admin/src/shared/hooks/index.ts`, README files

### 3. Refactored Components to Use Shared Utility

| Component              | App    | Change                                                           |
| ---------------------- | ------ | ---------------------------------------------------------------- |
| `NotificationBell`     | Public | Uses `formatTimeAgo` from `@apartments/shared` with `t()` labels |
| `NotificationDropdown` | Admin  | Uses `formatTimeAgo` with `t('common.*')` labels                 |
| `AllNotificationsView` | Admin  | Uses `formatTimeAgo`                                             |
| `AuditLogsView`        | Admin  | `formatRelativeTime` uses `formatTimeAgo`                        |

### 4. Documentation

- Admin hooks README updated to document `useNotificationSocketIO` only
- This doc added for future reference

## Architecture (Unchanged)

| System                  | Storage                  | API                        | Real-time | Public UI        | Admin UI           |
| ----------------------- | ------------------------ | -------------------------- | --------- | ---------------- | ------------------ |
| Admin notifications     | `admin_notifications`    | `/api/admin/notifications` | Socket.IO | —                | NotificationButton |
| Customer notifications  | `customer_notifications` | `/api/notifications`       | —         | Not used         | —                  |
| Listing status (public) | Derived from listings    | `/listings/my/listings`    | —         | NotificationBell | —                  |
| Support messages        | `ticket_messages`        | Support API                | —         | —                | SupportTicketsView |

## Best Practices Applied

1. **DRY:** Shared `formatTimeAgo` instead of 4+ local implementations
2. **Single source of truth:** `packages/shared` for cross-app utilities
3. **No breaking changes:** Auth, login, and notification flows unchanged
4. **i18n support:** Labels passed from each app’s `t()` function
5. **Cleanup:** Removed unused legacy WebSocket hook

## Future Recommendations

1. **Customer notifications:** Use `/api/notifications` in the public app for package, agency, and balance notifications
2. **Shared notification types:** Add `AdminNotification` and `CustomerNotification` DTOs to `packages/shared` or `@apartments/database`
3. **Admin API consolidation:** Notifications use RTK Query under `apps/admin/src/services/endpoints/notifications/` (legacy `lib/api.ts` removed).
