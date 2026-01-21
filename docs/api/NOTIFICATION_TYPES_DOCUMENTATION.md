# Notification Types & Categories - Complete Documentation

## 📋 **All Notification Types Implemented**

### ✅ **LISTING NOTIFICATIONS** (Category: `listing`)

#### 1. **New Listing Created** (`notifyNewListing`)
- **Trigger**: When a user creates a new listing (status: PENDING)
- **Type**: `info`
- **Category**: `listing`
- **Metadata**: 
  - `listingId`, `ownerId`, `ownerName`, `ownerAvatar`
  - `listingImage`, `listingPrice`, `listingLocation`
  - `propertyType`, `rooms`, `area`
  - `action: 'listing.created'`
- **Quick Actions**: Approve, Reject, View
- **Integration**: `ListingsService.create()`

#### 2. **Listing Approved** (`notifyListingApproved`)
- **Trigger**: When admin approves a listing (status: PUBLISHED)
- **Type**: `info`
- **Category**: `listing`
- **Metadata**: Same as new listing
- **Integration**: `ListingsService.approveListing()`

#### 3. **Listing Rejected** (`notifyListingRejected`)
- **Trigger**: When admin rejects a listing (status: REJECTED)
- **Type**: `error`
- **Category**: `listing`
- **Metadata**: Same as new listing + `rejectionReason`
- **Integration**: `ListingsService.rejectListing()`

#### 4. **Listing Edited** (`notifyListingEdited`)
- **Trigger**: When a published listing's core details are changed (title, price, description, category)
- **Type**: `warning`
- **Category**: `listing`
- **Status Change**: Automatically set to PENDING for re-moderation
- **Metadata**: Same as new listing
- **Integration**: `ListingsService.update()`

#### 5. **Listing Expired** (`notifyListingExpired`)
- **Trigger**: When a listing's expiration date passes (cron job)
- **Type**: `warning`
- **Category**: `listing`
- **Metadata**: Same as new listing
- **Integration**: `ListingExpirationService.expireListings()` (daily cron)

#### 6. **Listing Renewed** (`notifyListingRenewed`)
- **Trigger**: When a user renews an expired listing
- **Type**: `warning` (if requires approval) or `info` (if auto-published)
- **Category**: `listing`
- **Metadata**: Same as new listing + `requiresApproval`
- **Integration**: `ListingExpirationService.renewListing()`

---

### ✅ **USER NOTIFICATIONS** (Category: `user`)

#### 7. **New User Registered** (`notifyNewUser`)
- **Trigger**: When a new customer registers via OTP verification
- **Type**: `info`
- **Category**: `user`
- **Metadata**: 
  - `userId`, `userName`, `userEmail`
  - `action: 'user.created'`
- **Integration**: `AuthService.verifyOtp()` (when creating new customer)

#### 8. **User Verified** (`notifyUserVerified`)
- **Trigger**: 
  - When user verifies OTP (existing user)
  - When admin manually verifies a user
- **Type**: `info`
- **Category**: `user`
- **Metadata**: 
  - `userId`, `userName`
  - `action: 'user.verified'`
- **Integration**: 
  - `AuthService.verifyOtp()` (existing user)
  - `AdminService.updateUser()` (admin verification)

#### 9. **User Reported** (`notifyUserReported`)
- **Trigger**: When a user is reported (method exists, ready for reporting feature)
- **Type**: `warning`
- **Category**: `user`
- **Metadata**: 
  - `userId`, `userName`, `reason`, `reportedBy`
  - `action: 'user.reported'`
- **Integration**: ⚠️ **Ready but not yet integrated** (waiting for reporting feature)

---

### ✅ **SYSTEM NOTIFICATIONS** (Category: `system`)

#### 10. **Backup Completed** (`notifySystemEvent`)
- **Trigger**: Daily database backup at 2 AM (cron job)
- **Type**: `info`
- **Category**: `system`
- **Metadata**: 
  - `backupFileName`, `backupSize`, `backupPath`
  - `link: '/system/backups'`
- **Integration**: `BackupService.handleDailyBackup()` (cron: `@Cron(CronExpression.CRON_AT_2AM_DAILY)`)

