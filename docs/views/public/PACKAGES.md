# View: Packages & Balance

> Complete reference for package browsing, purchase flow, balance management, promotion purchase, and all related components.

**Source:** `apps/public/src/app/packages/`, `modules/packages/`

---

## Table of Contents

1. [Routes Overview](#1-routes-overview)
2. [Packages Page](#2-packages-page)
3. [Package Card Component](#3-package-card-component)
4. [Package Status Component](#4-package-status-component)
5. [Balance Display](#5-balance-display)
6. [Top-Up Modal](#6-top-up-modal)
7. [Promotion Purchase Modal](#7-promotion-purchase-modal)
8. [Promotion Modal (Legacy)](#8-promotion-modal-legacy)
9. [Current Plan Card](#9-current-plan-card)
10. [Active Promotion Card](#10-active-promotion-card)
11. [Hooks](#11-hooks)
12. [User Flows](#12-user-flows)

---

## 1. Routes Overview

| Route | Page | Auth | Description |
|-------|------|:----:|-------------|
| `/packages` | `app/packages/page.tsx` | Yes | Browse and purchase packages |
| `/cabinet?tab=packages` | Cabinet page | Yes | Manage packages and promotions |

---

## 2. Packages Page

**Route:** `/packages` — Auth guard (redirects to `/login`)

### States

| State | UI |
|-------|-----|
| Loading | Spinner |
| No entity | Warning: "Biznes muracietiniz yoxdur" + "Muraciet et" button |
| Has entity | `PackagesView` with entity info |

### PackagesView

**Component:** `modules/packages/views/PackagesView.tsx`

**Props:** `entityType`, `entityId`, `entityName`

**Sections:**

1. **Active Package Status** — Current active package details
2. **Pending Packages** — Purchased but not activated (waiting for entity publish)
3. **Balances** — Service balance + listing quota
4. **Available Packages** — Horizontal scroll of package cards, free trial first

### PackagesAndPromotionsView (Cabinet Tab)

**Component:** `modules/packages/views/PackagesAndPromotionsView.tsx`

Two sub-tabs:

**Paketler Tab:**
- Active package with upgrade button
- Pending packages with activation warning
- Package selection (if no active)
- Package history (expired/cancelled)

**Yerlesdirmeler Tab:**
- Purchase new promotion (grid of user listings)
- Active promotions with renew
- Scheduled promotions with cancel
- Expired promotions (last 5) with renew
- Promotion analytics dashboard

---

## 3. Package Card Component

**Component:** `modules/packages/components/PackageCard.tsx`

### Tier Styles

| Tier | Label (AZ) | Border Color |
|------|-----------|-------------|
| `basic` | Esas | Gray |
| `silver` | Gumus | Gray-600 |
| `gold` | Qizil | Yellow |
| `platinum` | Platin | Purple |

### Displayed Info
- Package name (AZ)
- Price in AZN
- Duration in days
- Service balance
- Listing balance (agencies)
- Discount percentage
- First 3 features
- "Satin al" button

### Features
- Selected state with checkmark
- Scale animation on select
- Responsive card height

---

## 4. Package Status Component

**Component:** `modules/packages/components/PackageStatus.tsx`

### Status Badges

| Status | Label (AZ) | Icon | Color |
|--------|-----------|------|-------|
| `pending` | Gozleyir | Clock | Yellow |
| `active` | Aktiv | Check | Green |
| `expired` | Bitmis | X | Red |
| `cancelled` | Legv edilib | X | Gray |

### Displayed Info
- Package name
- Start/end dates
- Days remaining (active)
- Service balance initial
- Listing balance initial
- Discount percentage

### Auto-Renewal Toggle
- Switch control (active/pending packages)
- Shows renewal info text
- Shows failure message if last renewal failed
- **API:** `togglePackageAutoRenewal(packageId, enabled)`

### Upgrade Button
- Arrow up icon (active packages only)
- Opens upgrade modal

---

## 5. Balance Display

**Component:** `modules/packages/components/BalanceDisplay.tsx`

### Card Types

| Card | Style | Content | Shown For |
|------|-------|---------|-----------|
| Service Balance | Blue gradient | Balance in AZN + "Artir" button | Agencies, Complexes |
| Listing Quota | Green gradient | Remaining/total + progress bar | Agencies |
| Individual Agent Quota | Green gradient | Remaining count + progress bar | Individual agents |

### Service Balance Top-Up
- Quick amounts: 5, 10, 20, 50, 100 AZN
- Custom amount input
- Shows personal balance available
- **Transfer:** Personal balance → service balance (not external payment)

---

## 6. Top-Up Modal

**Component:** `modules/packages/components/TopUpModal.tsx`

### Payment Methods

| Method | Label (AZ) | Action |
|--------|-----------|--------|
| `bank_card` | Bank karti | Redirect to Kapital Bank HPP |
| `terminal` | Terminallarda odenis | Auto-complete (dev) |
| `portmanat` | Portmanat | Auto-complete (dev) |

### Features
- Quick amounts: 20, 50, 100, 200, 500 AZN
- Custom input: 1 - 10,000 AZN
- New balance preview
- Current balance display
- **API:** `createPersonalAccountTopUpIntent({ amount, paymentMethod })`

---

## 7. Promotion Purchase Modal

**Component:** `modules/packages/components/PromotionPurchaseModal.tsx`

### Promotion Types

| Type | Label (AZ) | Base Price | Badge Color |
|------|-----------|:----------:|-------------|
| HIGHLIGHT | Ireli cek | 3 AZN | Yellow |
| FEATURED | VIP | 5 AZN | Purple |
| TOP_PLACEMENT | Premium | 7 AZN | Blue |

### Payment Options

| Source | Available When |
|--------|---------------|
| Service balance | Entity has service balance and sufficient funds |
| Personal balance | Always |

### Start Options

| Option | Label (AZ) | Behavior |
|--------|-----------|----------|
| Now | Indi Basla | Immediate activation |
| Scheduled | Planlasdur | Date/time picker, min: tomorrow |

### Features
- Dynamic pricing with package discounts
- Balance sufficiency checks
- Listing preview with image
- Duration: 7 days for all types
- Success callback for refresh

### API Calls
- `getPromotionPricingForListing(listingId)` — pricing with discounts
- `createPromotionPayment(listingId, type, options)` — purchase
- `schedulePromotion(listingId, type, scheduledDate, paymentMethod)` — schedule

---

## 8. Promotion Modal (Legacy)

**Component:** `shared/components/modals/PromotionModal.tsx`

Simpler version without entity support. Used for quick promotions from listing detail.

### Plans & Pricing

**HIGHLIGHT (Ireli cek):**

| Plan | Price | Discount |
|------|:-----:|:--------:|
| 1 defe | 3 AZN | — |
| 3 defe (24h interval) | 6 AZN | 33% off |
| 5 defe (24h interval) | 9 AZN | 40% off |
| 10 defe (24h interval) | 15 AZN | 50% off |

**FEATURED (VIP):**

| Plan | Price | Discount |
|------|:-----:|:--------:|
| 1 gun (2 refresh, 8h interval) | 5 AZN | — |
| 5 gun | 15 AZN | 40% off |
| 15 gun | 25 AZN | 67% off |
| 30 gun | 35 AZN | 77% off |

**TOP_PLACEMENT (Premium):**

| Plan | Price | Discount |
|------|:-----:|:--------:|
| 1 gun (3 refresh, 8h interval) | 7 AZN | — |
| 5 gun | 20 AZN | 43% off |
| 15 gun | 40 AZN | 62% off |
| 30 gun | 60 AZN | 71% off |

### Payment
- Personal balance (with balance check)
- Portmanat

---

## 9. Current Plan Card

**Component:** `modules/packages/components/CurrentPlanCard.tsx`

### Plan Types

| Type | Label (AZ) | Style |
|------|-----------|-------|
| Trial | Pulsuz Sinaq | Indigo/amber gradient by urgency |
| Free Listing | Pulsuz Elan | Green gradient |
| Individual Agent | Ferdi Agent Paketi | Green gradient |
| Agency Package | Agentlik Paketi | Blue gradient |
| No Plan | Plan yoxdur | Gray gradient |

### Content
- "Hazirki Plan" badge
- Balance comparison (current/new)
- Progress indicators
- Feature checkmarks
- Upgrade button
- Responsive stats grid

---

## 10. Active Promotion Card

**Component:** `modules/packages/components/ActivePromotionCard.tsx`

### Status Badges

| Status | Label (AZ) | Color |
|--------|-----------|-------|
| `active` | Aktiv | Green |
| `inactive` | Deaktiv | Gray |
| `expired` | Muddeti bitib | Red |

### Content
- Listing image or placeholder
- Promotion type badge with icon
- Listing title and location
- Start/end dates, days remaining
- Impressions and clicks (if available)

### Features
- Orange border if expiring soon (<=2 days)
- "Yenile" button for expiring/expired
- "Elana bax" link
- Responsive layout

---

## 11. Hooks

| Hook | Returns | API Calls |
|------|---------|-----------|
| `usePersonalAccount` | `account`, `loading`, `refresh`, `topUp` | `getPersonalAccountBalance()`, `topUpPersonalAccount()` |
| `usePackages` | `packages`, `loading` | `getPackages(type)` |
| `useUserPackages` | `packages`, `activePackage`, `refresh` | `getMyPackages()`, `getActivePackage()` |
| `useServiceBalance` | `balance`, `loading`, `refresh` | `getServiceBalance(entityType, entityId)` |
| `useListingBalance` | `balance`, `loading` | `getListingBalance(agencyId)` |
| `useIndividualAgentQuota` | `quota`, `loading`, `refresh` | `getIndividualAgentListingQuota()` |
| `useListingQuotaStatus` | `status`, `loading`, `refresh` | `getListingQuotaStatus(agencyId)` |

### Balance Refresh Event

```typescript
// After any balance-changing operation
window.dispatchEvent(new CustomEvent('REFRESH_BALANCE_EVENT'));

// useIndividualAgentQuota and other hooks listen:
window.addEventListener('REFRESH_BALANCE_EVENT', refresh);
```

---

## 12. User Flows

### Package Purchase Flow

```
1. Navigate to /packages or /cabinet?tab=packages
2. Browse available packages (filtered by entity type)
3. Select package card → "Satin al" button appears
4. Confirm in modal (shows package details)
5. Payment deducted from personal balance
6. Package created with status: pending
7. After entity publish: package activates, balances initialized
8. Redirect to /cabinet?tab=packages
```

### Promotion Purchase Flow

```
1. Go to listings tab in cabinet
2. Click "Promosiya et" on published listing
3. Select type: Highlight / VIP / Premium
4. Choose payment: service balance or personal balance
5. Choose start: now or scheduled date
6. Confirm purchase
7. Promotion activates (or scheduled)
8. Balance refreshes
```

### Balance Top-Up Flow

```
1. Click "Artir" on any balance card
2. Select amount (quick or custom)
3. Select payment method:
   a. Bank card → Redirect to Kapital Bank HPP → complete → redirect back
   b. Terminal/Portmanat → auto-complete (dev mode)
4. /cabinet?payment=success → toast + balance refresh
```

### Service Balance Top-Up Flow

```
1. Click "Artir" on service balance card (packages tab)
2. Modal shows personal balance available
3. Select transfer amount (quick or custom)
4. Confirm transfer
5. Amount moved from personal → service balance
6. Both balances refresh
```

---

**Last Updated:** February 2026
