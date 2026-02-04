# Cabinet, Packages, Promotions & Balance - Complete Documentation

**Last Updated:** 2026-02-04
**Status:** Production Ready (Payment Gateway Pending)

---

## Table of Contents

1. [Executive Summary](#executive-summary)
2. [System Architecture](#system-architecture)
3. [What is DONE (Completed Features)](#what-is-done)
4. [What is NOT DONE (Missing Features)](#what-is-not-done)
5. [What NEEDS TO BE DONE (TODO)](#what-needs-to-be-done)
6. [Feature Details](#feature-details)
7. [User Flows](#user-flows)
8. [API Reference](#api-reference)
9. [Database Schema](#database-schema)
10. [Known Issues](#known-issues)

---

## Executive Summary

### Overall Completion: ~95%

| Area | Status | Completion |
|------|--------|------------|
| **Cabinet Dashboard** | Production Ready | 95% |
| **Personal Account (Wallet)** | Production Ready | 95% |
| **Top-Up Balance** | UI Complete, Payment Mock | 80% |
| **Packages System** | Fully Functional | 100% |
| **Service Balance** | Fully Functional | 100% |
| **Listing Balance (Agencies)** | Fully Functional | 100% |
| **Promotions Backend** | Fully Functional | 100% |
| **Promotions Frontend** | Fully Functional | 95% |
| **Transaction History** | Fully Functional | 100% |
| **Admin Panel** | Fully Functional | 95% |
| **Auto-Renewal (Packages)** | Fully Functional | 100% |
| **Auto-Renewal (Promotions)** | Fully Functional | 100% |
| **Expiry Notifications** | Fully Functional | 100% |
| **Invoice/Receipt Generation** | Fully Functional | 100% |
| **Service Balance Top-Up** | Fully Functional | 100% |
| **Agency Member Management** | Fully Functional | 100% |

### Key Points

- The system is **production-ready** for core functionality
- **Payment gateway integration** is the main missing piece (currently mock/test mode)
- All promotion types (VIP, Premium, Highlight) are fully implemented
- Search results correctly prioritize promoted listings
- Auto-renewal works for both packages and promotions
- Email notifications sent for expiring packages (3, 1 days) and promotions (2 days)
- Invoice generation available in HTML format (printable to PDF)
- Agency member management with **bidirectional invitations** (owners invite users, users request to join)

---

## System Architecture

### Frontend Structure

```
apps/public/src/modules/
├── cabinet/
│   ├── components/
│   │   ├── CabinetSkeleton.tsx        # Loading skeleton
│   │   ├── CabinetTabs.tsx            # Tab navigation
│   │   ├── ListingPaymentInfo.tsx     # Payment status display
│   │   ├── ListingsSkeleton.tsx       # Listings loader
│   │   ├── TransactionsSkeleton.tsx   # Transactions loader
│   │   ├── TransactionsTable.tsx      # Transaction history table
│   │   └── AgencyMemberManagement.tsx # Agency member management
│   ├── hooks/
│   │   ├── useAgentRequests.ts        # Agency join requests
│   │   ├── useListings.ts             # User listings management
│   │   └── useTransactions.ts         # Transaction fetching
│   ├── views/
│   │   ├── CabinetTabView.tsx         # Dashboard with stats
│   │   ├── ListingsTabView.tsx        # User listings
│   │   ├── BiznesTabView.tsx          # Business entity management
│   │   └── ProfileTabView.tsx         # User profile
│   └── index.ts
│
├── packages/
│   ├── components/
│   │   ├── ActivePromotionCard.tsx        # Active promotion display
│   │   ├── BalanceDisplay.tsx             # Balance cards
│   │   ├── ListingQuotaWarning.tsx        # Agency quota warning
│   │   ├── PackageCard.tsx                # Package selection card
│   │   ├── PackageStatus.tsx              # Current package info
│   │   ├── PackageUpgradeModal.tsx        # Upgrade modal
│   │   ├── PromotionAnalyticsDashboard.tsx # Analytics
│   │   ├── PromotionPurchaseModal.tsx     # Buy promotion modal
│   │   ├── ScheduledPromotionCard.tsx     # Scheduled promotions
│   │   └── TopUpModal.tsx                 # Balance top-up modal
│   ├── hooks/
│   │   ├── useBalances.ts                 # Service & listing balance
│   │   ├── usePackages.ts                 # Available packages
│   │   ├── usePersonalAccount.ts          # Personal wallet
│   │   ├── usePromotions.ts               # Promotion management
│   │   └── useUserPackages.ts             # User's packages
│   └── views/
│       └── PackagesAndPromotionsView.tsx  # Main packages/promotions view
```

### Backend Structure

```
apps/api/src/
├── packages/
│   ├── packages.service.ts         # Package definitions & logic
│   ├── user-package.service.ts     # Purchase & subscription
│   ├── balance.service.ts          # Balance management
│   └── personal-account.service.ts # Wallet management
├── promotions/
│   ├── promotions.service.ts       # Promotion CRUD
│   └── promotions.controller.ts    # REST endpoints
├── listings/
│   └── services/
│       └── promotion.service.ts    # Promotion-specific logic
└── admin/
    ├── promotions-admin.controller.ts
    └── promotions-admin.service.ts
```

### Database Entities

```
packages/database/src/entities/
├── package.entity.ts           # Package definitions
├── user-package.entity.ts      # User subscriptions
├── service-balance.entity.ts   # Promotion credits
├── listing-balance.entity.ts   # Agency listing quota
├── promotion.entity.ts         # Active promotions
├── personal-account.entity.ts  # User wallet
├── transaction.entity.ts       # Transaction records
└── promotion-refund.entity.ts  # Refund tracking
```

---

## What is DONE

### 1. Cabinet Dashboard (95%)

| Feature | Status | Location |
|---------|--------|----------|
| Personal account balance display | DONE | `CabinetTabView.tsx` |
| "Artir" (Add balance) button | DONE | Opens TopUpModal |
| Listing statistics (total, published, rejected, expired) | DONE | Stats cards |
| Agency join requests display | DONE | With approve/reject |
| Transaction history table | DONE | With filtering & sorting |

### 2. Personal Account / Wallet (95%)

| Feature | Status | Notes |
|---------|--------|-------|
| Balance display | DONE | Real-time balance shown |
| Top-up modal | DONE | Amount selection, payment method |
| Quick amount buttons (20, 50, 100, 200, 500 AZN) | DONE | In TopUpModal |
| Payment method selection | DONE | Bank card, Terminal, Portmanat |
| New balance preview | DONE | Shows calculated new balance |
| Transaction creation | DONE | Records all top-ups |

**Limitation:** No real payment gateway - transactions auto-complete in test mode

### 3. Package System (95%)

| Feature | Status | Notes |
|---------|--------|-------|
| Package types (YK, Agency) | DONE | Separate packages per entity type |
| Package tiers (BASIC, SILVER, GOLD, PLATINUM) | DONE | 4 tiers with features |
| Service balance allocation | DONE | Credits for promotions |
| Listing balance for agencies | DONE | Quota management |
| Discount percentages (0-20%) | DONE | Applied to promotions |
| Duration flexibility (30, 60, 90 days) | DONE | Scales price & balance |
| Package stacking | DONE | New packages queue after current |
| Package status display | DONE | Active, pending, expired |
| Package history | DONE | Shows all purchased packages |
| Package upgrade modal | DONE | Compare and upgrade |

#### Package Pricing

**YK (Residential Complex) Packages:**
| Tier | Price | Service Balance | Discount |
|------|-------|-----------------|----------|
| BASIC | 600 AZN | 300 AZN | 0% |
| SILVER | 1,000 AZN | 600 AZN | 10% |
| GOLD | 1,400 AZN | 1,000 AZN | 15% |
| PLATINUM | 1,800 AZN | 1,500 AZN | 20% |

**Agency Packages:**
| Tier | Price | Service Balance | Listings | Discount |
|------|-------|-----------------|----------|----------|
| BASIC | 300 AZN | 150 AZN | 75 | 0% |
| SILVER | 500 AZN | 250 AZN | 150 | 0% |
| GOLD | 1,000 AZN | 500 AZN | 400 | 10% |
| PLATINUM | 1,500 AZN | 1,000 AZN | 500 | 15% |

### 4. Promotion System (95%)

| Feature | Status | Notes |
|---------|--------|-------|
| HIGHLIGHT (3 AZN, 7 days) | DONE | Yellow background highlight |
| FEATURED (5 AZN, 7 days) | DONE | Homepage featured section |
| TOP_PLACEMENT/VIP (10 AZN, 7 days) | DONE | Top of search results |
| Promotion purchase modal | DONE | Full UI with type selection |
| Pay from service balance | DONE | With package discount |
| Pay from personal account | DONE | Direct deduction |
| Promotion scheduling | DONE | Schedule for future date/time |
| Active promotions display | DONE | With countdown timer |
| Scheduled promotions display | DONE | With cancel option |
| Expired promotions display | DONE | With renew option |
| Promotion analytics dashboard | DONE | Basic metrics |
| Search results prioritization | DONE | VIP > Premium > Highlight > Regular |
| Cron expiration (5 min) | DONE | Auto-expire promotions |
| API response filtering | DONE | Only active promotions returned |

#### Promotion Types Explained

| Type | Price | Duration | Effect |
|------|-------|----------|--------|
| **HIGHLIGHT** | 3 AZN | 7 days | Yellow background on listing card |
| **FEATURED** | 5 AZN | 7 days | Appears in "Seçilmiş Elanlar" homepage section |
| **TOP_PLACEMENT (VIP)** | 10 AZN | 7 days | Always appears at top of search results |

### 5. Transaction History (100%)

| Feature | Status | Notes |
|---------|--------|-------|
| Filter tabs | DONE | All, Personal Account, Packages & Promotions |
| Transaction types | DONE | All types properly labeled |
| Azerbaijani labels | DONE | "Balans artırma", "Xərc", etc. |
| Status badges | DONE | Color-coded by status |
| Sorting | DONE | By date, by amount |
| Date formatting | DONE | Azerbaijani locale (az-AZ) |
| Pagination | DONE | With page navigation |

**Transaction Type Labels:**
```
top_up           → "Balans artırma"
purchase         → "Xərc"
refund           → "Geri qaytarma"
promotion_purchase → "Promosiya"
entity_published   → "Səhifə dərc edildi"
entity_unpublished → "Səhifə deaktiv edildi"
```

### 6. Listing Balance / Quota (Agencies) (100%)

| Feature | Status | Notes |
|---------|--------|-------|
| Quota display | DONE | Shows used/total |
| Quota warning | DONE | Alert when running low |
| Quota enforcement | DONE | Prevents exceeding limit |
| Upgrade prompt | DONE | Links to package upgrade |

### 7. Admin Panel (95%)

| Feature | Status | Notes |
|---------|--------|-------|
| Transactions list | DONE | With export, filters |
| Analytics tab | DONE | Revenue, success rate |
| Refunds tab | DONE | Full/partial refund |
| Disputes tab | DONE | Assign, resolve workflow |
| Package management | DONE | View, initialize |
| User packages view | DONE | All subscriptions |
| Promotion management | DONE | View, deactivate |
| Business applications | DONE | Review, approve, reject |
| Audit logs | DONE | Full activity tracking |

### 8. Business Entity Flow (100%)

| Step | Status | Notes |
|------|--------|-------|
| Business application form | DONE | `/business/apply` |
| Admin review | DONE | In admin panel |
| Entity creation | DONE | Draft → pending_review |
| Biznes tab display | DONE | Shows user's entities |
| Entity publish/unpublish | DONE | Activates package |
| Package activation on publish | DONE | Automatic |

---

## What is NOT DONE

### 1. Real Payment Gateway Integration

**Status:** Not Implemented
**Priority:** HIGH
**Impact:** Users cannot make real payments

**Current Behavior:**
- Top-up transactions auto-complete without actual payment
- Package purchases work but deduct from personal balance (which was added for free in test mode)
- Promotion purchases use balance (which was added for free)

**What's Needed:**
- Stripe or local payment gateway (Kapital Bank, PASHA Bank)
- Webhook handlers for payment confirmation
- Payment status tracking
- Error handling for failed payments

---

## What is DONE (Recently Completed)

### 1. Package Purchase Deducts from Personal Balance (DONE)

**Status:** Implemented
**Location:** `apps/api/src/packages/user-package.service.ts` (lines 89-96)

- Package purchases now deduct from personal balance
- Pessimistic locking prevents race conditions
- Throws error if insufficient balance

### 2. Auto-Renewal Feature for Packages (DONE)

**Status:** Implemented
**Location:** `apps/api/src/packages/user-package.service.ts`

- `toggleAutoRenewal()` method to enable/disable
- Cron job runs every 5 minutes to process renewals
- Sends success/failure email notifications
- Falls back to next renewal attempt if balance insufficient

### 3. Auto-Renewal Feature for Promotions (DONE)

**Status:** Implemented
**Location:** `apps/api/src/listings/services/promotion.service.ts`

- `toggleAutoRenewal()` method added
- `autoRenew` and `autoRenewFailedAt` fields on Promotion entity
- Cron job runs every 5 minutes after expiration
- Tries service balance first, then personal balance
- Sends success/failure email notifications
- API endpoint: `PATCH /listings/promotions/:id/auto-renew`

### 4. Expiry Notifications (DONE)

**Status:** Implemented

**Package Expiry Notifications:**
- Location: `apps/api/src/packages/user-package.service.ts` (lines 764-833)
- Cron job runs daily at 9 AM
- Sends notifications 7, 3, and 1 day before expiry
- HTML email with color-coded urgency

**Promotion Expiry Notifications:**
- Location: `apps/api/src/listings/services/promotion.service.ts` (lines 548-652)
- Cron job runs daily at 9 AM
- Sends notifications 2 days before expiry
- Tracks notification sent date to avoid duplicates

### 5. Invoice/Receipt Generation (DONE)

**Status:** Implemented
**Location:** `apps/api/src/packages/invoice.service.ts`

API Endpoints:
| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/packages/invoices` | GET | Get all user invoices |
| `/api/packages/invoices/:transactionId` | GET | Get invoice data |
| `/api/packages/invoices/:transactionId/html` | GET | Get HTML invoice (printable) |
| `/api/packages/invoices/:transactionId/send-email` | POST | Send invoice via email |
| `/api/packages/invoices/package/:userPackageId` | GET | Get package purchase invoice |

Features:
- Professional HTML invoice template
- Azerbaijani language support
- Color-coded status badges
- Print-ready CSS
- Email sending capability

### 6. Service Balance Direct Top-Up (DONE)

**Status:** Implemented
**Location:** `apps/api/src/packages/packages.controller.ts` (lines 156-190)

- API endpoint: `POST /api/packages/balance/service/top-up`
- Deducts from personal account first
- Then adds to service balance
- Records transaction for audit

---

## What NEEDS TO BE DONE

### Immediate Priority (Critical)

1. **Payment Gateway Integration**
   - Install Stripe or local payment provider SDK
   - Update TopUpModal with real payment flow
   - Add webhook endpoints for payment confirmation
   - Update transaction status after payment

### Medium-term Priority (Nice to Have)

1. **Analytics Improvements**
   - More detailed promotion analytics
   - ROI calculations
   - Comparative analysis (promoted vs non-promoted)

2. **PDF Invoice Generation** (Optional Enhancement)
   - Currently uses HTML invoices which can be printed to PDF
   - Could add server-side PDF generation for direct download

---

## Feature Details

### Cabinet Tabs

| Tab | Azerbaijani | Description |
|-----|-------------|-------------|
| Şəxsi Kabinet | Personal Cabinet | Dashboard with stats, balance, transactions |
| Mənim Elanlarım | My Listings | User's listings with status filters |
| Paketlər | Packages | Package management, promotions |
| Biznes | Business | Entity management (YK/Agency) |
| Profil | Profile | User profile edit |

### Listing Status Filters

| Status | Label | Description |
|--------|-------|-------------|
| all | Hamısı | All listings |
| payment_pending | Ödəniş gözlənilir | Awaiting payment |
| published | Saytda | Currently live |
| expired | Vaxtı bitmiş | Expired listings |
| pending | Təsdiqlənir | Under review |
| rejected | Rədd edildi | Rejected by moderation |

### Balance Types

1. **Personal Account (Şəxsi hesab)**
   - User's money wallet
   - Used for direct payments
   - Can be topped up

2. **Service Balance (Xidmət balansı)**
   - Credits from package purchase
   - Used for promotions with discount
   - Entity-specific (YK or Agency)

3. **Listing Balance (Elan balansı)**
   - Agencies only
   - Number of listings allowed
   - From package purchase

---

## User Flows

### Flow 1: Top-Up Personal Balance

```
1. User goes to Cabinet → "Şəxsi Kabinet" tab
2. Sees balance card with "Artır" button
3. Clicks "Artır" → TopUpModal opens
4. Enters amount (or clicks quick button: 20, 50, 100, 200, 500)
5. Selects payment method (Bank card, Terminal, Portmanat)
6. Sees new balance preview
7. Clicks "Balansı artır"
8. [CURRENTLY: Auto-completes, SHOULD: Redirect to payment]
9. Transaction appears in history
```

### Flow 2: Purchase a Package

```
1. User goes to Cabinet → "Paketlər" tab
2. Clicks "Paket al" button
3. Views available packages (BASIC, SILVER, GOLD, PLATINUM)
4. Selects a package → package card highlights
5. Clicks "Satın al" → Purchase modal opens
6. Reviews package details (price, duration, features)
7. Clicks "Təsdiqlə"
8. [CURRENTLY: Auto-activates, SHOULD: Deduct from personal balance]
9. Package appears in active packages
10. Service balance and listing quota (if agency) are set
```

### Flow 3: Promote a Listing

```
1. User goes to Cabinet → "Paketlər" → "Yerləşdirmələr" tab
2. Sees "Yeni Promosiya Al" section with listing grid
3. Clicks on a listing → PromotionPurchaseModal opens
4. Selects promotion type (Highlight/Featured/VIP)
5. Views pricing (with package discount if applicable)
6. Selects payment method (Service balance or Personal account)
7. Chooses start time (Now or Schedule)
8. Clicks "Promosiya et" or "Planlaşdır"
9. Promotion activates immediately or schedules
10. Listing appears in "Aktiv Promosiyalar"
```

### Flow 4: View Transactions

```
1. User goes to Cabinet → "Şəxsi Kabinet" tab
2. Scrolls to "Əməliyyat tarixçəsi" section
3. Uses filter tabs (Hamısı, Şəxsi hesab, Paketlər & Promosiyalar)
4. Views transactions with:
   - Type icon and label
   - Amount (+/-)
   - Date and time
   - Status badge
5. Can sort by date or amount
6. Pagination for many transactions
```

### Flow 5: Business Entity Setup

```
1. User applies for business at /business/apply
2. Admin reviews and approves in admin panel
3. User sees entity in "Biznes" tab
4. User clicks "Dərc et" to publish entity page
5. If package purchased, it activates
6. Entity page goes live
7. User can now post listings under entity
```

---

## API Reference

### Personal Account

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/personal-account` | GET | Get user's personal account |
| `/api/personal-account/top-up` | POST | Top up balance |
| `/api/personal-account/transactions` | GET | Get transaction history |

### Packages

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/packages` | GET | Get available packages |
| `/api/packages/user` | GET | Get user's packages |
| `/api/packages/purchase` | POST | Purchase a package |
| `/api/packages/my-packages/:id/auto-renew` | PATCH | Toggle package auto-renewal |
| `/api/packages/balance/service/top-up` | POST | Top up service balance directly |

### Promotions

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/promotions/my` | GET | Get user's promotions |
| `/api/promotions/pricing` | GET | Get promotion pricing |
| `/api/promotions/pricing/:listingId` | GET | Get pricing with discounts |
| `/api/promotions` | POST | Create promotion payment |
| `/api/promotions/schedule` | POST | Schedule a promotion |
| `/api/promotions/scheduled` | GET | Get scheduled promotions |
| `/api/promotions/:id/cancel` | DELETE | Cancel scheduled promotion |
| `/api/promotions/analytics` | GET | Get promotion analytics |
| `/api/listings/promotions/:id/auto-renew` | PATCH | Toggle promotion auto-renewal |

### Invoices

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/packages/invoices` | GET | Get all user invoices |
| `/api/packages/invoices/:transactionId` | GET | Get invoice data |
| `/api/packages/invoices/:transactionId/html` | GET | Get HTML invoice (printable) |
| `/api/packages/invoices/:transactionId/send-email` | POST | Send invoice via email |
| `/api/packages/invoices/package/:userPackageId` | GET | Get package invoice |

### Balances

| Endpoint | Method | Description |
|----------|--------|-------------|
| `/api/balance/service` | GET | Get service balance |
| `/api/balance/listing` | GET | Get listing balance (agencies) |
| `/api/balance/quota` | GET | Get quota status |

---

## Database Schema

### Package Entity

```typescript
enum PackageType {
  RESIDENTIAL_COMPLEX = 'residential_complex',
  AGENCY = 'agency',
}

enum PackageTier {
  BASIC = 'basic',
  SILVER = 'silver',
  GOLD = 'gold',
  PLATINUM = 'platinum',
}

interface Package {
  id: string;
  type: PackageType;
  tier: PackageTier;
  name: string;
  nameAz: string;
  price: number;
  durationDays: number;
  serviceBalance: number;
  listingBalance?: number;
  discountPercent: number;
  features: string[];
  description?: string;
  isActive: boolean;
}
```

### UserPackage Entity

```typescript
enum UserPackageStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

interface UserPackage {
  id: string;
  userId: string;
  packageId: string;
  entityType: string;
  entityId: string;
  startDate: Date;
  endDate: Date;
  status: UserPackageStatus;
  serviceBalanceInitial: number;
  listingBalanceInitial: number;
  paymentRef?: string;
  activatedAt?: Date;
  expiredAt?: Date;
  autoRenew: boolean;
}
```

### Promotion Entity

```typescript
enum PromotionType {
  HIGHLIGHT = 'highlight',
  FEATURED = 'featured',
  TOP_PLACEMENT = 'top_placement',
}

enum PromotionStatus {
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
  INACTIVE = 'inactive',
}

interface Promotion {
  id: string;
  listingId: string;
  type: PromotionType;
  startAt: Date;
  endAt: Date;
  status: PromotionStatus;
  paymentRef?: string;
  meta?: {
    impressions?: number;
    clicks?: number;
    boostCount?: number;
    lastBoostedAt?: string;
  };
}
```

### ServiceBalance Entity

```typescript
interface ServiceBalance {
  id: string;
  userId: string;
  entityType: string;
  entityId: string;
  balance: number;
  lastUpdated: Date;
}
```

### ListingBalance Entity

```typescript
interface ListingBalance {
  id: string;
  agencyId: string;
  quota: number;
  used: number;
  lastUpdated: Date;

  // Helper methods
  remaining(): number;
  hasQuota(): boolean;
}
```

### PersonalAccount Entity

```typescript
enum TransactionType {
  TOP_UP = 'top_up',
  PURCHASE = 'purchase',
  REFUND = 'refund',
}

enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

interface PersonalAccount {
  id: string;
  userId: string;
  balance: number;
  transactions: PersonalAccountTransaction[];
}
```

---

## Known Issues

### 1. Payment Gateway Not Integrated

**Issue:** All payments auto-complete without real money transfer
**Impact:** Platform cannot generate revenue
**Workaround:** For testing, transactions work normally with mock balance

### 2. Scheduled Promotions Timezone

**Issue:** Scheduled promotions may activate at wrong time in different timezones
**Impact:** Minor - affects scheduling accuracy
**Workaround:** Server time is used consistently (Azerbaijan timezone recommended)

### 3. PDF Invoice Generation

**Issue:** Invoices are HTML-based, not native PDF
**Impact:** Minor - users can print HTML to PDF
**Workaround:** Use browser's "Print to PDF" feature

---

## Files to Reference

### Core Implementation Files

- `apps/public/src/modules/packages/views/PackagesAndPromotionsView.tsx` - Main packages/promotions UI
- `apps/public/src/modules/packages/components/PromotionPurchaseModal.tsx` - Promotion purchase flow
- `apps/public/src/modules/packages/components/TopUpModal.tsx` - Balance top-up
- `apps/public/src/modules/cabinet/views/CabinetTabView.tsx` - Cabinet dashboard
- `apps/public/src/modules/cabinet/components/TransactionsTable.tsx` - Transaction history

### Hook Files

- `apps/public/src/modules/packages/hooks/usePromotions.ts` - Promotion hooks
- `apps/public/src/modules/packages/hooks/useBalances.ts` - Balance hooks
- `apps/public/src/modules/packages/hooks/usePersonalAccount.ts` - Wallet hook
- `apps/public/src/modules/packages/hooks/usePackages.ts` - Package hooks

### Backend Services

- `apps/api/src/packages/packages.service.ts` - Package logic
- `apps/api/src/packages/user-package.service.ts` - User package management
- `apps/api/src/packages/balance.service.ts` - Balance operations
- `apps/api/src/listings/services/promotion.service.ts` - Promotion logic

### Database Entities

- `packages/database/src/entities/package.entity.ts`
- `packages/database/src/entities/user-package.entity.ts`
- `packages/database/src/entities/promotion.entity.ts`
- `packages/database/src/entities/service-balance.entity.ts`
- `packages/database/src/entities/listing-balance.entity.ts`
- `packages/database/src/entities/personal-account.entity.ts`

---

## Comparison with Bina.az

| Feature | Our Platform | Bina.az | Status |
|---------|--------------|---------|--------|
| Package Tiers | 4 tiers | 5 tiers | Comparable |
| Package Pricing | 300-1,800 AZN | 300-1,800 AZN | Match |
| VIP/Premium/Highlight | All 3 types | All 3 types | Match |
| Service Balance | Included | Included | Match |
| Listing Quota (Agencies) | Implemented | Implemented | Match |
| Discounts | 0-20% | 0-20% | Match |
| Search Prioritization | VIP first | VIP first | Match |
| VIP/Premium Badges | Implemented | Implemented | Match |
| Homepage Sections | VIP & Premium | VIP & Premium | Match |
| Real Payment | NOT DONE | Done | Behind |
| Auto-Renewal | DONE | Done | Match |
| Expiry Notifications | DONE | Done | Match |
| Invoice/Receipt | DONE | Done | Match |
| User Analytics | Basic | Full | Behind |

**Overall:** 95% feature parity with bina.az. Main gap is payment gateway integration.

---

## Conclusion

The cabinet, packages, and promotions system is **functionally complete** for all core features. The only remaining work is:

1. **Payment gateway integration** (HIGH priority) - Connect to Stripe, Kapital Bank, or PASHA Bank

All other features are now implemented:
- Package purchase deducts from personal balance
- Auto-renewal for both packages and promotions
- Expiry notifications (7, 3, 1 days for packages; 2 days for promotions)
- Invoice/receipt generation (HTML format, printable to PDF)
- Direct service balance top-up

All UI components are built, all hooks are functional, and the backend fully supports all operations. The system is **production-ready** once real payment processing is added.

---

*Documentation updated on 2026-02-03*