#### 11. **Backup Failed** (`notifySystemEvent`)
- **Trigger**: When database backup fails
- **Type**: `error`
- **Category**: `system`
- **Metadata**: 
  - `error`, `backupFileName`
  - `link: '/system/backups'`
- **Integration**: `BackupService.performBackup()` (error handler)

#### 12. **Critical System Error** (`notifySystemEvent`)
- **Trigger**: 
  - HTTP 500+ errors (via exception filter)
  - Unhandled promise rejections
  - Uncaught exceptions
- **Type**: `error`
- **Category**: `system`
- **Metadata**: 
  - `path`, `method`, `error`, `statusCode`
  - `link: '/system/errors'`
- **Integration**: 
  - `AllExceptionsFilter.catch()` (HTTP errors >= 500)
  - `process.on('unhandledRejection')` (unhandled rejections)
  - `process.on('uncaughtException')` (uncaught exceptions)

---

### ✅ **TRANSACTION NOTIFICATIONS** (Category: `transaction`)

#### 13. **Payment Received** (`notifyTransaction`)
- **Trigger**: When a payment is successfully processed
- **Type**: `info`
- **Category**: `transaction`
- **Metadata**: 
  - `transactionId`, `type: 'payment_received'`, `amount`, `userId`
  - `link: '/transactions/${transactionId}'`
- **Integration**: `PaymentService.handlePaymentSuccess()`

#### 14. **Payment Failed** (`notifyTransaction`)
- **Trigger**: When a payment processing fails
- **Type**: `error`
- **Category**: `transaction`
- **Metadata**: 
  - `transactionId`, `type: 'payment_failed'`, `amount`, `userId`
  - `link: '/transactions/${transactionId}'`
- **Integration**: `PaymentService.handlePaymentFailure()`

#### 15. **Refund Processed** (`notifyTransaction`)
- **Trigger**: When a refund is successfully processed
- **Type**: `info`
- **Category**: `transaction`
- **Metadata**: 
  - `transactionId`, `type: 'refund_processed'`, `amount`, `userId`
  - `link: '/transactions/${transactionId}'`
- **Integration**: `PaymentService.refundTransaction()`

---

## 🎯 **Notification Categories in Menu**

### Current Categories (All Implemented):
1. **`listing`** - All listing-related notifications (6 types)
2. **`user`** - All user-related notifications (3 types, 2 active)
3. **`system`** - System events and errors (3 types)
4. **`transaction`** - Payment and refund notifications (3 types)
5. **`moderation`** - Reserved for future moderation-specific notifications

### Category Icons & Translations:
- **Listing** (`notificationCategoryListing`): "Elan" / "Listing" / "Объявление"
- **User** (`notificationCategoryUser`): "İstifadəçi" / "User" / "Пользователь"
- **System** (`notificationCategorySystem`): "Sistem" / "System" / "Система"
- **Transaction** (`notificationCategoryTransaction`): "Əməliyyat" / "Transaction" / "Транзакция"
- **Moderation** (`notificationCategoryModeration`): "Moderasiya" / "Moderation" / "Модерация"

---

## 📊 **Notification Grouping**

### Grouping Logic:
Notifications are grouped by:
1. **Category** (listing, user, system, transaction)
2. **Action** (e.g., `listing.created`, `user.verified`)
3. **Owner/User ID** (for listing/user notifications)

### Group Display:
- **Multiple notifications from same owner/user** → Grouped as "X yeni elan" (X new listings)
- **Single notification** → Displayed individually
- **Expandable groups** → Click to see all notifications in group

### Time-Based Grouping:
- **Today** - Notifications from today
- **Yesterday** - Notifications from yesterday
- **This Week** - Notifications from this week
- **Older** - All older notifications

---

## ✅ **Summary**

**Total Notification Types**: 15
- **Listing**: 6 types (all active)
- **User**: 3 types (2 active, 1 ready)
- **System**: 3 types (all active)
- **Transaction**: 3 types (all active)

**All Categories**: 5 categories (all implemented and translated)

**Integration Status**: 
- ✅ 14/15 notification types are fully integrated and active
- ⚠️ 1/15 (User Reported) is ready but waiting for reporting feature

