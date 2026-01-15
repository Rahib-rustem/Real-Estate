# 👥 User Tier System - Complete Explanation

**Last Updated**: January 14, 2026
**Status**: ✅ Fully Functional & Production Ready

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [User Tiers Explained](#user-tiers-explained)
3. [How Tier Assignment Works](#how-tier-assignment-works)
4. [Approval Flow by Tier](#approval-flow-by-tier)
5. [Admin Approval Process](#admin-approval-process)
6. [Tier Upgrade Process](#tier-upgrade-process)
7. [Edge Cases & Scenarios](#edge-cases--scenarios)
8. [Configuration](#configuration)

---

## Overview

The User Tier System is a **multi-level user classification system** that determines:
- How many listings a user can create
- Whether listings require manual admin approval
- How long listings stay active

**Purpose**: Protect platform from spam and abuse while rewarding trusted users with better privileges.

---

## User Tiers Explained

### 🆕 NEW Tier (Default)

**Who Gets This**:
- Brand new accounts (< 30 days old)
- Unverified phone numbers
- Any new user on first signup

**Privileges**:
```
✅ Can create listings: YES
📊 Max active listings: 3
📅 Max listings per week: 5
⏰ Listing duration: 30 days
🔒 Requires approval: ALWAYS (even after first)
```

**Auto-Approval**: ❌ NO - ALL listings require manual admin approval

**First Listing**: ⚠️ ALWAYS requires manual approval (security measure)

**Rationale**: New users are unknown entities. Manual approval prevents spam and ensures quality.

---

### ✅ VERIFIED Tier

**Who Gets This**:
- Phone number verified AND
- Account age > 30 days

**Privileges**:
```
✅ Can create listings: YES
📊 Max active listings: 10
📅 Max listings per week: 20
⏰ Listing duration: 45 days
🔒 Requires approval: NO (after first listing)
```

**Auto-Approval**: ✅ YES - Listings auto-approved if they pass validation

**First Listing**: ⚠️ ALWAYS requires manual approval (security measure)

**Subsequent Listings**: ✅ Auto-approved if:
- Passes duplicate detection
- Passes validation checks
- Passes AI moderation (if enabled)

**Rationale**: Users who verified phone and stayed 30+ days are trusted. Reward them with auto-approval.

---

### 💎 PREMIUM Tier

**Who Gets This**:
- Users who pay for premium subscription
- Manually upgraded by admins

**Privileges**:
```
✅ Can create listings: YES
📊 Max active listings: 50
📅 Max listings per week: UNLIMITED
⏰ Listing duration: 60 days
🔒 Requires approval: NO
```

**Auto-Approval**: ✅ YES - Almost always auto-approved

**First Listing**: ✅ Auto-approved (exception to first-listing rule)

**Rationale**: Paying customers get premium treatment. They've invested in the platform.

---

### 🏢 AGENT Tier

**Who Gets This**:
- Real estate agents (user.userType === 'agent')
- Users with agency associations
- Manually assigned by admins

**Privileges**:
```
✅ Can create listings: YES
📊 Max active listings: UNLIMITED
📅 Max listings per week: UNLIMITED
⏰ Listing duration: 60 days
🔒 Requires approval: NO
```

**Auto-Approval**: ✅ YES - Always auto-approved

**First Listing**: ✅ Auto-approved (exception to first-listing rule)

**Rationale**: Professional agents need unlimited access. They're verified professionals.

---

## How Tier Assignment Works

### Automatic Tier Calculation

**File**: `user-tier.service.ts` → `calculateUserTier()`

```typescript
async calculateUserTier(user: Customer): Promise<UserTier> {
  const accountAge = Date.now() - new Date(user.createdAt).getTime();
  const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

  // RULE 1: If user type is 'agent' → AGENT tier
  if (user.userType === 'agent') {
    return UserTier.AGENT;
  }

  // RULE 2: If phone verified AND account > 30 days → VERIFIED tier
  if (user.isVerified && accountAge > thirtyDaysMs) {
    return UserTier.VERIFIED;
  }

  // RULE 3: Default → NEW tier
  return UserTier.NEW;
}
```

### When Tier is Calculated

1. **First time user creates listing**:
   - System checks if user has tier record
   - If not, creates tier record with `calculateUserTier()`
   - Tier stored in `user_tier` table

2. **Manual recalculation**:
   - Admin can call `recalculateUserTier(userId)`
   - Useful if user properties changed (phone verified, account age)

3. **Manual upgrade**:
   - Admin can call `upgradeTier(userId, newTier)`
   - For PREMIUM or special cases

### Database Structure

**Table**: `user_tier`

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_id | UUID | Foreign key to customers |
| tier | ENUM | NEW, VERIFIED, PREMIUM, AGENT |
| upgraded_at | TIMESTAMP | When tier was assigned/updated |
| created_at | TIMESTAMP | When record was created |

---

## Approval Flow by Tier

### 📊 Decision Flow Diagram

```
User Submits Listing
        ↓
Check User Tier
        ↓
   ┌────┴────┐
   │   Tier?  │
   └────┬────┘
        │
   ┌────┼────┬────┬────┐
   │    │    │    │    │
  NEW VERIFIED PREMIUM AGENT
   │    │    │    │    │
   ↓    ↓    ↓    ↓    ↓

NEW TIER:
├─ First listing? YES → ⏳ PENDING (Manual Approval)
└─ Subsequent listings → ⏳ PENDING (Manual Approval)

VERIFIED TIER:
├─ First listing? YES → ⏳ PENDING (Manual Approval)
└─ Subsequent listings:
    ├─ Passes validation? YES → ✅ AUTO-APPROVED
    └─ Fails validation? NO → ⏳ PENDING (Manual Approval)

PREMIUM TIER:
├─ First listing? → ✅ AUTO-APPROVED (Exception)
└─ Subsequent listings:
    ├─ Passes validation? YES → ✅ AUTO-APPROVED
    └─ Fails validation? NO → ⏳ PENDING (Manual Approval)

AGENT TIER:
├─ First listing? → ✅ AUTO-APPROVED (Exception)
└─ Subsequent listings:
    ├─ Passes validation? YES → ✅ AUTO-APPROVED
    └─ Fails validation? NO → ⏳ PENDING (Manual Approval)
```

### Code Implementation

**File**: `listings.service.ts` → `create()` method

```typescript
async create(userId: string, dto: CreateListingDto) {
  // Get user tier
  const userTier = await this.userTierService.getUserTier(userId);

  // Check if first listing
  const isFirstListing = await this.isFirstListing(userId);

  // Run validations
  const validationResult = await this.validationService.validateListing(dto);

  // DECISION LOGIC
  let status = ListingStatus.PENDING; // Default to pending

  if (isFirstListing) {
    // RULE 1: First listing ALWAYS requires approval (except AGENT/PREMIUM)
    if (userTier === UserTier.AGENT || userTier === UserTier.PREMIUM) {
      status = ListingStatus.PUBLISHED; // Auto-approve for AGENT/PREMIUM
    } else {
      status = ListingStatus.PENDING; // Manual approval required
    }
  } else {
    // RULE 2: Subsequent listings
    if (userTier === UserTier.NEW) {
      // NEW users ALWAYS require manual approval
      status = ListingStatus.PENDING;
    } else if (userTier === UserTier.VERIFIED || userTier === UserTier.PREMIUM || userTier === UserTier.AGENT) {
      // VERIFIED+ users auto-approved if validation passes
      if (validationResult.isValid && !requiresManualApproval) {
        status = ListingStatus.PUBLISHED; // Auto-approve
      } else {
        status = ListingStatus.PENDING; // Manual approval if issues
      }
    }
  }

  // Save listing with determined status
  const listing = await this.saveListing(userId, dto, status);

  // Send appropriate notifications
  if (status === ListingStatus.PENDING) {
    await this.notifyAdmins(listing); // Notify admins for approval
  } else if (status === ListingStatus.PUBLISHED) {
    await this.notifyUser(listing, 'approved'); // Notify user of auto-approval
  }

  return listing;
}
```

---

## Admin Approval Process

### 1. Listing Appears in Moderation Queue

**Location**: Admin Panel → Moderation Queue

**File**: `apps/admin/src/pages/ModerationQueue.tsx`

**What Admin Sees**:
```
┌─────────────────────────────────────────────────────────┐
│ Moderation Queue                                        │
├─────────────────────────────────────────────────────────┤
│ Filter: [All Status ▼] [All Categories ▼] [Search...]  │
├─────────────────────────────────────────────────────────┤
│                                                          │
│ Listing #1234 - "2BR Apartment in City Center"         │
│ Status: PENDING | Category: Apartments                  │
│ Owner: John Doe (NEW TIER) | First Listing: YES        │
│ Validation Score: 85/100                                │
│                                                          │
│ [View Details] [✅ Approve] [❌ Reject]                  │
│                                                          │
├─────────────────────────────────────────────────────────┤
│ ... more listings ...                                   │
└─────────────────────────────────────────────────────────┘
```

### 2. Admin Reviews Listing

**Admin Checks**:
1. ✅ Photos are property photos (not random images)
2. ✅ Description is appropriate and accurate
3. ✅ Price is reasonable
4. ✅ Address is valid
5. ✅ Contact information is legitimate
6. ✅ No duplicate of existing listing
7. ✅ Complies with platform policies

### 3. Admin Takes Action

#### Option A: Approve Listing

**Code**: `admin.service.ts` → `approveListing()`

```typescript
async approveListing(listingId: string, adminId: string) {
  // Update listing status
  await this.listingRepository.update(listingId, {
    status: ListingStatus.PUBLISHED,
    publishedAt: new Date(),
  });

  // Log audit trail
  await this.auditService.log({
    action: 'listing.approved',
    performedBy: adminId,
    entityType: 'listing',
    entityId: listingId,
  });

  // Send notification to user
  const listing = await this.listingRepository.findOne({ where: { id: listingId } });
  await this.notificationService.create({
    recipientId: listing.ownerId,
    recipientType: 'customer',
    type: 'listing_approved',
    title: 'Listing Approved',
    titleAz: 'Elan təsdiq edildi',
    message: 'Your listing has been approved and is now published.',
    messageAz: 'Elanınız təsdiq edildi və indi dərc olunub.',
    relatedEntityType: 'listing',
    relatedEntityId: listingId,
  });

  // Send WebSocket real-time notification
  this.websocketGateway.sendToUser(listing.ownerId, {
    type: 'listing_approved',
    listingId: listingId,
  });
}
```

**What Happens**:
1. Listing status → PUBLISHED
2. Listing appears on public website
3. User receives notification: "Your listing has been approved!"
4. User can see listing in their dashboard
5. Audit log records who approved when

#### Option B: Reject Listing

**Code**: `admin.service.ts` → `rejectListing()`

```typescript
async rejectListing(listingId: string, adminId: string, reason: string) {
  // Update listing status
  await this.listingRepository.update(listingId, {
    status: ListingStatus.REJECTED,
    rejectionReason: reason,
  });

  // Log audit trail
  await this.auditService.log({
    action: 'listing.rejected',
    performedBy: adminId,
    entityType: 'listing',
    entityId: listingId,
    metadata: { reason },
  });

  // Increment user's rejection count (affects future auto-approval)
  await this.userTierService.incrementRejectedCount(listing.ownerId);

  // Send notification to user
  await this.notificationService.create({
    recipientId: listing.ownerId,
    recipientType: 'customer',
    type: 'listing_rejected',
    title: 'Listing Rejected',
    titleAz: 'Elan rədd edildi',
    message: `Your listing was rejected. Reason: ${reason}`,
    messageAz: `Elanınız rədd edildi. Səbəb: ${reason}`,
    relatedEntityType: 'listing',
    relatedEntityId: listingId,
  });

  // Send WebSocket real-time notification
  this.websocketGateway.sendToUser(listing.ownerId, {
    type: 'listing_rejected',
    listingId: listingId,
    reason: reason,
  });
}
```

**What Happens**:
1. Listing status → REJECTED
2. Listing does NOT appear on public website
3. User receives notification with specific reason
4. User's rejection count increases
5. Listing can be edited and resubmitted by user

### 4. Real-Time Notifications

**WebSocket Integration**:
- Admin actions trigger immediate WebSocket events
- User sees notification badge instantly
- No page refresh needed
- Toast notification appears in user's browser

---

## Tier Upgrade Process

### Automatic Upgrade (VERIFIED Tier)

**Trigger**: User verifies phone + account becomes 30+ days old

**Process**:
1. User verifies phone number
2. Time passes (30 days)
3. Next time user creates listing:
   ```typescript
   const tier = await userTierService.getUserTier(userId);
   // System recalculates: isVerified=true + accountAge>30 = VERIFIED
   ```
4. User automatically upgraded to VERIFIED
5. Future listings auto-approved (after first)

### Manual Upgrade (PREMIUM Tier)

**Scenario 1: User Purchases Subscription**

**Code**: `payment.service.ts` → After successful payment

```typescript
async handleSuccessfulPayment(userId: string, subscriptionType: 'premium') {
  // Upgrade user to PREMIUM tier
  await this.userTierService.upgradeTier(userId, UserTier.PREMIUM);

  // Log upgrade
  await this.auditService.log({
    action: 'tier.upgraded',
    entityId: userId,
    metadata: {
      from: 'VERIFIED', // or previous tier
      to: 'PREMIUM',
      reason: 'subscription_purchase',
    },
  });

  // Send confirmation
  await this.notificationService.create({
    recipientId: userId,
    recipientType: 'customer',
    type: 'tier_upgraded',
    title: 'Account Upgraded to Premium',
    message: 'You now have unlimited listings and auto-approval!',
  });
}
```

**Scenario 2: Admin Manual Upgrade**

**Location**: Admin Panel → Users → User Detail → Upgrade Tier Button

**Code**: `admin.service.ts`

```typescript
async upgradUserTier(userId: string, newTier: UserTier, adminId: string) {
  const oldTier = await this.userTierService.getUserTier(userId);

  // Perform upgrade
  await this.userTierService.upgradeTier(userId, newTier);

  // Log audit trail
  await this.auditService.log({
    action: 'tier.upgraded.manual',
    performedBy: adminId,
    entityId: userId,
    metadata: {
      from: oldTier,
      to: newTier,
      reason: 'admin_override',
    },
  });

  // Notify user
  await this.notificationService.create({
    recipientId: userId,
    recipientType: 'customer',
    type: 'tier_upgraded',
    title: `Account Upgraded to ${newTier}`,
    message: 'Your account privileges have been updated.',
  });
}
```

---

## Edge Cases & Scenarios

### Scenario 1: NEW User Creates First Listing

```
User: NEW tier, first listing
Listing: Valid, passes all checks
Result: ⏳ PENDING - Requires admin approval
Reason: First listing from NEW user = security risk
Action: Admin must manually approve
```

### Scenario 2: VERIFIED User Creates First Listing

```
User: VERIFIED tier, first listing
Listing: Valid, passes all checks
Result: ⏳ PENDING - Requires admin approval
Reason: First listing from ANY user (except AGENT/PREMIUM) requires approval
Action: Admin must manually approve
```

### Scenario 3: VERIFIED User Creates Second Listing

```
User: VERIFIED tier, has 1 approved listing
Listing: Valid, passes all checks
Result: ✅ PUBLISHED - Auto-approved
Reason: VERIFIED user + not first listing + valid = auto-approve
Action: None, listing immediately published
```

### Scenario 4: VERIFIED User Creates Invalid Listing

```
User: VERIFIED tier, has approved listings
Listing: Invalid (e.g., profanity in description)
Result: ⏳ PENDING - Requires admin approval
Reason: Validation failed
Action: Admin reviews and either rejects or approves
```

### Scenario 5: PREMIUM User Creates First Listing

```
User: PREMIUM tier, first listing
Listing: Valid, passes all checks
Result: ✅ PUBLISHED - Auto-approved
Reason: PREMIUM users exempt from first-listing rule
Action: None, listing immediately published
```

### Scenario 6: User Hits Listing Limit

```
User: NEW tier, already has 3 active listings
Attempts: Create 4th listing
Result: ❌ ERROR - "You have reached your limit of 3 active listings"
Reason: Tier limit enforced
Action: User must wait for existing listings to expire or delete one
```

### Scenario 7: User Submits Duplicate

```
User: VERIFIED tier
Listing: Duplicate of existing listing (same phone + address)
Result: ❌ AUTO-REJECTED - "Duplicate listing detected"
Reason: Duplicate detection
Action: User notified, listing not sent to admin queue
```

### Scenario 8: Agent User Creates Listing

```
User: AGENT tier
Listing: Valid
Result: ✅ PUBLISHED - Auto-approved
Reason: AGENT tier has unlimited privileges
Action: None, listing immediately published
```

### Scenario 9: User Reaches Weekly Limit

```
User: NEW tier (max 5 per week)
Has created: 5 listings this week
Attempts: Create 6th listing
Result: ❌ ERROR - "You have reached your weekly limit of 5 listings"
Reason: Weekly limit enforced
Action: User must wait until next week
```

### Scenario 10: AI Moderation Rejects Content

```
User: VERIFIED tier
Listing: Contains inappropriate image (nudity)
AI Moderation: Detects nudity, auto-rejects
Result: ❌ AUTO-REJECTED - "Explicit content detected"
Reason: AI moderation failure
Action: User notified with specific reason, NOT sent to admin queue
```

---

## Configuration

### Tier Limits Configuration

**File**: `apps/api/src/common/constants/validation.constants.ts`

```typescript
export const USER_TIER_CONFIG: Record<UserTier, UserTierConfig> = {
  [UserTier.NEW]: {
    maxActiveListings: 3,          // Can have max 3 active at once
    maxPerWeek: 5,                 // Can create max 5 per week
    listingDurationDays: 30,       // Listings expire after 30 days
    requiresManualApproval: true,  // Always requires admin approval
  },

  [UserTier.VERIFIED]: {
    maxActiveListings: 10,         // Can have max 10 active at once
    maxPerWeek: 20,                // Can create max 20 per week
    listingDurationDays: 45,       // Listings expire after 45 days
    requiresManualApproval: false, // Auto-approved (after first)
  },

  [UserTier.PREMIUM]: {
    maxActiveListings: 50,         // Can have max 50 active at once
    maxPerWeek: Infinity,          // Unlimited per week
    listingDurationDays: 60,       // Listings expire after 60 days
    requiresManualApproval: false, // Auto-approved
  },

  [UserTier.AGENT]: {
    maxActiveListings: Infinity,   // Unlimited active listings
    maxPerWeek: Infinity,          // Unlimited per week
    listingDurationDays: 60,       // Listings expire after 60 days
    requiresManualApproval: false, // Auto-approved
  },
};
```

### Modifying Limits

To change tier limits:

1. Edit `validation.constants.ts`
2. Adjust values as needed
3. Restart API server
4. Changes apply immediately

**Example**: Increase NEW tier limit to 5 active listings:
```typescript
[UserTier.NEW]: {
  maxActiveListings: 5,  // Changed from 3 to 5
  // ... other settings
},
```

---

## Summary

### ✅ System Is Working Correctly

The user tier system is fully functional and follows best practices:

1. **NEW users** → All listings require manual approval (security)
2. **VERIFIED users** → Auto-approved after first listing (reward trust)
3. **PREMIUM users** → Auto-approved always (reward payment)
4. **AGENT users** → Auto-approved always (professional privilege)

### 🔑 Key Points

1. **First listing rule**: ALWAYS requires approval for NEW/VERIFIED users
2. **Auto-approval**: Only for VERIFIED+ users after first listing
3. **Tier calculation**: Automatic based on verification + account age
4. **Admin control**: Can manually approve/reject/upgrade anytime
5. **Limits enforced**: System prevents exceeding tier limits
6. **Real-time notifications**: WebSocket alerts for all actions

### 📊 Typical User Journey

```
Day 1: User signs up
  └─> Tier: NEW
       ├─> Creates first listing → PENDING (manual approval)
       └─> Admin approves → PUBLISHED

Day 2-29: User creates more listings
  └─> Tier: Still NEW
       └─> All listings → PENDING (manual approval)

Day 31: User has been verified + 30+ days
  └─> Tier: Automatically upgraded to VERIFIED
       ├─> Creates listing → AUTO-APPROVED ✅
       └─> No more manual approvals needed!

Optional: User purchases premium
  └─> Tier: Upgraded to PREMIUM
       ├─> Unlimited listings
       └─> Priority features
```

---

**Document Status**: ✅ Complete
**System Status**: ✅ Production Ready
**Last Reviewed**: January 14, 2026
