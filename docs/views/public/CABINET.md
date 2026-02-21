# View: Cabinet (User Dashboard)

> Complete reference for the user dashboard — tabs, listings management, transactions, agency controls, and payment integration.

**Source:** `apps/public/src/app/cabinet/page.tsx`, `modules/cabinet/`, `modules/packages/`

---

## Table of Contents

1. [Route & Architecture](#1-route--architecture)
2. [Tab System](#2-tab-system)
3. [Dashboard Tab (Sexsi Kabinet)](#3-dashboard-tab-sexsi-kabinet)
4. [Listings Tab (Menim Elanlarim)](#4-listings-tab-menim-elanlarim)
5. [Packages Tab (Paketler)](#5-packages-tab-paketler)
6. [Business Tab (Biznes)](#6-business-tab-biznes)
7. [Profile Tab (Profil)](#7-profile-tab-profil)
8. [Transactions Table](#8-transactions-table)
9. [Payment Gateway Integration](#9-payment-gateway-integration)
10. [Listing Payment Info](#10-listing-payment-info)
11. [Agency Member Management](#11-agency-member-management)
12. [Trial Status Banner](#12-trial-status-banner)
13. [Custom Hooks](#13-custom-hooks)
14. [URL State Sync](#14-url-state-sync)

---

## 1. Route & Architecture

**Route:** `/cabinet` — Client Component with auth guard

### URL Parameters

| Param | Values | Description |
|-------|--------|-------------|
| `tab` | `cabinet`, `listings`, `packages`, `biznes`, `profile` | Active tab |
| `filter` | `all`, `payment_pending`, `published`, `expired`, `pending`, `rejected` | Listing filter |
| `my-listings` | `true` | Legacy param (converts to `tab=listings`) |
| `waiting-pay` | `true` | Legacy param (converts to `filter=payment_pending`) |
| `payment` | `success`, `error` | Payment gateway redirect |
| `reason` | string | Payment error reason |

### State Management

```typescript
activeTab: CabinetTab          // Current tab
user: any                      // Current user data from API
hasBusinessAccess: boolean     // User has business entity
businessEntity: { type, id }   // Agency, complex, or individual agent
statusFilter: string           // Listing status filter
showTopUpModal: boolean        // Balance top-up modal
transactionFilter: TransactionFilter  // Transaction history filter
```

### Auth Guard

- Checks `isLoggedIn()` on mount
- Redirects to `/login` if not authenticated
- Refreshes user data from API (not just localStorage)
- Updates localStorage if backend `userType` changed

### Business Entity Detection

```
1. getBusinessDashboard() → agency or residential complex
2. If not found: getMyIndividualAgent() → individual agent
3. If not found: getMyBusinessApplications() → check for approved apps
4. Sets hasBusinessAccess and businessEntity
```

---

## 2. Tab System

**Component:** `modules/cabinet/components/CabinetTabs.tsx`

| Tab | Label (AZ) | Shown | Badge |
|-----|-----------|:-----:|:-----:|
| `cabinet` | Sexsi kabinet | Always | Join requests count (red) |
| `listings` | Menim Elanlarim | Always | — |
| `packages` | Paketler | Only if `hasBusinessAccess` | — |
| `biznes` | Biznes | Always | — |
| `profile` | Profil | Always | — |

Active tab: blue border highlight. URL synced via `?tab=` parameter.

---

## 3. Dashboard Tab (Sexsi Kabinet)

**Component:** `modules/cabinet/views/CabinetTabView.tsx`

### Statistics Cards (3 cards)

| Card | Content | Action |
|------|---------|--------|
| Sexsi hesab | Personal account balance (₼) | "Artir" button → TopUpModal |
| Odenisli elan balansi | Shows 0 (package balance used) | — |
| Elan statistikasi | Total listings count | — |

### Listing Statistics

| Stat | Label (AZ) |
|------|------------|
| Published | Hazirda saytda |
| Rejected | Qebul olunmayan |
| Expired | Vaxti bitmis |

### Listing Payment Info

Shows current free listing status, trial info, or payment requirements. See [Section 10](#10-listing-payment-info).

### Agency Section (conditional)

- Join requests with approve/reject buttons
- Current agency membership display
- Auto-refreshes every 30 seconds

### Transactions Table

Full transaction history with filtering. See [Section 8](#8-transactions-table).

---

## 4. Listings Tab (Menim Elanlarim)

**Component:** `modules/cabinet/views/ListingsTabView.tsx`

### Status Filters

| Filter | Label (AZ) | Count Badge |
|--------|------------|:-----------:|
| `all` | Butun elanlar | Total |
| `payment_pending` | Odenis gozleyir | Yes |
| `published` | Hazirda saytda | Yes |
| `expired` | Vaxti bitmis | Yes |
| `pending` | Yoxlanisda | Yes |
| `rejected` | Qebul olunmayan | Yes |

### Listing Actions

| Status | Available Actions |
|--------|------------------|
| `payment_pending` | "Odenis et (3 AZN)" button |
| `published` | "Promosiya et" button → PromotionPurchaseModal |
| All statuses | View listing details |

### Grid Layout
- 1 column (mobile) → 2 columns (sm) → 3 columns (md) → 4 columns (lg)
- Uses `ListingCard` component
- Empty state messages per filter

---

## 5. Packages Tab (Paketler)

**Component:** `modules/packages/views/PackagesAndPromotionsView.tsx`

Only shown if `hasBusinessAccess && businessEntity`.

### Sub-Tabs

#### Paketler (Packages)
- Active package with upgrade button
- Pending packages with activation warning
- Package selection grid (if no active)
- Package history (expired/cancelled)

#### Yerlesdiermeler (Promotions)
1. **Purchase New** — Grid of user's published listings
2. **Active Promotions** — Cards with renew button
3. **Scheduled** — Future promotions with cancel option
4. **Expired** — Last 5 with renew button
5. **Analytics** — Dashboard with stats (impressions, clicks, CTR)

### Components Used

| Component | Purpose |
|-----------|---------|
| `PackageCard` | Package tier display with pricing |
| `PackageStatus` | Active package with auto-renewal toggle |
| `BalanceDisplay` | Service + listing balance cards |
| `ActivePromotionCard` | Active/expired promotion display |
| `TrialStatusBanner` | Trial info banner |
| `CurrentPlanCard` | Current plan summary |

See [PACKAGES.md](./PACKAGES.md) for detailed component documentation.

---

## 6. Business Tab (Biznes)

**Component:** `modules/cabinet/views/BiznesTabView.tsx`

### States

| State | UI |
|-------|-----|
| No application | Info cards + "Muraciet et" button |
| Pending application | Waiting status (1-3 business days) |
| Has entity | Entity management interface |

### Entity Management (approved)

| Entity Status | Label (AZ) | Actions |
|--------------|------------|---------|
| `draft` | Hazirlanir | Derc et |
| `pending_review` | Nezerdeden kecirilmeyi gozleyir | — |
| `active` | Aktiv | Deaktiv et, Sehifeni goster |
| `inactive` | Deaktiv | Derc et |
| `suspended` | Dayandirilib | — |

### Actions

| Button | API Call |
|--------|---------|
| Derc et (Publish) | `publishMyAgency()` or `publishMyComplex()` |
| Deaktiv et (Unpublish) | `unpublishMyAgency()` or `unpublishMyComplex()` |
| Paketler | Navigate to `/packages` |
| Sehifeni goster | Navigate to `/agencies/{id}` or `/complexes/{id}` |

### Agency Member Management

If entity type is agency, shows member management. See [Section 11](#11-agency-member-management).

---

## 7. Profile Tab (Profil)

**Component:** `modules/cabinet/views/ProfileTabView.tsx`

### Fields

| Field | Label (AZ) | Editable |
|-------|-----------|:--------:|
| First name | Adiniz | Yes |
| Email | E-poct unvani | Yes |
| Phone | Telefon 1 | No (OTP-based) |
| Password | Sifre | No (shown as asterisks) |

### Features
- Edit mode toggle
- Form validation
- LocalStorage sync after save
- Auto-reload on save
- OTP authentication info banner

**API:** `updateProfile(profileData)`

---

## 8. Transactions Table

**Component:** `modules/cabinet/components/TransactionsTable.tsx`

### Filters

| Filter | Label (AZ) | Data Sources |
|--------|------------|-------------|
| `all` | Butun emeliyyatlar | All 3 sources combined |
| `personal_account` | Sexsi hesab | Personal account transactions |
| `packages_promotions` | Paketler ve yerlesdirmeler | Listing + entity status transactions |

### Columns

| Column | Content |
|--------|---------|
| Tesvir (Description) | Listing title or description + short ID |
| Nov (Type) | Transaction type label |
| Status | Color-coded badge |
| Tarix (Date) | Sortable timestamp |
| Mebleq (Amount) | Right-aligned, sortable |
| Actions | Receipt button (for completed personal transactions) |

### Transaction Types

| Type | Label (AZ) | Badge Color |
|------|-----------|-------------|
| `top_up` | Balans artirma | Green |
| `purchase` | Xerc | Red |
| `refund` | Geri qaytarma | Blue |
| `promotion_purchase` | Promosiya | Purple |
| `entity_published` | Sehife derc edildi | Green |
| `entity_unpublished` | Sehife deaktiv edildi | Gray |

### Features
- Sortable columns (date, amount)
- Pagination (10 per page)
- Receipt download/printing
- Empty state per filter type

---

## 9. Payment Gateway Integration

### Flow

```
1. User clicks "Artir" (top-up) or pays for listing
2. Backend creates Kapital Bank payment order
3. Returns paymentUrl (HPP URL)
4. User redirected to bank's hosted payment page
5. User completes payment on bank site
6. Bank redirects to /payment-callback
7. Callback verifies payment
8. Redirects to /cabinet?payment=success or /cabinet?payment=error&reason=...
```

### Cabinet Handling

```typescript
// On mount, check URL params
if (searchParams.get('payment') === 'success') {
  showToast('Odenis ugurla tamamlandi', 'success');
  refreshBalance();
  cleanUrlParams();
}
if (searchParams.get('payment') === 'error') {
  showToast(`Odenis ugursuz: ${reason}`, 'error');
  cleanUrlParams();
}
```

### Top-Up Modal

**Component:** `modules/packages/components/TopUpModal.tsx`

| Feature | Detail |
|---------|--------|
| Quick amounts | 20, 50, 100, 200, 500 AZN |
| Custom amount | Min 1 AZN, Max 10,000 AZN |
| Balance preview | Shows new balance after top-up |
| Payment methods | Bank karti (HPP redirect), Terminal, Portmanat |

---

## 10. Listing Payment Info

**Component:** `modules/cabinet/components/ListingPaymentInfo.tsx`

### Payment Status Reasons

| Reason | Banner | Message |
|--------|--------|---------|
| `free_listing` | Green | Pulsuz elan huququ + expiration date |
| `agency_package` | Blue | Agentlik paketi aktiv + remaining quota |
| `individual_agent_package` | Green | Ferdi agent paketi + remaining quota |
| `trial` | Indigo | Trial aktivdir + remaining count + end date |
| `blocked` | Red | Bloklanib + block reason |
| `payment_required` | Yellow | 3 AZN + balance sufficiency + "Balansi artir" button |

### Statistics Display
- Total listings
- Paid listings
- Last free listing date
- Next free listing date

### Pricing Policy
- 1 free listing every 30 days
- Additional listings: 3 AZN each
- Agencies use package listing quota

---

## 11. Agency Member Management

**Component:** `modules/cabinet/components/AgencyMemberManagement.tsx`

### Tabs

#### Uzvler (Members)
- Invite form: phone number + optional message
- Member list with avatars
- Remove member action

#### Gonderilen Devetler (Pending Invites)
- Yellow-highlighted cards
- Cancel invite action
- Shows message if provided

#### Muracietler (Join Requests)
- Blue-highlighted cards
- Approve/Reject actions
- Badge count on tab
- Shows message and date

### API Calls

| Action | Endpoint |
|--------|----------|
| Invite | `inviteUserToAgency(phone, message)` |
| Remove member | `removeMemberFromAgency(memberId)` |
| Cancel invite | `cancelAgencyInvite(inviteId)` |
| Approve request | `approveAgencyJoinRequest(requestId)` |
| Reject request | `rejectAgencyJoinRequest(requestId)` |

---

## 12. Trial Status Banner

**Component:** `modules/packages/components/TrialStatusBanner.tsx`

### Variants

| Variant | Layout | Use |
|---------|--------|-----|
| `banner` | Sticky top bar with gradient | Page-level alert |
| `card` | Dashboard widget with stats grid | Cabinet dashboard |
| `compact` | Sidebar widget with progress | Packages sidebar |

### Urgency Levels

| Level | Trigger | Style |
|-------|---------|-------|
| Normal | Default | Indigo gradient |
| Warning | <=5 days left OR >=70% used | Amber gradient |
| Critical | <=2 days left OR >=90% used | Red gradient, pulse animation |

### Features
- Auto-refresh on tab focus (visibility change)
- Dismissible banner variant
- Links to `/cabinet?tab=packages`
- Supports both trial and individual agent packages

---

## 13. Custom Hooks

| Hook | File | Purpose |
|------|------|---------|
| `useListings` | `cabinet/hooks/useListings.ts` | Fetch all user listings, filter by status, calculate stats |
| `useTransactions` | `cabinet/hooks/useTransactions.ts` | Combine 3 transaction sources, sort by date |
| `useAgentRequests` | `cabinet/hooks/useAgentRequests.ts` | Join requests, agency data, approve/reject |
| `usePersonalAccount` | `packages/hooks/usePersonalAccount.ts` | Balance fetch, top-up, refresh |

### useTransactions — Data Sources

| Filter | Sources Queried |
|--------|----------------|
| `all` | `getMyTransactions` + `getEntityStatusHistory` + `getPersonalAccountTransactions` |
| `personal_account` | `getPersonalAccountTransactions` only |
| `packages_promotions` | `getMyTransactions` + `getEntityStatusHistory` (excludes refunds) |

Features: AbortController on filter change, sorted newest first.

### useAgentRequests

- Loads join requests for ANY user (not just agents)
- Auto-refreshes periodically
- Approving triggers page reload (agent status changes)
- Confirmation dialog for reject

---

## 14. URL State Sync

### Tab Sync

```typescript
// Tab change → URL update
setActiveTab('listings') → router.push('/cabinet?tab=listings')

// URL → Tab
useEffect(() => {
  const tab = searchParams.get('tab');
  if (tab) setActiveTab(tab as CabinetTab);
}, []);
```

### Legacy URL Support

```
/cabinet?my-listings=true&waiting-pay=true
    → Converts to: /cabinet?tab=listings&filter=payment_pending
```

### Payment Redirect Handling

```
/cabinet?payment=success → Toast + refresh balance + clean URL
/cabinet?payment=error&reason=insufficient_funds → Error toast + clean URL
```

---

**Last Updated:** February 2026
