# View: Admin Panel

> Complete reference for the admin dashboard — all 26+ pages, routing, permissions, shared components, contexts, and module details.

**Location:** `apps/admin/src/`
**Stack:** React 18 + Vite + react-router-dom
**Port:** 9000 (dev) / 9001 (prod)

---

## Table of Contents

1. [Architecture](#1-architecture)
2. [App Shell & Routing](#2-app-shell--routing)
3. [Authentication](#3-authentication)
4. [Dashboard (Home)](#4-dashboard-home)
5. [Listings Module](#5-listings-module)
6. [Moderation Queue](#6-moderation-queue)
7. [Users Module](#7-users-module)
8. [Agencies Module](#8-agencies-module)
9. [Residential Complexes](#9-residential-complexes)
10. [Business Applications](#10-business-applications)
11. [Packages Module](#11-packages-module)
12. [Balances Module](#12-balances-module)
13. [Promotions Module](#13-promotions-module)
14. [Transactions Module](#14-transactions-module)
15. [Trials Module](#15-trials-module)
16. [Statistics Module](#16-statistics-module)
17. [Locations Module](#17-locations-module)
18. [Taxonomy Module](#18-taxonomy-module)
19. [CMS Module](#19-cms-module)
20. [Support Tickets](#20-support-tickets)
21. [Notifications Module](#21-notifications-module)
22. [Newsletter Module](#22-newsletter-module)
23. [Audit Logs](#23-audit-logs)
24. [Roles & Permissions](#24-roles--permissions)
25. [Settings Module](#25-settings-module)
26. [Shared Components](#26-shared-components)
27. [Contexts](#27-contexts)
28. [Shared Hooks](#28-shared-hooks)

---

## 1. Architecture

### Directory Structure

```
apps/admin/src/
├── App.tsx                    ← Root: providers, routing, layout shell
├── pages/                     ← Thin page wrappers (import views)
├── modules/
│   ├── listings/              ← ListingsView, ListingDetailView, components
│   ├── moderation/            ← ModerationQueueView, ListingDetailModal
│   ├── users/                 ← UsersView, AdminUsersView, UserManagementView
│   ├── agencies/              ← AgenciesView, components
│   ├── residential/           ← ResidentialComplexesView
│   ├── business-applications/ ← BusinessApplicationsView
│   ├── packages/              ← PackagesView, BalancesView
│   ├── promotions/            ← PromotionsView (5 tabs)
│   ├── transactions/          ← TransactionsView (7 tabs)
│   ├── trials/                ← TrialsView
│   ├── statistics/            ← StatisticsView (charts, analytics)
│   ├── locations/             ← LocationsView
│   ├── taxonomy/              ← TaxonomyView
│   ├── cms/                   ← CMSView
│   ├── support/               ← SupportTicketsView
│   ├── notifications/         ← AllNotificationsView
│   ├── newsletter/            ← NewsletterSubscribersView
│   ├── audit/                 ← AuditLogsView
│   ├── permissions/           ← RolesPermissionsView
│   └── settings/              ← SettingsView (5 tabs)
├── shared/
│   ├── components/            ← DataTable, Modal, Sidebar, PageHeader, etc.
│   ├── contexts/              ← AuthContext, I18nContext, ToastContext
│   ├── hooks/                 ← usePermissions, usePagedQuery, useConfirmModal
│   └── utils/                 ← apiError, export, validation
└── lib/
    └── api.ts                 ← API client with all endpoints
```

### Provider Stack

```
<I18nProvider>           ← AZ/EN/RU translations, localStorage persistence
  <ErrorBoundary>        ← Global error catch
    <AuthProvider>       ← JWT auth, login/logout, user state, permissions
      <ToastProvider>    ← Toast notifications queue
        <AppContent />   ← Router + Layout
      </ToastProvider>
    </AuthProvider>
  </ErrorBoundary>
</I18nProvider>
```

---

## 2. App Shell & Routing

### Layout

```
[Sidebar (fixed, 256px)] [Main Content Area]
                          ├── Header (sticky, glassmorphism)
                          │   ├── Mobile menu button (lg:hidden)
                          │   ├── LanguageSwitcher
                          │   ├── NotificationButton
                          │   └── Profile dropdown (name, role, settings, logout)
                          └── <main> (Suspense + Routes)
```

Auth pages (`/login`, `/register`) render without sidebar/header.

### Route Table

| Route | Component | Permission | Access |
|-------|-----------|-----------|--------|
| `/` | `Home` | — | Any admin |
| `/statistics` | `Statistics` (lazy) | `statistics.read` | Permission |
| `/moderation-queue` | `ModerationQueue` | `moderation_queue.read` | Permission |
| `/listings` | `Listings` | `listings.read` | Permission |
| `/listings/:id` | `ListingDetail` | `listings.read` | Permission |
| `/agencies` | `Agencies` | `agencies.read` | Permission |
| `/users` | `Users` | `users.read` | Permission |
| `/admin-users` | `AdminUsers` | — | Super Admin |
| `/roles-permissions` | `RolesPermissions` | — | Super Admin |
| `/locations` | `Locations` | `locations.read` | Permission |
| `/notifications` | `AllNotifications` | — | Any admin |
| `/promotions` | `Promotions` | `listings.read` | Permission |
| `/packages` | `Packages` | `listings.read` | Permission |
| `/balances` | `Balances` | `listings.read` | Permission |
| `/trials` | `Trials` | `listings.read` | Permission |
| `/transactions` | `Transactions` (lazy) | `listings.read` | Permission |
| `/cms` | `CMS` (lazy) | `listings.read` | Permission |
| `/settings` | `Settings` | `settings.manage` | Permission |
| `/taxonomy` | `Taxonomy` | `taxonomy.manage` | Permission |
| `/user-management` | `UserManagement` | `user_management.read` | Permission |
| `/support-tickets` | `SupportTickets` | `support.read` | Permission |
| `/residential-complexes` | `ResidentialComplexes` | `listings.read` | Permission |
| `/newsletter-subscribers` | `NewsletterSubscribers` | `newsletter_subscribers.read` | Permission |
| `/business-applications` | `BusinessApplications` | `business_applications.read` | Permission |
| `/login` | `Login` | — | Public |
| `/register` | `Register` | — | Public |
| `/500` | `ServerError` | — | Public |
| `*` | `NotFound` | — | Public |

### Lazy-Loaded Routes

Three heavy pages use `React.lazy()` for code splitting:
- `Statistics` (recharts dependency)
- `CMS`
- `Transactions`

### ProtectedRoute

```typescript
<ProtectedRoute requiredPermission="listings.read">
  <Listings />
</ProtectedRoute>

<ProtectedRoute requireSuperAdmin>
  <AdminUsers />
</ProtectedRoute>
```

- Checks `isAuthenticated` from AuthContext
- Checks permission via `usePermissions()` hook
- Redirects to `/login` with `from` state for post-login redirect

---

## 3. Authentication

### Admin Login

**Route:** `/login`

**Auth Type:** Mobile number + password (not OTP like public site)

### State

```typescript
mobileNumber: string
password: string
loading: boolean
error: string | null
showForgotPassword: boolean
resetCodeSent: boolean
resetCode: string
newPassword: string
confirmNewPassword: string
```

### Login Flow

```
1. Enter mobile number + password
2. Validate mobile format (isValidMobile)
3. login(mobileNumber, password) → AuthContext
4. Success → redirect to saved location or /
5. Error → show localized error message
```

### Forgot Password Flow

```
1. Click "Forgot Password?"
2. Enter mobile number → forgotPassword(mobile) API
3. Dev mode: shows reset code in blue banner
4. Enter reset code + new password + confirm password
5. resetPassword(mobile, code, newPassword)
6. Success toast + return to login form
```

### Password Validation

- Minimum 8 characters
- Passwords must match (new + confirm)

### Auto-Redirect

If already authenticated, redirects to `/` on mount.

---

## 4. Dashboard (Home)

**Route:** `/`

### Sections

#### 1. Welcome Header

"Xoş gəlmisiniz, {displayName}" + platform description

#### 2. Pending Items KPI Cards (4 cards, 2x2 grid)

| Card | Data Source | Gradient |
|------|-----------|----------|
| Moderation Queue | `pendingCounts.moderationQueue` | Violet → Purple |
| Business Applications | `pendingCounts.businessApplications` | Amber → Orange |
| Support Tickets | `pendingCounts.supportTickets` | Sky → Blue |
| Packages | `pendingCounts.packageSubscriptions` | Emerald → Teal |

Each card: icon, count (3xl bold), label, "View all →" link.

#### 3. Platform Statistics (4 stat cards)

| Stat | API Field |
|------|----------|
| Total Listings | `stats.listings.total` |
| Active Users | `stats.users.total` |
| Total Agencies | `stats.agencies.total` |
| Residential Complexes | `stats.residentialComplexes.total` |

#### 4. Quick Access (left column)

Feature links with permission check:
- Statistics → `/statistics`
- Moderation Queue → `/moderation-queue`
- Agencies → `/agencies`
- Users → `/users`

#### 5. Recent Activity (right column, 2/3 width)

Last 5 listings from moderation queue with status badges. Links to `/listings/{id}`.

#### 6. Primary Action Buttons

- "View Statistics" → `/statistics`
- "Browse Listings" → `/moderation-queue`

### API Calls

| Function | Purpose |
|----------|---------|
| `getStatistics()` | Platform-wide stats |
| `getModerationQueue(undefined, 1, 5)` | Recent 5 listings |
| `useSidebarPendingCounts()` | Pending item counts |

---

## 5. Listings Module

**Route:** `/listings`

### Features

| Feature | Detail |
|---------|--------|
| DataTable | Paginated, searchable, sortable |
| Status filter | All, Pending, Published, Rejected, Expired, Draft |
| Search | By title (debounced) |
| Pagination | Configurable page size (10/25/50) |
| Bulk operations | Select multiple → bulk delete, approve, reject, change status, change category |
| CRUD | Create modal, edit modal, delete with confirm |
| Export | CSV download |

### Table Columns

| Column | Content |
|--------|---------|
| Select | Checkbox for bulk operations |
| Title | Listing title (link to detail) |
| Status | Color-coded badge |
| Category | Property category |
| Type | Sale / Rent |
| Price | Formatted AZN |
| Owner | Contact name |
| Date | Created date |
| Actions | Edit, Delete, Approve, Reject |

### Listing Detail Page

**Route:** `/listings/:id`

Full listing detail with:
- All property fields
- Image gallery
- Location/map
- Owner information
- Status history
- Validation history
- Admin actions (approve, reject, edit, delete)

### API Calls

| Function | Purpose |
|----------|---------|
| `getAllListings({ page, limit, status, search })` | Paginated listing fetch |
| `createListing(dto)` | Create listing |
| `updateListing(id, dto)` | Update listing |
| `deleteListing(id)` | Delete listing |
| `bulkDeleteListings(ids)` | Bulk delete |
| `approveListing(id)` | Approve listing |
| `rejectListing(id, reason)` | Reject with reason |

---

## 6. Moderation Queue

**Route:** `/moderation-queue`

### Features

| Feature | Detail |
|---------|--------|
| Status filter | Pending (default), All, Published, Rejected |
| Pagination | 20 per page |
| Detail modal | Full listing preview without leaving queue |
| Validation history | Per-listing moderation history |
| Approve/Reject | With confirmation modal and rejection reason |

### Workflow

```
1. Load listings with status filter (default: PENDING)
2. Click row → ListingDetailModal opens (full preview)
3. Approve → ConfirmModal → approveListing(id) → refresh + toast
4. Reject → RejectModal (reason required) → rejectListing(id, reason) → refresh + toast
```

### Rejection Reason

Required text input in modal. Shows in:
- User's notification bell
- Listing detail page
- Validation history

### Validation History Modal

Shows chronological list of all moderation actions per listing:
- Action type (approve/reject)
- Admin who performed action
- Timestamp
- Rejection reason (if applicable)

### API Calls

| Function | Purpose |
|----------|---------|
| `getModerationQueue(status, page, perPage)` | Paginated queue |
| `approveListing(id)` | Approve |
| `rejectListing(id, reason)` | Reject with reason |
| `getValidationHistory(listingId)` | Moderation history |

---

## 7. Users Module

### Users List

**Route:** `/users`

| Feature | Detail |
|---------|--------|
| DataTable | Paginated, searchable |
| Search | By name, phone, email (debounced) |
| Edit modal | Edit name, email, userType, verification status |
| Trust toggle | Toggle trusted status per user |
| Bulk operations | Bulk delete |
| Export | CSV download |

### Table Columns

| Column | Content |
|--------|---------|
| Name | First + last name |
| Phone | Mobile number |
| Email | Email address |
| Type | Owner / Agent |
| Verified | Status badge |
| Trusted | Toggle switch |
| Date | Registration date |
| Actions | Edit, Delete |

### Admin Users

**Route:** `/admin-users` — **Super Admin only**

Management of admin panel user accounts:
- Create admin user
- Edit admin profile and permissions
- Delete admin user
- Assign roles

### User Management

**Route:** `/user-management`

Detailed user management with:
- User profile editing
- Listing history per user
- Transaction history per user
- Account actions (block, unblock, verify)

---

## 8. Agencies Module

**Route:** `/agencies`

### Features

| Feature | Detail |
|---------|--------|
| Agency list | DataTable with search, pagination |
| Create agency | Modal form with full agency details |
| Edit agency | Modal with all fields + image upload |
| Status management | Active, inactive, suspended |
| Member management | View agency members |
| Listing count | Per-agency listing stats |

### Agency Fields

| Field | Type |
|-------|------|
| Name | Text |
| Description | Textarea |
| Logo | Image upload |
| Banner | Image upload |
| Phone | Tel |
| Address | Text + GooglePlaces |
| Working hours | Text |
| Services | Multi-select |
| Status | Select (active/inactive/suspended) |

---

## 9. Residential Complexes

**Route:** `/residential-complexes`

Complex management with:
- List view with search and filters
- Create/edit complex forms
- Image gallery management
- Floor plans management
- Developer info
- Building parameters (korpus, floors, apartments)
- Price ranges
- Status management (draft/pending/active/inactive)

---

## 10. Business Applications

**Route:** `/business-applications`

### Features

| Feature | Detail |
|---------|--------|
| Application list | DataTable with status filter |
| Status filter | Pending, Approved, Rejected, All |
| Review | View full application details |
| Approve | Creates entity (agency/complex/individual agent) |
| Reject | With reason |
| History | Application status timeline |

### Application Fields

| Field | Content |
|-------|---------|
| Applicant | User name + phone |
| Entity type | Agency / Complex / Individual Agent |
| Business name | Proposed entity name |
| Description | Business description |
| Documents | Uploaded documents |
| Status | Badge (pending/approved/rejected) |
| Date | Application date |

---

## 11. Packages Module

**Route:** `/packages`

### Features

| Feature | Detail |
|---------|--------|
| Type tabs | Residential Complex, Agency, Individual Agent |
| Package tiers | Trial, Basic, Silver, Gold, Platinum |
| CRUD | Create, edit, delete packages |
| DataTable | Per-type package list |
| Duration options | 10, 30, 60, 90 days |
| Discount options | 0%, 10%, 15%, 20%, 25%, 30% |

### Package Form Fields

| Field | Type |
|-------|------|
| Name (AZ) | Text |
| Type | Select (residential_complex/agency/individual_agent) |
| Tier | Select (trial/basic/silver/gold/platinum) |
| Price (AZN) | Number |
| Duration (days) | Select |
| Service balance | Number |
| Listing balance | Number |
| Discount (%) | Select |
| Features | Array of strings |
| Active | Toggle |

### User Packages

Separate tab or section showing:
- Active subscriptions per user/entity
- Package history
- Auto-renewal status
- Activation/expiration dates

---

## 12. Balances Module

**Route:** `/balances`

Management of all balance types:
- Service balances (per entity)
- Listing quotas (per agency)
- Individual agent quotas
- Personal account balances
- Manual balance adjustments
- Balance history/audit trail

---

## 13. Promotions Module

**Route:** `/promotions`

### 5 Tabs

| Tab | Component | Features |
|-----|-----------|----------|
| Active Promotions | `ActivePromotions.tsx` | List active promos, deactivate, extend duration, issue refund |
| Analytics | `PromotionAnalyticsTab.tsx` | Revenue charts, conversion rates, impressions/clicks, CTR |
| Pricing Configuration | `PricingConfiguration.tsx` | Update prices for HIGHLIGHT/FEATURED/TOP_PLACEMENT, configure plans |
| Featured Management | `FeaturedManagement.tsx` | Manage homepage featured listings, reorder, add/remove |
| Refund History | `RefundHistory.tsx` | All promotion refunds with details |

### Active Promotions Table

| Column | Content |
|--------|---------|
| Listing | Title + ID |
| Type | HIGHLIGHT / FEATURED / TOP_PLACEMENT |
| Status | Active / Expired / Cancelled |
| Start/End | Date range |
| Impressions | View count |
| Clicks | Click count |
| CTR | Click-through rate |
| Actions | Deactivate, Extend, Refund |

### Pricing Configuration

| Promotion Type | Configurable Fields |
|----------------|-------------------|
| HIGHLIGHT (Ireli cek) | Base price, bulk plans (3x, 5x, 10x), discounts |
| FEATURED (VIP) | Base price, duration plans (1/5/15/30 day), refresh intervals |
| TOP_PLACEMENT (Premium) | Base price, duration plans, refresh intervals |

---

## 14. Transactions Module

**Route:** `/transactions`

### 7 Tabs

| Tab | Component | Features |
|-----|-----------|----------|
| Transactions List | `TransactionsList.tsx` | All transactions, filterable, sortable |
| Analytics | `TransactionsAnalytics.tsx` | Revenue charts, transaction volume, trends |
| Refunds | `RefundsManagement.tsx` | Issue refunds, refund history, approval workflow |
| Disputes | `DisputesManagement.tsx` | Transaction disputes, resolution workflow |
| Personal Account | `PersonalAccountTransactions.tsx` | User wallet transactions (top-up, purchase, refund) |
| Payment Intents | `PaymentIntentsTab.tsx` | Pending payments, payment gateway status |
| Webhook Logs | `WebhookLogsTab.tsx` | Payment provider webhook history, retry, debug |

### Transaction Types

| Type | Label (AZ) |
|------|-----------|
| `top_up` | Balans artırma |
| `purchase` | Xərc |
| `refund` | Geri qaytarma |
| `promotion_purchase` | Promosiya |
| `listing_payment` | Elan ödənişi |
| `package_purchase` | Paket ödənişi |
| `service_balance_transfer` | Xidmət balansı transferi |

---

## 15. Trials Module

**Route:** `/trials`

Management of trial periods:
- Active trials list
- Trial configuration (duration, quotas)
- Trial extension/cancellation
- Grace period management
- Expiration tracking
- Conversion metrics (trial → paid)

---

## 16. Statistics Module

**Route:** `/statistics` (lazy-loaded)

### Charts Library

Uses **Recharts** (BarChart, LineChart, ResponsiveContainer)

### Data Sources

| API | Returns |
|-----|---------|
| `getStatistics()` | Basic counts (listings, users, agencies, complexes) |
| `getAdvancedStatistics(dateRange)` | Time-series data, breakdowns |
| `exportStatistics(format)` | CSV/PDF export |

### Permission-Based Modules

Each statistics section checks permissions:

| Module | Required Permission |
|--------|-------------------|
| Listings | `listings.read` or `moderation_queue.read` |
| Agencies | `agencies.read` |
| Users | `users.read` |
| Admin Users | `admin_users.manage` |
| Roles | `roles.manage` |
| Audit Logs | `audit_logs.read` |
| Business Applications | `business_applications.read` |
| Residential Complexes | `listings.read` |
| Support Tickets | `support.read` |
| Transactions | `transactions.read` |
| Newsletter | `newsletter_subscribers.read` |
| Packages | `listings.read` |
| Promotions | `promotions.read` |
| Trials | `listings.read` |
| Locations | `locations.read` |

### Chart Features

- Date range picker for filtering
- Export to CSV/PDF
- Responsive containers
- Custom tooltips with consistent styling
- Status translation (verified/active/pending/etc.)
- Locale-aware date formatting

### Statistics Cards

| Stat | Source |
|------|--------|
| Total listings | `stats.listings.total` |
| Published listings | `stats.listings.published` |
| Pending listings | `stats.listings.pending` |
| Total users | `stats.users.total` |
| Verified users | `stats.users.verified` |
| Total agencies | `stats.agencies.total` |
| Active agencies | `stats.agencies.active` |
| Total complexes | `stats.residentialComplexes.total` |

---

## 17. Locations Module

**Route:** `/locations`

Hierarchical location management:

| Level | Fields | Parent |
|-------|--------|--------|
| City | Name (AZ/EN/RU), slug, coordinates | — |
| District | Name (AZ/EN/RU), slug | City |
| Township | Name (AZ/EN/RU), slug | District |
| Metro station | Name (AZ/EN/RU), line, coordinates | City |
| Landmark | Name (AZ/EN/RU), type, coordinates | City |

### Features

- Tree-view for hierarchy
- CRUD for each level
- Slug auto-generation
- Coordinate input (lat/lng)
- Bulk import
- Search across all levels

---

## 18. Taxonomy Module

**Route:** `/taxonomy`

Property category and attribute management:

| Entity | Purpose |
|--------|---------|
| Property categories | Yeni tikili, Kohne tikili, Heyet evi, etc. |
| Listing types | Sale, Rent |
| Renovation types | Qara suvaq, Ag suvaq, Tam temirli, Temirli |
| Office types | A-class, B-class, etc. |
| Object types | Store, restaurant, etc. |

---

## 19. CMS Module

**Route:** `/cms` (lazy-loaded)

Content management for static pages:
- About page content
- Terms of service
- Privacy policy
- FAQ items
- Home page banners/content
- Email templates

---

## 20. Support Tickets

**Route:** `/support-tickets`

### Features

| Feature | Detail |
|---------|--------|
| Ticket list | DataTable with status filter |
| Status filter | Open, In Progress, Resolved, Closed |
| Ticket detail | Full message thread |
| Assignment | Assign to admin user |
| Priority | Low, Medium, High, Urgent |
| Response | Reply to ticket |
| Resolution | Mark as resolved/closed |

### Ticket Fields

| Field | Content |
|-------|---------|
| Ticket number | Auto-generated |
| Subject | From contact form |
| Name | Submitter name |
| Email | Submitter email |
| Message | Original message |
| Status | Open / In Progress / Resolved / Closed |
| Priority | Low / Medium / High / Urgent |
| Assigned to | Admin user |
| Created | Timestamp |
| Responses | Thread of replies |

---

## 21. Notifications Module

**Route:** `/notifications`

Admin notification center:
- All admin notifications list
- Real-time notifications via WebSocket
- Notification types (new listing, new application, new ticket, etc.)
- Mark as read/unread
- Notification preferences

### NotificationButton (Header)

- Bell icon with unread count badge
- Dropdown with recent notifications
- "View all" link → `/notifications`

---

## 22. Newsletter Module

**Route:** `/newsletter-subscribers`

### Features

| Feature | Detail |
|---------|--------|
| Subscriber list | DataTable with search, pagination |
| Status filter | Verified, Unverified, All |
| Export | CSV download of subscriber emails |
| Delete | Remove subscriber |
| Verification status | Badge (verified/unverified) |
| Source tracking | Where subscription came from (footer, modal, etc.) |
| Date | Subscription date |

---

## 23. Audit Logs

**Route:** `/audit-logs`

### Features

| Feature | Detail |
|---------|--------|
| Log list | DataTable with filters |
| Date filter | Date range picker |
| Action filter | By action type |
| User filter | By admin user |
| Entity filter | By entity type |
| Detail view | Full action payload |

### Log Entry Fields

| Field | Content |
|-------|---------|
| Timestamp | Action date/time |
| Admin | Who performed the action |
| Action | What was done (create/update/delete/approve/reject) |
| Entity | What was affected (listing/user/agency/etc.) |
| Entity ID | Target entity identifier |
| Changes | Before/after diff (if applicable) |
| IP Address | Admin's IP |

---

## 24. Roles & Permissions

**Route:** `/roles-permissions` — **Super Admin only**

### Features

| Feature | Detail |
|---------|--------|
| Roles list | All admin roles |
| Create role | Name + permission selection |
| Edit role | Modify permissions |
| Delete role | With confirmation |
| Permission matrix | Checkbox grid by module |
| User assignment | Assign roles to admin users |

### Permission Structure

```
module.action
```

| Module | Actions |
|--------|---------|
| `listings` | read, create, update, delete |
| `moderation_queue` | read, approve, reject |
| `users` | read, update, delete |
| `agencies` | read, create, update, delete |
| `locations` | read, create, update, delete |
| `statistics` | read |
| `settings` | manage |
| `taxonomy` | manage |
| `support` | read, respond, resolve |
| `newsletter_subscribers` | read, delete |
| `business_applications` | read, approve, reject |
| `audit_logs` | read |
| `admin_users` | manage |
| `roles` | manage |
| `user_management` | read, update |
| `transactions` | read |
| `promotions` | read, manage |

---

## 25. Settings Module

**Route:** `/settings`

### 5 Tabs

#### General

| Setting | Type | Default |
|---------|------|---------|
| Site name | Text | "Apartments.az" |
| Default language | Select | AZ |
| Timezone | Select | Asia/Baku |
| Currency | Select | AZN |
| Support email | Email | — |
| Support phone | Tel | — |
| Office address | Text | — |
| Maintenance mode | Toggle | Off |
| Allow registrations | Toggle | On |

#### Branding

| Setting | Type |
|---------|------|
| Logo | Image upload |
| Favicon | Image upload |
| Login background | Image upload |
| Brand primary color | Color picker (#1d4ed8) |
| Brand accent color | Color picker (#f97316) |

#### Notifications

| Setting | Type | Default |
|---------|------|---------|
| Email enabled | Toggle | On |
| SMS enabled | Toggle | Off |
| Push enabled | Toggle | On |
| Sender name | Text | — |
| Reply-to | Email | — |

#### Security

| Setting | Type | Default |
|---------|------|---------|
| Enforce 2FA | Toggle | Off |
| Session timeout (min) | Number | 30 |
| Password min length | Number | 8 |
| Allowed IPs | Textarea | — |

#### Business

| Setting | Type | Default |
|---------|------|---------|
| Trial enabled | Toggle | On |
| Trial duration (days) | Number | 10 |
| Trial agency listing quota | Number | 15 |
| Trial complex listing quota | Number | 20 |

### API Calls

| Function | Purpose |
|----------|---------|
| `getAdminSettings()` | Load current settings |
| `updateAdminSettings(payload)` | Save all settings |

---

## 26. Shared Components

### Data Display

| Component | Purpose | Key Features |
|-----------|---------|-------------|
| `DataTable` | Reusable data table | Pagination, sorting, column config, row selection, search, bulk actions |
| `Badge` | Status indicators | Variant-based colors (success, warning, error, info) |
| `EmptyState` | No data display | Icon, title, description, action button |
| `Skeleton` | Loading placeholders | Text, circular, rectangular variants |

### Layout

| Component | Purpose |
|-----------|---------|
| `PageHeader` | Page title + description + action buttons |
| `Card` / `CardHeader` / `CardContent` | Content containers with padding options |
| `Tabs` | Tab navigation with active state |
| `Sidebar` | Fixed navigation with collapsible sections, pending count badges |

### Forms

| Component | Purpose |
|-----------|---------|
| `Input` | Text/email/tel/password input with label, error, icon |
| `Select` | Dropdown select with options |
| `Checkbox` | Toggle checkbox |
| `TextArea` | Multi-line text input |
| `ImageUpload` | Drag & drop image upload with preview |
| `DateRangePicker` | Date range filter for analytics |
| `GooglePlacesAutocomplete` | Location search input |

### Overlays

| Component | Purpose |
|-----------|---------|
| `Modal` | Generic modal dialog |
| `ConfirmModal` | Confirmation dialog (delete, approve, reject) |
| `Alert` | Inline alert (error, success, warning, info) |

### Navigation

| Component | Purpose |
|-----------|---------|
| `ProtectedRoute` | Auth + permission guard wrapper |
| `LanguageSwitcher` | AZ/EN/RU language selector |
| `NotificationButton` | Bell icon with unread badge + dropdown |

### Icons

Pre-built SVG icon components: `EditIcon`, `DeleteIcon`, `RefreshIcon`, `PlusIcon`, `SaveIcon`, `ApproveIcon`, `RejectIcon`, `DownloadIcon`, `SettingsIcon`, `FilterIcon`, `SearchIcon`, `ChevronLeftIcon`, `ChevronRightIcon`, `ViewIcon`

### Utilities

| Utility | Purpose |
|---------|---------|
| `downloadCSV(data, columns, filename)` | Export data as CSV file |
| `getApiErrorMessage(err, fallback)` | Extract localized error message from API response |
| `isValidMobile(phone)` | Validate AZ mobile number format |
| `prepareSettingsBrandingImages(branding)` | Process image uploads for settings API |

---

## 27. Contexts

### AuthContext

```typescript
Provides: {
  user: AdminUser | null       // Current admin user
  isAuthenticated: boolean     // Auth status
  isLoading: boolean           // Initial auth check
  isAdmin: boolean             // Regular admin role
  isSuperAdmin: boolean        // Super admin role
  login(mobile, password)      // Login function
  logout()                     // Logout function
  permissions: string[]        // User's permission list
}
```

**Storage:** JWT in localStorage, auto-refresh on mount.

### I18nContext

```typescript
Provides: {
  language: 'az' | 'en' | 'ru'    // Current language
  setLanguage(lang)                 // Change language
  t(key, params?)                   // Translation function with interpolation
}
```

**Storage:** Language preference in localStorage.
**Translations:** JSON files per language with nested keys.

### ToastContext

```typescript
Provides: {
  showToast(message, type, duration?)  // Show toast notification
}
```

**Types:** `success`, `error`, `warning`, `info`
**Default duration:** 3 seconds, auto-dismiss.

---

## 28. Shared Hooks

| Hook | File | Purpose |
|------|------|---------|
| `usePermissions` | `hooks/usePermissions.ts` | `hasPermission(perm)` check from AuthContext |
| `usePagedQuery` | `hooks/usePagedQuery.ts` | `page`, `pageSize`, `search`, `debouncedSearch` state management |
| `useConfirmModal` | `hooks/useConfirmModal.ts` | `open()`, `close()`, `isOpen` for confirmation dialogs |
| `useSidebarPendingCounts` | `hooks/useSidebarPendingCounts.ts` | Pending counts for sidebar badges (moderation, apps, tickets, packages) |

### usePagedQuery

```typescript
const {
  page, setPage,
  pageSize, setPageSize,
  search, setSearch,
  debouncedSearch,         // 300ms debounced search term
} = usePagedQuery({ initialPageSize: 10 });
```

### useSidebarPendingCounts

Returns counts displayed as red badges on sidebar navigation:

| Count | Source |
|-------|--------|
| `moderationQueue` | Pending listings count |
| `businessApplications` | Pending applications count |
| `supportTickets` | Open tickets count |
| `packageSubscriptions` | Active subscriptions count |

---

**Last Updated:** February 2026
