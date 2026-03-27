# API: Notifications System

> Complete reference for the three-layer notification system — email, in-app (customer), and admin notifications with real-time WebSocket delivery.

**Source:** `apps/api/src/notifications/notification.service.ts` (1318 lines), `customer-notification.service.ts` (601 lines), `admin-notification.service.ts` (787 lines), `notification.gateway.ts` (492 lines)

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Email Notifications](#2-email-notifications)
3. [Email Providers](#3-email-providers)
4. [All 23 Email Types — Detailed](#4-all-23-email-types--detailed)
5. [In-App Customer Notifications](#5-in-app-customer-notifications)
6. [Admin Notifications](#6-admin-notifications)
7. [WebSocket Real-Time Gateway](#7-websocket-real-time-gateway)
8. [SMS (OTP Only)](#8-sms-otp-only)
9. [Entity Definitions](#9-entity-definitions)
10. [API Endpoints](#10-api-endpoints)
11. [Cron Jobs & Cleanup](#11-cron-jobs--cleanup)

---

## 1. Architecture Overview

The platform uses a three-layer notification system:

```
┌─────────────────────────────────────────────────────────────────┐
│                    Notification Architecture                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  Layer 1: EMAIL (NotificationService)                            │
│  ├── 23 transactional email types                                │
│  ├── Providers: SendGrid (prod), SES (alt), Console (dev)       │
│  ├── HTML templates in Azerbaijani                               │
│  └── XSS protection via escapeHtml()                            │
│                                                                   │
│  Layer 2: IN-APP (CustomerNotificationService)                   │
│  ├── Persisted to PostgreSQL (customer_notifications table)      │
│  ├── Multi-language: Azerbaijani, Russian, English               │
│  ├── Categories, priorities, deep linking                        │
│  ├── Read/unread tracking                                        │
│  └── REST API for mobile/web clients                            │
│                                                                   │
│  Layer 3: ADMIN (AdminNotificationService + NotificationGateway) │
│  ├── Persisted to PostgreSQL (admin_notifications table)         │
│  ├── Real-time via WebSocket (Socket.IO)                        │
│  ├── Broadcast (all admins) or user-specific                    │
│  └── JWT-authenticated WebSocket connections                     │
│                                                                   │
│  Layer 4: SMS (OTP Only)                                         │
│  ├── Used exclusively for OTP verification codes                 │
│  ├── Providers: Twilio (prod), Console (dev)                    │
│  └── See AUTH.md for details                                     │
│                                                                   │
└─────────────────────────────────────────────────────────────────┘
```

### Key Design Patterns

| Pattern | Implementation |
|---------|---------------|
| **Provider abstraction** | Email provider selected via `EMAIL_PROVIDER` env var |
| **Dynamic imports** | SendGrid/SES SDK loaded only when configured (no dev deps) |
| **@Optional() injection** | Services gracefully handle missing dependencies |
| **XSS protection** | `escapeHtml()` on all user-provided data in email templates |
| **Fail-safe** | All notification sends wrapped in try/catch — never blocks business logic |
| **Multi-language** | CustomerNotification stores Az/Ru/En content fields |

---

## 2. Email Notifications

### How It Works

```
Business logic triggers notification
        │
        ▼
NotificationService.sendXxxEmail(params)
        │
        ├── Build HTML template (Azerbaijani content)
        ├── escapeHtml() on all user data
        │
        ▼
Provider selection (EMAIL_PROVIDER env var)
        │
        ├── 'sendgrid' → SendGrid API (dynamic import)
        ├── 'ses' → AWS SES SDK (dynamic import)
        └── 'log' → Console.log (development)
```

### Email Template Structure

All emails follow a consistent HTML structure:

```html
<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
  <div style="background: #1a1a2e; padding: 20px; text-align: center;">
    <h1 style="color: white;">apartments.az</h1>
  </div>
  <div style="padding: 20px;">
    <h2>Hörmətli {name},</h2>
    <p>{email body content in Azerbaijani}</p>
    {optional CTA button}
  </div>
  <div style="background: #f5f5f5; padding: 15px; text-align: center;">
    <p>apartments.az — Azərbaycanın daşınmaz əmlak platforması</p>
  </div>
</div>
```

### XSS Protection

All user-supplied values are sanitized before insertion into HTML:

```typescript
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
```

---

## 3. Email Providers

### SendGrid (Production — Recommended)

```bash
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.xxxxx
SENDGRID_FROM_EMAIL=noreply@apartments.az    # optional, defaults to noreply@apartments.az
SENDGRID_FROM_NAME=apartments.az              # optional
```

- Uses `@sendgrid/mail` package (dynamic import)
- Single send API per email
- Supports rich HTML content

### AWS SES (Production — Alternative)

```bash
EMAIL_PROVIDER=ses
AWS_REGION=eu-west-1
AWS_ACCESS_KEY_ID=xxx
AWS_SECRET_ACCESS_KEY=xxx
SES_FROM_EMAIL=noreply@apartments.az
```

- Uses `@aws-sdk/client-ses` (dynamic import)
- Requires verified domain or email in SES
- Best for high-volume sending

### Console Log (Development)

```bash
EMAIL_PROVIDER=log
```

- Logs email subject, recipient, and content summary to console
- No external dependencies required
- Default when `EMAIL_PROVIDER` is not set

### Provider Selection Logic

```typescript
// notification.service.ts constructor
private async sendEmail(to: string, subject: string, html: string) {
  const provider = this.configService.get('EMAIL_PROVIDER');

  switch (provider) {
    case 'sendgrid':
      const sgMail = await import('@sendgrid/mail');
      // ... send via SendGrid
      break;
    case 'ses':
      const { SESClient, SendEmailCommand } = await import('@aws-sdk/client-ses');
      // ... send via SES
      break;
    default:
      this.logger.log(`[EMAIL] To: ${to}, Subject: ${subject}`);
  }
}
```

---

## 4. All 23 Email Types — Detailed

### Business Application Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 1 | `sendBusinessApplicationApproved` | Admin approves application | Applicant | "Müraciətiniz təsdiqləndi" — includes entity type, next steps (edit profile, publish page) |
| 2 | `sendBusinessApplicationRejected` | Admin rejects application | Applicant | "Müraciətiniz imtina edildi" — includes rejection reason, can reapply |
| 3 | `sendBusinessApplicationNote` | Admin sends note | Applicant | "Müraciətinizə qeyd" — includes admin's note text, request for action |

### Listing Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 4 | `sendListingApproved` | Admin approves listing | Listing owner | "Elanınız təsdiqləndi" — listing title, link to view |
| 5 | `sendListingRejected` | Admin rejects listing | Listing owner | "Elanınız imtina edildi" — rejection reason, can edit and resubmit |
| 6 | `sendListingPaymentRequired` | Listing approved but needs payment | Listing owner | "Ödəniş tələb olunur" — listing title, payment amount (3 AZN), link to pay |
| 7 | `sendListingExpiring` | Cron: 3-day or 1-day warning | Listing owner | "Elanınızın müddəti bitir" — days remaining, renew link |
| 8 | `sendListingExpired` | Cron: listing expired | Listing owner | "Elanınızın müddəti bitdi" — can republish |

### Package Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 9 | `sendPackagePurchased` | User purchases package | User | "Paket alındı" — package type, tier, duration, amount paid |
| 10 | `sendPackageActivated` | Package status → ACTIVE | User | "Paket aktivləşdirildi" — start/end dates, balances initialized |
| 11 | `sendPackageExpiring` | Cron: 7/3/1-day warning | User | "Paketinizin müddəti bitir" — days remaining, renewal options |

### Promotion Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 12 | `sendPromotionPurchased` | User buys promotion | User | "Promosyon alındı" — promotion type (AZ label), listing title, duration |
| 13 | `sendPromotionExpired` | Cron: promotion ended | User | "Promosyon müddəti bitdi" — can repurchase |
| 14 | `sendFreePromotionGift` | Admin gifts free promotion | User | "Pulsuz promosyon hədiyyə edildi" — promotion type, listing, duration |

### Balance & Payment Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 15 | `sendBalanceTopUpConfirmation` | Successful balance top-up | User | "Balans artırıldı" — amount added, new balance, receipt reference |

### Trial Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 16 | `sendTrialStarted` | First publish (no package) | Entity owner | "Sınaq müddəti başladı" — 10-day duration, listing quota, features available |
| 17 | `sendTrialExpiring` | Cron: 3-day or 1-day warning | Entity owner | "Sınaq müddəti bitir" — days remaining, package purchase CTA |
| 18 | `sendTrialExpired` | Cron: trial ended | Entity owner | "Sınaq müddəti bitdi" — 3-day grace period info, package purchase CTA |

### Agency & Welcome Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 19 | `sendWelcomeEmail` | New user registers (OTP verified) | New user | "Xoş gəldiniz!" — platform overview, getting started links |
| 20 | `sendAgencyJoinRequest` | User requests to join agency | Agency owner | "Yeni üzv müraciəti" — requester info, approve/reject links |
| 21 | `sendAgencyJoinResult` | Agency owner responds | Requester | "Müraciət nəticəsi" — approved or rejected, next steps |

### Auto-Renewal Emails

| # | Method | Trigger | Recipient | Content |
|---|--------|---------|-----------|---------|
| 22 | `sendPackageAutoRenewalResult` | Package auto-renewal attempt | User | Success: "Paket avtomatik yeniləndi" / Failure: "Yeniləmə uğursuz oldu" — includes failure reason |
| 23 | `sendPromotionAutoRenewalResult` | Promotion auto-renewal attempt | User | Success: "Promosyon avtomatik yeniləndi" / Failure: reason and retry info |

---

## 5. In-App Customer Notifications

### Service: `CustomerNotificationService`

Manages persistent in-app notifications for platform users.

### Notification Types (Enum: CustomerNotificationType)

```typescript
enum CustomerNotificationType {
  // Business applications
  BUSINESS_APPLICATION_APPROVED = 'business_application_approved',
  BUSINESS_APPLICATION_REJECTED = 'business_application_rejected',
  BUSINESS_APPLICATION_NOTE = 'business_application_note',
  BUSINESS_ENTITY_READY = 'business_entity_ready',

  // Packages
  PACKAGE_PURCHASED = 'package_purchased',
  PACKAGE_ACTIVATED = 'package_activated',
  PACKAGE_EXPIRING = 'package_expiring',
  PACKAGE_EXPIRED = 'package_expired',
  PACKAGE_AUTO_RENEWED = 'package_auto_renewed',

  // Balance
  BALANCE_TOPPED_UP = 'balance_topped_up',
  BALANCE_LOW = 'balance_low',

  // Listings
  LISTING_APPROVED = 'listing_approved',
  LISTING_REJECTED = 'listing_rejected',
  LISTING_EXPIRING = 'listing_expiring',
  LISTING_EXPIRED = 'listing_expired',
  LISTING_PAYMENT_REQUIRED = 'listing_payment_required',

  // Promotions
  PROMOTION_PURCHASED = 'promotion_purchased',
  PROMOTION_EXPIRED = 'promotion_expired',
  PROMOTION_GIFT = 'promotion_gift',

  // Agency
  AGENCY_JOIN_REQUEST = 'agency_join_request',
  AGENCY_JOIN_APPROVED = 'agency_join_approved',
  AGENCY_JOIN_REJECTED = 'agency_join_rejected',
  AGENCY_INVITATION = 'agency_invitation',

  // System
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
}
```

### Categories & Priorities

```typescript
enum CustomerNotificationCategory {
  BUSINESS = 'business',
  PACKAGE = 'package',
  BALANCE = 'balance',
  LISTING = 'listing',
  PROMOTION = 'promotion',
  AGENCY = 'agency',
  SYSTEM = 'system',
}

enum CustomerNotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
}
```

### Multi-Language Content

Each notification stores content in three languages:

```typescript
{
  titleAz: "Elanınız təsdiqləndi",
  titleRu: "Ваше объявление одобрено",
  titleEn: "Your listing was approved",

  bodyAz: "\"3 otaqlı mənzil\" elanı uğurla dərc olundu.",
  bodyRu: "Объявление \"3-комнатная квартира\" успешно опубликовано.",
  bodyEn: "Listing \"3-room apartment\" was successfully published.",
}
```

### Deep Linking

Notifications include deep link URLs for direct navigation:

```typescript
{
  type: 'listing_approved',
  deepLink: '/cabinet/listings/uuid-of-listing',  // Mobile/web navigation target
  metadata: {
    listingId: 'uuid',
    listingTitle: '3 otaqlı mənzil, Nəsimi r.',
  }
}
```

### Convenience Methods

The service provides pre-built methods for common notifications:

```typescript
// Business
notifyBusinessRequestApproved(userId, entityType, entityName)
notifyBusinessRequestRejected(userId, reason)
notifyEntityReadyForReview(userId, entityType)

// Package
notifyPackagePurchased(userId, packageType, tier)
notifyPackageExpiring(userId, daysRemaining)
notifyBalanceLow(userId, balanceType, remaining, total)

// Listing
notifyListingApproved(userId, listingId, title)
notifyListingRejected(userId, listingId, title, reason)
notifyListingExpiring(userId, listingId, title, daysRemaining)

// Agency
notifyAgencyJoinRequest(ownerId, requesterName, agencyName)
notifyAgencyJoinResult(userId, agencyName, approved)
notifyAgencyInvitation(userId, agencyName, inviterName)
```

### Cleanup

Old notifications (90+ days) are automatically cleaned up:

```typescript
async cleanupOldNotifications(): Promise<void> {
  await this.notificationRepo.delete({
    createdAt: LessThan(subDays(new Date(), 90)),
    read: true,  // Only delete read notifications
  });
}
```

---

## 6. Admin Notifications

### Service: `AdminNotificationService`

Manages notifications for platform administrators/moderators.

### Notification Types

```typescript
type AdminNotificationType = 'info' | 'success' | 'warning' | 'error';

type AdminNotificationCategory =
  | 'listing'
  | 'user'
  | 'system'
  | 'moderation'
  | 'transaction';
```

### Broadcast vs User-Specific

```typescript
// Broadcast to ALL admins (adminUserId = null)
await adminNotificationService.create({
  adminUserId: null,  // null = all admins see this
  title: 'Yeni müraciət',
  message: 'Yeni biznes müraciəti gözləyir',
  type: 'info',
  category: 'moderation',
});

// Specific admin
await adminNotificationService.create({
  adminUserId: 'admin-uuid',
  title: 'Tapşırıq tamamlandı',
  message: 'Elan moderasiyası tamamlandı',
  type: 'success',
  category: 'listing',
});
```

### Admin Notification Events

| Event | Type | Category | Target |
|-------|------|----------|--------|
| New listing submitted | `info` | `moderation` | All admins |
| Listing approved | `success` | `listing` | All admins |
| Listing rejected | `warning` | `listing` | All admins |
| Listing edited (needs re-review) | `info` | `moderation` | All admins |
| Listing expiring/expired | `warning` | `listing` | All admins |
| New user registered | `info` | `user` | All admins |
| User verified | `success` | `user` | All admins |
| User reported | `warning` | `user` | All admins |
| New business application | `info` | `moderation` | All admins |
| Payment received | `success` | `transaction` | All admins |
| Refund processed | `warning` | `transaction` | All admins |
| Pending moderation count | `info` | `moderation` | All admins |
| System error | `error` | `system` | All admins |

### Rich Metadata

Admin notifications include contextual metadata for quick action:

```json
{
  "title": "Yeni elan moderasiya gözləyir",
  "type": "info",
  "category": "moderation",
  "metadata": {
    "listingId": "uuid",
    "listingTitle": "3 otaqlı mənzil",
    "listingCategory": "APARTMENT",
    "userId": "user-uuid",
    "userName": "Rəhim M.",
    "submittedAt": "2026-02-20T10:00:00Z"
  },
  "link": "/admin/listings/uuid"
}
```

### Error Resilience

The admin notification service handles missing database tables gracefully:

```typescript
// If admin_notifications table doesn't exist yet (fresh install),
// catches the error and logs it instead of crashing
try {
  await this.adminNotificationRepo.save(notification);
} catch (error) {
  this.logger.warn(`Could not save admin notification: ${error.message}`);
}
```

---

## 7. WebSocket Real-Time Gateway

### Service: `NotificationGateway`

Provides real-time notification delivery to admin users via Socket.IO.

### Connection Flow

```
Admin client connects
        │
        ▼
JWT authentication (handshake)
        │
        ├── Invalid token → disconnect with error
        └── Valid token → continue
                │
                ▼
Register connection (userId → socket mapping)
        │
        ▼
Send initial data:
  ├── Unread notification count
  └── Recent notifications (last 10)
        │
        ▼
Await events...
  ├── New notification → push to socket
  ├── mark_read → update DB, send updated count
  ├── mark_all_read → update all, send count = 0
  └── ping → pong (keepalive)
```

### WebSocket Configuration

```typescript
@WebSocketGateway({
  cors: {
    origin: process.env.NODE_ENV === 'production'
      ? ['https://admin.apartments.az']
      : ['http://localhost:9000'],
    credentials: true,
  },
  namespace: '/notifications',
})
```

### Events

| Direction | Event | Payload | Description |
|-----------|-------|---------|-------------|
| Server → Client | `notification` | `AdminNotification` object | New notification pushed |
| Server → Client | `unread_count` | `{ count: number }` | Updated unread count |
| Server → Client | `initial_data` | `{ unreadCount, recentNotifications }` | On connect |
| Client → Server | `mark_read` | `{ notificationId: string }` | Mark single as read |
| Client → Server | `mark_all_read` | — | Mark all as read |
| Client → Server | `ping` | — | Keepalive |
| Server → Client | `pong` | — | Keepalive response |

### Connection Tracking

```typescript
// Map of userId → Set<socketId> (supports multiple tabs)
private connections = new Map<string, Set<string>>();

// On connect: add socket to user's set
// On disconnect: remove socket, clean up empty sets
```

### Broadcast Mechanism

When a new admin notification is created:

```typescript
async broadcastToAdmins(notification: AdminNotification) {
  if (notification.adminUserId) {
    // User-specific: send only to that admin's sockets
    const sockets = this.connections.get(notification.adminUserId);
    sockets?.forEach(socketId => {
      this.server.to(socketId).emit('notification', notification);
    });
  } else {
    // Broadcast: send to ALL connected admin sockets
    this.server.emit('notification', notification);
  }
}
```

### Error Handling

The gateway is designed to never disconnect a client after authentication succeeds:

```typescript
// Post-authentication errors are logged, not thrown
// This prevents notification delivery issues from disconnecting the admin
try {
  await this.handleMessage(client, data);
} catch (error) {
  this.logger.error(`WebSocket error: ${error.message}`);
  client.emit('error', { message: 'Xəta baş verdi' });
  // DO NOT disconnect — client stays connected
}
```

---

## 8. SMS (OTP Only)

SMS is used exclusively for OTP (One-Time Password) verification during authentication.

| Provider | Env Value | Environment |
|----------|-----------|-------------|
| Twilio | `SMS_PROVIDER=twilio` | Production |
| Console | `SMS_PROVIDER=log` | Development |

For full SMS/OTP documentation, see [AUTH.md](./AUTH.md#otp-system).

---

## 9. Entity Definitions

### CustomerNotification Entity

```
Table: customer_notifications

Columns:
├── id              UUID (PK)
├── customerId      UUID (FK → customers, indexed)
├── type            enum (CustomerNotificationType)
├── category        enum (CustomerNotificationCategory)
├── priority        enum (low, normal, high, urgent)
├── titleAz         varchar
├── titleRu         varchar (nullable)
├── titleEn         varchar (nullable)
├── bodyAz          text
├── bodyRu          text (nullable)
├── bodyEn          text (nullable)
├── read            boolean (default: false)
├── readAt          timestamp (nullable)
├── emailSent       boolean (default: false)
├── smsSent         boolean (default: false)
├── metadata        jsonb (nullable)
├── deepLink        varchar (nullable)
├── createdAt       timestamp
└── updatedAt       timestamp

Indexes:
├── (customerId, read, createdAt)       — fetch unread, sorted
├── (customerId, category, createdAt)   — filter by category
└── (type, createdAt)                   — analytics queries
```

### AdminNotification Entity

```
Table: admin_notifications

Columns:
├── id              UUID (PK)
├── adminUserId     UUID (FK → admin_users, nullable, indexed)  ← null = broadcast
├── title           varchar
├── message         text
├── type            enum (info, success, warning, error)
├── category        enum (listing, user, system, moderation, transaction)
├── read            boolean (default: false)
├── readAt          timestamp (nullable)
├── metadata        jsonb (nullable)
├── link            varchar (nullable)    — admin panel deep link
├── createdAt       timestamp
└── updatedAt       timestamp

Indexes:
├── (read, createdAt)                   — fetch unread, sorted
├── (category, createdAt)               — filter by category
└── (adminUserId, read)                 — per-admin queries
```

---

## 10. API Endpoints

### Customer Notification Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/notifications` | JWT | Get paginated notifications |
| GET | `/api/notifications/unread-count` | JWT | Get unread count |
| POST | `/api/notifications/:id/read` | JWT | Mark single notification as read |
| POST | `/api/notifications/read-all` | JWT | Mark all notifications as read |

### GET `/api/notifications` Query Parameters

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `page` | number | 1 | Page number |
| `limit` | number | 20 | Items per page (max 100) |
| `category` | string | — | Filter by category |
| `read` | boolean | — | Filter by read status |

### Response Format

```json
{
  "items": [
    {
      "id": "uuid",
      "type": "listing_approved",
      "category": "listing",
      "priority": "normal",
      "titleAz": "Elanınız təsdiqləndi",
      "bodyAz": "\"3 otaqlı mənzil\" elanı uğurla dərc olundu.",
      "read": false,
      "readAt": null,
      "deepLink": "/cabinet/listings/uuid",
      "metadata": {
        "listingId": "uuid",
        "listingTitle": "3 otaqlı mənzil"
      },
      "createdAt": "2026-02-20T10:00:00Z"
    }
  ],
  "total": 42,
  "page": 1,
  "limit": 20,
  "totalPages": 3
}
```

### Admin Notification Endpoints

Admin notifications are accessed via the admin panel API and through WebSocket. The admin module provides:

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/admin/notifications` | Admin | Get admin notifications (paginated) |
| GET | `/api/admin/notifications/unread-count` | Admin | Get unread count |
| PATCH | `/api/admin/notifications/:id/read` | Admin | Mark as read |
| PATCH | `/api/admin/notifications/read-all` | Admin | Mark all as read |

### WebSocket Endpoint

```
ws://localhost:9002/notifications    (development)
wss://api.apartments.az/notifications (production)

Auth: JWT token in handshake query or auth header
```

---

## 11. Cron Jobs & Cleanup

### Notification-Related Cron Jobs

| Job | Schedule | Service | Description |
|-----|----------|---------|-------------|
| Listing expiry warnings | Daily 9:00 AM | NotificationService | 3-day and 1-day expiry emails |
| Package expiry warnings | Daily 9:00 AM | NotificationService | 7/3/1-day expiry emails |
| Trial expiry warnings | Daily 9:00 AM | NotificationService | 3-day and 1-day trial expiry |
| Promotion expiry warnings | Daily 9:00 AM | NotificationService | Expiry notifications |
| Notification cleanup | Weekly | CustomerNotificationService | Delete read notifications older than 90 days |

### Notification Delivery Guarantees

| Guarantee | Implementation |
|-----------|---------------|
| **At-most-once email** | No retry on email send failure (logged, not retried) |
| **Best-effort in-app** | In-app notification saved to DB; if DB write fails, logged |
| **Real-time admin** | WebSocket push; if client disconnected, notification persists in DB |
| **No business logic blocking** | All notification sends in try/catch — failures don't affect transactions |

### Fail-Safe Pattern

```typescript
// Every notification call follows this pattern:
try {
  await this.notificationService.sendListingApproved(user, listing);
} catch (error) {
  // Log the error but DO NOT re-throw
  this.logger.error(`Failed to send listing approved notification: ${error.message}`);
  // Business logic continues normally — listing is still approved
}
```

This ensures that notification failures never prevent core business operations from completing.

---

**Last Updated:** February 2026
