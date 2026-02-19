# View: Admin Panel

## Overview

React 18 + Vite admin dashboard. SPA with react-router. Port 9000 (dev) / 9001 (prod).

**Location:** `apps/admin/src/`

## Pages & Modules

| Page | Route | Module | Status |
|------|-------|--------|:------:|
| **Dashboard** | `/` | `pages/Home.tsx` | ✅ |
| **Listings** | `/listings` | `modules/listings/views/ListingsView.tsx` | ✅ |
| **Listing Detail** | `/listings/:id` | `modules/listings/views/ListingDetailView.tsx` | ✅ |
| **Moderation Queue** | `/moderation` | `modules/moderation/views/ModerationQueueView.tsx` | ✅ |
| **Users** | `/users` | `modules/users/views/UsersView.tsx` | ✅ |
| **User Management** | `/users/:id` | `modules/users/views/UserManagementView.tsx` | ✅ |
| **Admin Users** | `/admin-users` | `modules/users/views/AdminUsersView.tsx` | ✅ |
| **Agencies** | `/agencies` | `modules/agencies/views/AgenciesView.tsx` | ✅ |
| **Complexes** | `/complexes` | `modules/residential/views/ResidentialComplexesView.tsx` | ✅ |
| **Business Apps** | `/business-applications` | `modules/business-applications/views/BusinessApplicationsView.tsx` | ✅ |
| **Packages** | `/packages` | `modules/packages/views/PackagesView.tsx` | ✅ |
| **Balances** | `/balances` | `modules/packages/views/BalancesView.tsx` | ✅ |
| **Promotions** | `/promotions` | `modules/promotions/views/PromotionsView.tsx` | ✅ |
| **Transactions** | `/transactions` | `modules/transactions/views/TransactionsView.tsx` | ✅ |
| **Trials** | `/trials` | `modules/trials/views/TrialsView.tsx` | ✅ |
| **Statistics** | `/statistics` | `modules/statistics/views/StatisticsView.tsx` | ✅ |
| **Locations** | `/locations` | `modules/locations/views/LocationsView.tsx` | ✅ |
| **Taxonomy** | `/taxonomy` | `modules/taxonomy/views/TaxonomyView.tsx` | ✅ |
| **CMS** | `/cms` | `modules/cms/views/CMSView.tsx` | ✅ |
| **Support Tickets** | `/support` | `modules/support/views/SupportTicketsView.tsx` | ✅ |
| **Notifications** | `/notifications` | `modules/notifications/views/AllNotificationsView.tsx` | ✅ |
| **Newsletter** | `/newsletter` | `modules/newsletter/views/NewsletterSubscribersView.tsx` | ✅ |
| **Audit Logs** | `/audit-logs` | `modules/audit/views/AuditLogsView.tsx` | ✅ |
| **Roles & Permissions** | `/roles` | `modules/permissions/views/RolesPermissionsView.tsx` | ✅ |
| **Settings** | `/settings` | `modules/settings/views/SettingsView.tsx` | ✅ |
| **Login** | `/login` | `pages/Login.tsx` | ✅ |

## Promotions Module (detail)

| Tab | Component | Features |
|-----|-----------|----------|
| Active Promotions | `ActivePromotions.tsx` | List, deactivate, extend, refund |
| Featured Management | `FeaturedManagement.tsx` | Manage homepage featured listings |
| Pricing Config | `PricingConfiguration.tsx` | Update promotion prices |
| Analytics | `PromotionAnalyticsTab.tsx` | Revenue, conversion stats |
| Refund History | `RefundHistory.tsx` | All refunds |

## Transactions Module (detail)

| Tab | Component | Features |
|-----|-----------|----------|
| Transactions List | `TransactionsList.tsx` | All transactions |
| Personal Account | `PersonalAccountTransactions.tsx` | Personal account history |
| Payment Intents | `PaymentIntentsTab.tsx` | Pending payments |
| Refunds | `RefundsManagement.tsx` | Refund management |
| Disputes | `DisputesManagement.tsx` | Transaction disputes |
| Analytics | `TransactionsAnalytics.tsx` | Revenue analytics |
| Webhook Logs | `WebhookLogsTab.tsx` | Payment webhook history |

## Shared Components

| Component | Purpose |
|-----------|---------|
| `DataTable` | Reusable table with pagination, sorting, filtering |
| `Modal` / `ConfirmModal` | Dialog windows |
| `PageHeader` | Page title + actions |
| `Badge` / `Alert` | Status indicators |
| `Card` / `Tabs` | Layout components |
| `Sidebar` | Navigation sidebar |
| `NotificationDropdown` | Admin notification bell |
| `DateRangePicker` | Date range filter |
| `ImageUpload` | Image upload widget |
| `GooglePlacesAutocomplete` | Location search |

## Contexts

| Context | Purpose |
|---------|---------|
| `AuthContext` | Admin JWT auth state |
| `I18nContext` | Language switching (AZ/EN/RU) |
| `ToastContext` | Toast notifications |

## Status: COMPLETE (26 pages)

All admin pages implemented with full CRUD operations.
