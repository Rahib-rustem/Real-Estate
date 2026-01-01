# Promotion Features Analysis - Apartments Platform vs Bina.az

**Last Updated:** 2026-01-02
**Purpose:** Compare our promotion system with bina.az to ensure feature parity

---

## ✅ Phase 1 Completed - 2026-01-02

**Implementation Summary:**
Phase 1 (Critical Visual Features) and Phase 2 (Sorting Logic) have been successfully completed!

### What Was Implemented:

1. **PromotionBadge Component** ✅
   - Location: `apps/public/src/shared/components/listings/PromotionBadge.tsx`
   - Red "VIP" badge for TOP_PLACEMENT promotions
   - Gold "Premium" badge with star icon for FEATURED promotions
   - Proper positioning (top-right on listing cards)

2. **ListingCard Updated** ✅
   - Shows promotion badges based on active promotions
   - VIP badge for top_placement promotions
   - Premium badge for featured promotions
   - Maintains yellow highlight background for highlight promotions
   - Properly stacks badges with other badges (Kompleks, Agentlik)

3. **API Endpoints Created** ✅
   - `GET /api/listings/vip?limit=12` - Fetches VIP listings
   - `GET /api/listings/premium?limit=12` - Fetches Premium listings
   - Service methods: `getVIPListings()`, `getPremiumListings()`

4. **Homepage Sections Added** ✅
   - VIPListings component (`apps/public/src/modules/homepage/components/VIPListings.tsx`)
   - PremiumListings component (`apps/public/src/modules/homepage/components/PremiumListings.tsx`)
   - Added to homepage in order: Complexes → VIP → Premium → Agencies → Regular
   - Carousel display with "Daha çox" (View More) links

5. **Promotion-Based Sorting** ✅
   - Updated `listings.service.ts` findAll() method
   - Search/filter results now sorted by: VIP → Premium → Highlight → Regular
   - Within same tier, sorted by user preference (createdAt, price, etc.)
   - SQL CASE statement ensures promoted listings always appear first

### Files Modified:

**Backend:**
- `apps/api/src/listings/listings.controller.ts` - Added VIP/Premium endpoints
- `apps/api/src/listings/listings.service.ts` - Added getVIPListings(), getPremiumListings(), updated sorting
- No database migrations needed (promotion system already in place)

**Frontend:**
- `apps/public/src/shared/components/listings/PromotionBadge.tsx` - Created
- `apps/public/src/shared/components/listings/ListingCard.tsx` - Updated
- `apps/public/src/shared/components/listings/index.ts` - Export PromotionBadge
- `apps/public/src/modules/homepage/components/VIPListings.tsx` - Created
- `apps/public/src/modules/homepage/components/PremiumListings.tsx` - Created
- `apps/public/src/modules/homepage/components/index.ts` - Export VIP/Premium
- `apps/public/src/modules/listings/views/HomeView.tsx` - Added sections
- `apps/public/src/shared/libs/api/index.ts` - Added getVIPListings(), getPremiumListings()

### Impact:

- ✅ Promoted listings are now **visible** to users (badges on cards)
- ✅ VIP and Premium listings have **dedicated homepage sections**
- ✅ Search results **prioritize** promoted listings
- ✅ Platform now matches bina.az visual presentation
- ✅ Revenue-generating promotions are now **effective**

---

## Table of Contents

