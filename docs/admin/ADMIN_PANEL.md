# Admin Panel Overview

## ✅ Purpose
- 🧭 Single admin UI for moderation, users, listings, promotions, transactions, CMS, locations, support tickets, and settings.
- 🔐 Auth-gated routes via `ProtectedRoute`, with token handling in `apps/admin/src/contexts/AuthContext.tsx`.
- 🌍 i18n handled by `I18nContext` (AZ/RU/EN).

## 🧱 App Structure
- 📌 Entry: `apps/admin/src/App.tsx`
- 🧩 Core components: `apps/admin/src/components/*`
- 🗂 Pages (routes): `apps/admin/src/pages/*`
- 🔌 API client: `apps/admin/src/lib/api.ts`
- 🧭 Sidebar + layout: `apps/admin/src/components/Sidebar.tsx`

## 🛣 Route Map (App.tsx)
- 🔑 Auth: `/login`, `/register`
- 📊 Dashboard: `/statistics`
- 🧹 Moderation: `/moderation-queue`
- 🧾 Audit Logs: `/audit-logs`
- 🏢 Agencies: `/agencies`
- 👤 Users: `/users`
- 🧑‍💼 Admin Users: `/admin-users`
- 🧩 Roles/Permissions: `/roles-permissions`
- 🗺 Locations: `/locations`
- 🏘 Listings: `/listings`, `/listings/:id`
- 🔔 Notifications: `/notifications`
- 🚀 Promotions: `/promotions`
- 💳 Transactions: `/transactions`
- 📝 CMS: `/cms`
- ⚙️ Settings: `/settings`
- 🧬 Taxonomy: `/taxonomy`
- 🧑‍🔧 User Management: `/user-management`
- 🎫 Support Tickets: `/support-tickets`
- 🏗 Residential Complexes: `/residential-complexes`
- 📰 Newsletter Subscribers: `/newsletter-subscribers`

## 🔌 API Usage Map (apps/admin/src/lib/api.ts)

### 🔐 Auth & Session
- `/auth/admin/register`, `/auth/admin/login`, `/auth/admin/forgot-password`, `/auth/admin/reset-password`
- `/users/me`, `/admin/me/is-admin`, `/admin/me/is-super-admin`, `/admin/me/permissions`

### 🔔 Notifications
- `/admin/notifications`, `/admin/notifications/unread-count`
- `/admin/notifications/:id/read`, `/admin/notifications/read-all`

### 🧹 Moderation & Listings
- `/admin/moderation-queue`, `/admin/moderation-stats`
- `/listings`, `/listings/:id`, `/admin/listings/:id/approve`, `/admin/listings/:id/reject`
- `/admin/listings/bulk-delete`

### 👥 Users & Tiers
- `/admin/public-users`, `/admin/public-users/:id`, `/admin/public-users/bulk-delete`
- `/admin/users/:id/upgrade-tier`, `/admin/user-tier-stats`
- User activity/suspension/communications: `/admin/users/:id/*`

### 🧑‍💼 Admin Users & Roles
- `/admin/admin-users`, `/admin/admin-users/:id`, `/admin/admin-users/with-role`
- `/admin/roles`, `/admin/roles/:id/permissions`, `/admin/permissions`

### 🏢 Agencies
- `/admin/agencies`, `/admin/agencies/:id`
- `/admin/agencies/:id/members/:customerId`
- `/admin/agencies/agents/available`, `/admin/agencies/agents/search`
- `/admin/agencies/:id/join-requests`

### 🗺 Locations
- `/locations/cities`, `/locations/districts`, `/locations/townships`
- Admin write: `/locations/admin/*`

### 💳 Transactions
- `/admin/transactions`, `/admin/transactions/analytics`
- `/admin/transactions/refunds`, `/admin/transactions/disputes`, `/admin/transactions/disputes/stats`

### 🧾 Audit & Analytics
- `/admin/audit-logs`
- `/admin/statistics`, `/admin/statistics/advanced`, `/admin/statistics/export`

### 🎫 Support Tickets
- `/admin/support-tickets`, `/admin/support-tickets/:id`
- Messages: `/admin/support-tickets/:id/messages`
- Categories: `/admin/support-tickets/categories/*`
- Templates: `/admin/support-tickets/templates/*`

### 📝 CMS
- Pages: `/admin/cms/pages/*`
- Banners: `/admin/cms/banners/*`
- Email templates: `/admin/cms/email-templates/*`
- SMS templates: `/admin/cms/sms-templates/*`

### ⚙️ Settings & Taxonomy
- `/admin/settings`
- `/admin/taxonomy/items`

### 🏗 Residential Complexes
- `/admin/residential-complexes/*`

### 📰 Newsletter
- `/newsletter/subscribers`, `/newsletter/stats`, `/newsletter/subscribers/:id/approve`

## 🧩 Shared UI Patterns
- 📋 Tables: `DataTable` supports search, filters, column picker, saved views (filters + columns), pagination, and row virtualization for large lists.
- 🧪 Loading/empty: `Skeleton` + `EmptyState` with inline error banners + retry actions in tables.
- 🧱 Layout: `Card`, `PageHeader`, `Tabs`, `Modal`, `ConfirmModal`.

## 🔒 Auth & Permissions
- 🔐 Tokens stored in `localStorage` (auth + refresh).
- 🧭 Client-side guard at `ProtectedRoute`.
- ✅ Permission checks via `usePermissions` hook.
- 🏷️ Permission badges rendered in headers when routes declare `requiredPermission` or `requireSuperAdmin`.

## 🌍 i18n
- ✅ Translation keys in `packages/shared/src/i18n/translations/*`.
- 🧭 Language preference stored in `localStorage`.

## 📌 Notes
- 🧩 All API calls go through Axios instance with auth interceptor.
- 🧭 Admin pages expect JSON responses; pagination uses `page`, `limit`, `total`.
- ⚡ GET requests use in-memory caching + per-endpoint cancellation for fast filter/page changes.
- 📈 Dev-only API logging + admin action tracking + error grouping are available in the browser console.
