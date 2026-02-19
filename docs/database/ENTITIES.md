# Database: Entities & Schema

## Overview

PostgreSQL with TypeORM. 50+ entities. Migrations auto-discovered via glob pattern.

**Location:** `packages/database/src/entities/`

## Core Entities

### Users & Auth

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `Customer` | phone, profileData (JSONB), userType, ownerType, isVerified, isSuspended | Platform users |
| `AdminUser` | email, password, role, permissions | Admin panel users |
| `Admin` | Legacy admin entity | Backward compat |
| `Role` | name, permissions[] | Admin roles |
| `Permission` | name, resource, action | Granular permissions |
| `UserActivityLog` | userId, action, ip, userAgent | Activity tracking |
| `UserSuspension` | userId, reason, suspendedAt, expiresAt | User suspensions |
| `UserTier` | userId, tier (NEW/VERIFIED/PREMIUM/AGENT), score | User trust levels |

### Listings

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `Listing` | title, price, area, roomCount, status, ownerId, ownerType, propertyCategory, listingType, lat/lng, publishedAt, expiresAt, searchVector (tsvector) | Main listing |
| `Address` | listingId, city, district, street, fullAddress, lat, lng | Listing address |
| `Media` | listingId, url, type (image/video), order, thumbnailUrl | Listing media |
| `ListingValidation` | listingId, validationType, status, details | Moderation results |

### Promotions

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `Promotion` | listingId, type (highlight/featured/top_placement), status (active/expired/scheduled/inactive), startAt, endAt, autoRenew, meta (JSONB), paymentRef | Listing promotions |
| `PromotionPricing` | type, price, durationDays, nameAz, nameEn | Admin-configurable pricing |
| `PromotionRefund` | promotionId, amount, reason, adminId | Refund records |

### Packages & Balance

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `Package` | type (agency/complex/individual), tier, price, durationDays, serviceBalance, listingBalance, discountPercent, features (JSONB) | Package templates |
| `UserPackage` | userId, packageId, entityType, entityId, startDate, endDate, status, autoRenew, serviceBalanceInitial, listingBalanceInitial | Purchase records |
| `PersonalAccount` | userId (unique), balance (DECIMAL 10,2), lastUpdated | User wallet |
| `Transaction` | userId, type (TOP_UP/PURCHASE/REFUND), amount, status, paymentMethod, paymentRef, description | Transaction log |
| `ServiceBalance` | userId, entityType, entityId, balance (DECIMAL 10,2) | Promotional credits |
| `ListingBalance` | agencyId (unique), quota, used | Agency listing quota |
| `IndividualAgentListingBalance` | userId (unique), quota, used | Individual agent quota |
| `BalanceAdjustment` | userId, entityType, entityId, balanceType, adjustmentType, amount, balanceBefore, balanceAfter, reason, adminId | Audit trail |
| `TransactionDispute` | transactionId, reason, status | Payment disputes |
| `Refund` | transactionId, amount, reason, status | Refund records |

### Business

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `BusinessApplication` | userId, serviceType, companyName, status, entityId, adminNotes, rejectReason | Applications |
| `Agency` | name, ownerId, isActive, entityStatus, trialStartAt, trialEndAt, trialListingQuota, trialListingUsed, trialIsActive, trialGracePeriodEndAt | Agency entity |
| `AgencyMember` | customerId, agencyId, role, isActive | Agency membership |
| `AgencyJoinRequest` | customerId, agencyId, status, message | Join requests |
| `ResidentialComplex` | name, ownerId, status, trialStartAt, trialEndAt, trialListingQuota, trialListingUsed, trialIsActive, trialGracePeriodEndAt | Complex entity |

### Locations

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `City` | name, nameAz, slug, lat, lng | Cities |
| `District` | name, nameAz, cityId, slug | Districts |
| `Township` | name, districtId | Townships |
| `MetroStation` | name, nameAz, lat, lng, lineColor | Metro stations |
| `Landmark` | name, nameAz, type, lat, lng | Notable landmarks |

### Content & CMS

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `CmsPage` | slug, title, content, isPublished | CMS pages |
| `Banner` | title, imageUrl, linkUrl, position, isActive | Banners |
| `EmailTemplate` | name, subject, body, variables | Email templates |
| `SmsTemplate` | name, body, variables | SMS templates |
| `ResponseTemplate` | name, body, category | Admin response templates |
| `TaxonomyItem` | type, name, slug, parentId, order | Taxonomy/categories |

### Notifications

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `CustomerNotification` | userId, type, title, message, isRead, data (JSONB) | User notifications |
| `AdminNotification` | adminId, type, title, message, isRead, data (JSONB) | Admin notifications |

### Other

| Entity | Key Fields | Purpose |
|--------|-----------|---------|
| `Favorite` | userId, listingId | Saved listings |
| `NewsletterSubscriber` | email, isVerified, token | Newsletter |
| `SupportTicket` | userId, subject, status, priority | Support tickets |
| `TicketCategory` | name, order | Ticket categories |
| `TicketMessage` | ticketId, senderId, senderType, message | Ticket messages |
| `AuditLog` | userId, action, resource, resourceId, changes (JSONB) | Audit trail |
| `AdminSetting` | key, value (JSONB) | Platform settings |
| `PaymentWebhookEvent` | provider, eventType, payload, processedAt | Webhook log |
| `UserCommunication` | fromUserId, toUserId, listingId, message | User messaging |

## Key Constraints

| Table | Constraint |
|-------|-----------|
| `personal_accounts` | `CHECK (balance >= 0)` |
| `service_balances` | `UNIQUE (userId, entityType, entityId)` |
| `listing_balances` | `UNIQUE (agencyId)` |
| `listings` | GIN index on `searchVector` (tsvector) |

## Migrations

Located at `packages/database/src/migrations/`. Auto-discovered via glob.
All use `IF NOT EXISTS` / `IF EXISTS` for safety (idempotent).