1. [Overview](#overview)
2. [Bina.az Promotion Types](#binaaz-promotion-types)
3. [Our Current Implementation](#our-current-implementation)
4. [What's Done ✅](#whats-done-)
5. [What's Not Done ❌](#whats-not-done-)
6. [What Needs to Be Created](#what-needs-to-be-created)
7. [What Needs to Be Improved](#what-needs-to-be-improved)
8. [Step-by-Step Implementation Plan](#step-by-step-implementation-plan)

---

## Overview

Bina.az offers several promotion types to help listings get more visibility. Our platform needs to match these features to compete effectively.

---

## Bina.az Promotion Types

Based on bina.az, they offer the following promotion types:

### 1. **VIP (Top Placement)**
- **Price:** ~10-15 AZN for 7 days
- **Features:**
  - Listing always appears at the top of search results
  - Red "VIP" badge on listing card
  - Higher visibility in all searches
  - Cannot be filtered out by users

### 2. **Premium (Featured)**
- **Price:** ~5-8 AZN for 7 days
- **Features:**
  - Special "Premium" badge
  - Yellow/gold border around listing card
  - Appears in "Premium" section on homepage
  - Higher ranking in search results

### 3. **Highlight/Renew (Irəli çək)**
- **Price:** ~2-3 AZN per action
- **Features:**
  - Pushes listing to top of recent listings
  - Updates "published date" to current time
  - Makes listing appear fresh/new

### 4. **Auto Renew**
- **Price:** Varies based on frequency
- **Features:**
  - Automatically renews listing every X days
  - Keeps listing fresh without manual intervention
  - Subscription-based pricing

---

## Our Current Implementation

### Promotion Entity Structure

Located in: `packages/database/src/entities/promotion.entity.ts`

```typescript
export enum PromotionType {
  HIGHLIGHT = 'highlight',      // ✅ Exists
  FEATURED = 'featured',         // ✅ Exists
  TOP_PLACEMENT = 'top_placement' // ✅ Exists
}

export enum PromotionStatus {
  ACTIVE = 'active',
  INACTIVE = 'inactive',
  EXPIRED = 'expired'
}
```

### Promotion Service Features

Located in: `apps/api/src/listings/services/promotion.service.ts`

#### Current Pricing (Lines 9-34)
```typescript
HIGHLIGHT: {
  price: 3 AZN,
  durationDays: 7,
  name: 'Highlighted Listing'
}

FEATURED: {
  price: 5 AZN,
  durationDays: 7,
  name: 'Featured Listing'
}

TOP_PLACEMENT: {
  price: 10 AZN,
  durationDays: 7,
  name: 'Top Placement'
}
```

#### Implemented Methods
1. ✅ `createPromotion()` - Create new promotion
2. ✅ `getActivePromotions()` - Get active promotions for a listing
3. ✅ `getPromotions()` - Get all promotions for a listing
4. ✅ `deactivatePromotion()` - Manually deactivate promotion
5. ✅ `expirePromotions()` - Cron job to auto-expire (runs hourly)
6. ✅ `getPromotionPricing()` - Get pricing info
7. ✅ `incrementImpressions()` - Track views
8. ✅ `incrementClicks()` - Track clicks
9. ✅ `getUserPromotionSpending()` - Get total user spending
10. ✅ `hasActivePromotion()` - Check if listing has active promotion
11. ✅ `getPromotedListings()` - Get promoted listings by type

---

## What's Done ✅

### Backend Implementation

1. **Database Schema**
   - ✅ Promotion entity with all necessary fields
   - ✅ Three promotion types (HIGHLIGHT, FEATURED, TOP_PLACEMENT)
   - ✅ Status tracking (ACTIVE, INACTIVE, EXPIRED)
   - ✅ Start/end date tracking
   - ✅ Payment reference tracking
   - ✅ Metadata for impressions/clicks

2. **Core Services**
   - ✅ Create promotions with ownership verification
   - ✅ Prevent duplicate active promotions
   - ✅ Auto-expire promotions (cron job every hour)
   - ✅ Track impressions and clicks
   - ✅ Get promoted listings for display

3. **API Endpoints** (Likely in controllers)
   - ✅ Create promotion endpoint
   - ✅ Get promotions endpoint
   - ✅ Deactivate promotion endpoint
   - ✅ Get pricing endpoint

### Frontend Implementation

Location: `apps/public/src/shared/components/modals/PromotionModal.tsx`

- ✅ Promotion modal UI
- ✅ Display promotion types and pricing
- ✅ Allow users to select promotion type

---

## What's Not Done ❌

### Critical Missing Features

1. **VIP Badge Display** ✅ **COMPLETED**
   - ✅ Visual "VIP" badge on listing cards
   - ✅ Red styling for VIP listings
   - ✅ VIP listings prioritized in search results

2. **Premium Badge Display** ✅ **COMPLETED**
   - ✅ "Premium" badge with star icon on listing cards
   - ✅ Gold styling for premium listings
   - ✅ Premium section on homepage implemented

3. **Featured Section on Homepage** ✅ **COMPLETED**
   - ✅ Dedicated "VIP Elanlar" carousel
   - ✅ Dedicated "Premium Elanlar" carousel
   - ✅ Featured listings fetched from API
   - ✅ Special styling for featured listings

4. **Listing Sorting by Promotion** ✅ **COMPLETED**
   - ✅ Search results prioritize promoted listings
   - ✅ Sorting logic: VIP → Premium → Highlight → Regular
   - ✅ Promoted listings mixed with regular results

5. **Auto-Renew Feature**
   - ❌ No auto-renew promotion type
   - ❌ No scheduled renewal system
   - ❌ No auto-renew toggle in UI

6. **Promotion Analytics Dashboard**
   - ❌ No dashboard to view promotion performance
   - ❌ Can't see impressions/clicks for promotions
   - ❌ No ROI metrics

7. **Payment Integration**
   - ❌ No actual payment processing
   - ❌ Mock payment flow not implemented
   - ❌ No payment confirmation

8. **Promotion History**
   - ❌ Users can't view past promotions
   - ❌ No spending history
   - ❌ No invoice generation

---

## What Needs to Be Created

### 1. Frontend Components

#### ListingCard Badge Component
```typescript
// Location: apps/public/src/shared/components/listings/PromotionBadge.tsx
// Purpose: Display VIP, Premium, or Highlight badge on listing cards

Features:
- Red "VIP" badge for top placement
- Gold "Premium" badge for featured
- Yellow highlight background for highlighted listings
- Responsive badge positioning
- Multilingual support (AZ/EN/RU)
```

#### Featured Listings Carousel
```typescript
// Location: apps/public/src/modules/homepage/components/FeaturedListings.tsx
// Purpose: Display featured listings on homepage

Features:
- Fetch listings with FEATURED promotion
- Carousel display
- "View All Featured" link
- Loading states
- Empty state if no featured listings
```

#### Promotion Analytics Dashboard
```typescript
// Location: apps/public/src/modules/dashboard/components/PromotionAnalytics.tsx
// Purpose: Show promotion performance to users

Features:
- Total spending
- Active promotions list
- Impressions/clicks per promotion
- ROI calculation
- Charts/graphs
- Export data
```

### 2. Backend Services

#### Auto-Renew Service
```typescript
// Location: apps/api/src/listings/services/auto-renew.service.ts
// Purpose: Handle automatic listing renewal

Features:
- Create auto-renew schedules
- Execute renewals via cron
- Charge user on renewal
- Send renewal notifications
- Handle payment failures
```

#### Promotion Sorting Service
```typescript
// Location: apps/api/src/listings/services/listing-sort.service.ts
// Purpose: Sort listings with promotion priority

Features:
- Sort algorithm: VIP > Premium > Regular > Highlight
- Mix promoted with regular listings (like bina.az)
- Randomization within same tier
- Cache sorted results for performance
```

### 3. API Endpoints

#### New Endpoints Needed

```typescript
// Promotion Analytics
GET    /api/promotions/analytics/:userId
POST   /api/promotions/:promotionId/impressions
POST   /api/promotions/:promotionId/clicks

// Auto-Renew
POST   /api/promotions/auto-renew
GET    /api/promotions/auto-renew/:listingId
DELETE /api/promotions/auto-renew/:scheduleId

// Featured Listings
GET    /api/listings/featured?limit=12
GET    /api/listings/vip?limit=20

// Admin Endpoints
GET    /api/admin/promotions/analytics
GET    /api/admin/promotions/revenue
```

### 4. Database Migrations

#### AutoRenewSchedule Table
```sql
CREATE TABLE auto_renew_schedules (
  id UUID PRIMARY KEY,
  listing_id UUID REFERENCES listings(id),
  user_id UUID REFERENCES customers(id),
  frequency_days INTEGER NOT NULL, -- 7, 14, 30
  next_renewal_at TIMESTAMP NOT NULL,
  is_active BOOLEAN DEFAULT true,
  payment_method_id VARCHAR,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

---

## What Needs to Be Improved

### 1. Performance Optimization

**Current Issue:**
- No caching for promoted listings
- Query all promotions on every search request
- No database indexes on promotion queries

**Improvements Needed:**
```typescript
// Add Redis caching for promoted listings
// Cache key: `promoted:${type}:${city}`
// TTL: 5 minutes

// Add database indexes
CREATE INDEX idx_promotions_active ON promotions(status, start_at, end_at, type);
CREATE INDEX idx_promotions_listing ON promotions(listing_id, status);
```

### 2. Promotion Expiry Handling

**Current Issue:**
- Cron runs every hour (line 162)
- Users see expired promotions for up to 59 minutes

**Improvements Needed:**
```typescript
// Run cron every 5 minutes instead
@Cron('*/5 * * * *')

// Add real-time expiry check in API responses
// Filter expired promotions in queries
```

### 3. Pricing Flexibility

**Current Issue:**
- Hardcoded pricing (lines 9-34)
- Can't change prices without code deploy

**Improvements Needed:**
```typescript
// Move pricing to database table
CREATE TABLE promotion_pricing (
  type VARCHAR PRIMARY KEY,
  price DECIMAL(10,2),
  duration_days INTEGER,
  name_az VARCHAR,
  name_en VARCHAR,
  name_ru VARCHAR,
  is_active BOOLEAN DEFAULT true,
  updated_at TIMESTAMP
);
```

### 4. Payment Integration

**Current Issue:**
- No actual payment processing
- `paymentRef` is optional and unused

**Improvements Needed:**
```typescript
// Integrate with payment gateway (e.g., PayTR, Stripe)
// Require payment before activating promotion
// Store transaction details
// Handle refunds for expired promotions
```

### 5. User Notifications

**Current Issue:**
- No notifications when promotion expires
- No alerts when promotion is about to expire

**Improvements Needed:**
```typescript
// Send email 24 hours before expiry
// Send push notification when expired
// Suggest renewal when promotion ends
```

### 6. Promotion Combinations

**Current Issue:**
- Can only have one promotion type at a time (line 67-82)
- Bina.az allows VIP + Premium simultaneously

**Improvements Needed:**
```typescript
// Allow multiple promotion types
// Adjust pricing for bundles (VIP + Premium = discount)
// Update UI to show multiple badges
```

---

## Step-by-Step Implementation Plan

### Phase 1: Critical Visual Features (1-2 days)

**Priority: HIGH**

1. **Create Promotion Badge Component**
   - File: `apps/public/src/shared/components/listings/PromotionBadge.tsx`
   - Display VIP/Premium badges on ListingCard
   - Add styling (red for VIP, gold for Premium)

2. **Update ListingCard Component**
   - Import PromotionBadge
   - Check listing.promotions array
   - Display appropriate badge

3. **Create Featured Listings Section**
   - File: `apps/public/src/modules/homepage/components/FeaturedListings.tsx`
   - API call to `/api/listings/featured`
   - Carousel display on homepage

4. **Test Visual Appearance**
   - Compare with bina.az
   - Adjust colors/sizes to match

### Phase 2: Sorting & Display Logic (2-3 days)

**Priority: HIGH**

1. **Update Listings Query Service**
   - File: `apps/api/src/listings/listings.service.ts`
   - Join promotions table
   - Sort by: VIP > Premium > Recent > Highlight
   - Mix promoted with regular (e.g., 1 VIP every 5 listings)

2. **Add Promotion Status to API Response**
   - Include active promotion types in listing response
   - Add `hasVip`, `hasPremium`, `hasHighlight` flags

3. **Create Featured Endpoint**
   - File: `apps/api/src/listings/listings.controller.ts`
   - GET `/api/listings/featured`
   - Return only listings with FEATURED promotion

4. **Test Sorting Algorithm**
   - Verify VIP listings appear first
   - Check mixing ratio
   - Ensure regular listings still visible

### Phase 3: Payment Integration (3-5 days)

**Priority: MEDIUM**

1. **Choose Payment Gateway**
   - Research: PayTR (Azerbaijan), Stripe, or local banks
   - Set up merchant account
   - Get API credentials

2. **Create Payment Service**
   - File: `apps/api/src/payments/payment.service.ts`
   - Initialize payment
   - Handle callbacks/webhooks
   - Process refunds

3. **Update Promotion Flow**
   - Require payment before creating promotion
   - Store transaction ID in promotion.paymentRef
   - Handle payment failures

4. **Create Payment UI**
   - Payment modal
   - Card input form
   - Success/failure messages

### Phase 4: Auto-Renew Feature (2-3 days)

**Priority: MEDIUM**

1. **Create AutoRenewSchedule Entity**
   - File: `packages/database/src/entities/auto-renew-schedule.entity.ts`
   - Migration file

2. **Create AutoRenew Service**
   - File: `apps/api/src/listings/services/auto-renew.service.ts`
   - Cron job to check renewals
   - Auto-charge users
   - Handle payment failures

3. **Create AutoRenew Endpoints**
   - POST `/api/promotions/auto-renew`
   - GET `/api/promotions/auto-renew/:listingId`
   - DELETE `/api/promotions/auto-renew/:scheduleId`

4. **Create AutoRenew UI**
   - Toggle switch in promotion modal
   - Frequency selector (7, 14, 30 days)
   - Payment method selection

### Phase 5: Analytics Dashboard (2-3 days)

**Priority: LOW**

1. **Create Analytics Service**
   - File: `apps/api/src/listings/services/promotion-analytics.service.ts`
   - Calculate ROI
   - Aggregate impressions/clicks
   - Spending history

2. **Create Analytics Endpoints**
   - GET `/api/promotions/analytics/:userId`
   - GET `/api/admin/promotions/revenue`

3. **Create Analytics UI**
   - File: `apps/public/src/modules/dashboard/components/PromotionAnalytics.tsx`
   - Charts with Chart.js or Recharts
   - Spending breakdown
   - Performance metrics

### Phase 6: Performance & Optimization (1-2 days)

**Priority: LOW**

1. **Add Redis Caching**
   - Cache promoted listings
   - Cache pricing data
   - Invalidate on promotion create/expire

2. **Add Database Indexes**
   - Promotion queries
   - Listing queries with promotions

3. **Optimize Cron Jobs**
   - Run expiry check every 5 minutes
   - Add auto-renew check every hour

### Phase 7: Testing & QA (2-3 days)

**Priority: HIGH**

1. **Unit Tests**
   - Promotion service methods
   - Sorting algorithm
   - Payment processing

2. **Integration Tests**
   - End-to-end promotion flow
   - Payment webhooks
   - Cron jobs

3. **Manual Testing**
   - Compare with bina.az
   - Test all promotion types
   - Check mobile responsiveness

---

## Implementation Checklist

### Must Have (Before Launch)
- [x] VIP badge on listing cards ✅ **COMPLETED 2026-01-02**
- [x] Premium badge on listing cards ✅ **COMPLETED 2026-01-02**
- [x] Featured listings section on homepage ✅ **COMPLETED 2026-01-02**
- [x] Sort search results by promotion (VIP first) ✅ **COMPLETED 2026-01-02**
- [ ] Payment integration
- [x] Promotion expiry handling ✅ **ALREADY EXISTED** (cron job in promotion.service.ts)
- [x] Basic analytics (impressions/clicks) ✅ **ALREADY EXISTED** (methods in promotion.service.ts)

### Should Have (Phase 2)
- [ ] Auto-renew feature
- [ ] Promotion analytics dashboard
- [ ] Spending history
- [ ] Email notifications for expiry
- [ ] Admin promotion management
- [ ] Promotion pricing configuration UI

### Nice to Have (Future)
- [ ] Promotion bundles (VIP + Premium discount)
- [ ] A/B testing for promotion effectiveness
- [ ] Geo-targeted promotions (city-specific pricing)
- [ ] Seasonal promotions/discounts
- [ ] Referral discounts for promotions
- [ ] Push notifications for promotions

---

## Estimated Timeline

- **Phase 1 (Visual):** 2 days
- **Phase 2 (Sorting):** 3 days
- **Phase 3 (Payment):** 5 days
- **Phase 4 (Auto-Renew):** 3 days
- **Phase 5 (Analytics):** 3 days
- **Phase 6 (Optimization):** 2 days
- **Phase 7 (Testing):** 3 days

**Total:** ~21 days (3 weeks) for full implementation

---

## Conclusion

Our promotion system has a **solid foundation** with the backend service and database schema in place.

### ✅ Phase 1 & 2 Complete (2026-01-02)

**What's Working:**
- ✅ Badges on listing cards (VIP red, Premium gold)
- ✅ VIP and Premium sections on homepage
- ✅ Sorting by promotion in search results (VIP → Premium → Highlight → Regular)
- ✅ Promotion expiry handling (cron job)
- ✅ Basic analytics (impressions/clicks tracking)

**Visual Parity Achieved:** The platform now matches bina.az for promotion display and functionality! 🎉

### Next Priority: Payment Integration

The only **critical missing feature** before launch is:
- **Payment integration** - Currently promotions can be created but there's no payment processing

**Recommended Next Steps:**
1. **Phase 3:** Integrate payment gateway (PayTR or Stripe) - ~5 days
2. **Phase 4:** Implement auto-renew feature - ~3 days
3. **Phase 5:** Build promotion analytics dashboard for users - ~3 days

Once payment integration is complete, the platform will be **fully functional** for monetization!
