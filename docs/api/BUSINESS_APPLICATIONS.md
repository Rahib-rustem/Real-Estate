# API: Business Applications

> Complete reference for the business application lifecycle — submission, review, entity creation, publishing, and trial system.

**Source:** `apps/api/src/business-applications/business-applications.service.ts` (1155 lines), `business-applications.controller.ts` (373 lines)

---

## Table of Contents

1. [Overview](#1-overview)
2. [Entity & Enum Definitions](#2-entity--enum-definitions)
3. [Application Submission](#3-application-submission)
4. [Admin Review](#4-admin-review)
5. [Entity Auto-Creation on Approval](#5-entity-auto-creation-on-approval)
6. [Link to Existing Entity](#6-link-to-existing-entity)
7. [Entity Publishing](#7-entity-publishing)
8. [Trial System](#8-trial-system)
9. [Trial Expiry & Grace Period](#9-trial-expiry--grace-period)
10. [Entity Unpublish](#10-entity-unpublish)
11. [Unified Dashboard](#11-unified-dashboard)
12. [Entity Status History](#12-entity-status-history)
13. [Cron Jobs](#13-cron-jobs)
14. [Notifications](#14-notifications)
15. [API Endpoints](#15-api-endpoints)

---

## 1. Overview

The business application system allows users to apply to become one of three business entity types:

| Service Type | Enum Value | Entity Created | Description |
|-------------|------------|----------------|-------------|
| Agency | `AGENCY` | `Agency` + `AgencyMember` (owner) | Real estate agency with agent members |
| Residential Complex | `RESIDENTIAL_COMPLEX` | `ResidentialComplex` | Property development complex |
| Individual Agent | `INDIVIDUAL_AGENT` | None (userId reference only) | Solo real estate agent |

### Lifecycle Flow

```
User submits application
        │
        ▼
   ┌─────────┐
   │ PENDING  │──── Admin sends note ──── User sees note
   └────┬─────┘
        │
   Admin reviews
        │
   ┌────┴────┐
   │         │
   ▼         ▼
APPROVED  REJECTED
   │         │
   │         └── User notified with reason
   │
   ▼
Entity created (Agency/Complex)
or userId linked (Individual Agent)
   │
   ▼
User edits profile (name, logo, description)
   │
   ▼
User publishes brand page
   │
   ├── Has active package? → Publish immediately
   ├── Has pending package? → Activate package, then publish
   └── No package? → Start 10-day FREE trial, then publish
```

---

## 2. Entity & Enum Definitions

### BusinessApplication Entity

```typescript
// packages/database/src/entities/business-application.entity.ts

enum BusinessApplicationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

enum BusinessServiceType {
  AGENCY = 'agency',
  RESIDENTIAL_COMPLEX = 'residential_complex',
  INDIVIDUAL_AGENT = 'individual_agent',
}

enum EntityStatus {
  DRAFT = 'draft',               // Admin created, not yet linked to user
  PENDING_REVIEW = 'pending_review', // Linked to user, awaiting review
  ACTIVE = 'active',             // Published and visible
  INACTIVE = 'inactive',         // Disabled by user
  SUSPENDED = 'suspended',       // Admin suspended
}
```

### Entity Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | UUID | Primary key |
| `userId` | UUID (nullable) | FK to Customer |
| `name` | string | Applicant full name |
| `mobileNumber` | string | Contact phone |
| `email` | string | Contact email |
| `serviceType` | enum | `agency`, `residential_complex`, `individual_agent` |
| `companyName` | string (nullable) | Company name (optional for individual agents) |
| `status` | enum | `pending`, `approved`, `rejected` |
| `entityId` | UUID (nullable) | FK to created Agency or ResidentialComplex |
| `adminNotes` | text (nullable) | Internal admin notes |
| `applicantNote` | text (nullable) | Note sent to applicant |
| `applicantNoteAt` | timestamp (nullable) | When note was sent |
| `reviewedAt` | timestamp (nullable) | When approved/rejected |
| `createdAt` | timestamp | Application submission time |
| `updatedAt` | timestamp | Last update time |

**Indexes:** `status`, `entityId`

---

## 3. Application Submission

**Endpoint:** `POST /api/business/apply`

### Request Body (CreateBusinessApplicationDto)

```json
{
  "name": "Rəhim Məmmədov",
  "mobileNumber": "+994501234567",
  "email": "rahim@example.com",
  "serviceType": "agency",
  "companyName": "Premium Daşınmaz Əmlak"
}
```

### Validation Rules

| Field | Rule |
|-------|------|
| `name` | Required, string |
| `mobileNumber` | Required, valid phone |
| `email` | Required, valid email |
| `serviceType` | Required, one of `agency`, `residential_complex`, `individual_agent` |
| `companyName` | Optional (typically provided for agencies/complexes) |

### Duplicate Check

The service checks for existing **PENDING** or **APPROVED** applications for the same user and service type. If found, the request is rejected to prevent duplicate applications.

### Result

- Application created with status `PENDING`
- Admin notification sent (in-app + optional email)
- Returns the created application object

---

## 4. Admin Review

### 4.1 Approve Application

**Endpoint:** `PATCH /api/admin/business-applications/:id/approve`

#### Flow

```
1. Load application (must be PENDING)
2. Set status = APPROVED, reviewedAt = now
3. Auto-create entity based on serviceType:
   - AGENCY → create Agency + AgencyMember (owner role)
   - RESIDENTIAL_COMPLEX → create ResidentialComplex
   - INDIVIDUAL_AGENT → no entity created (userId stored)
4. Set application.entityId = created entity ID
5. Send approval email notification
6. Create in-app notification for user
7. Create audit log entry
```

#### Entity Auto-Creation Details

**Agency:**
```typescript
{
  name: application.companyName || application.name,
  ownerUserId: application.userId,
  status: EntityStatus.DRAFT,  // Not published yet
  // AgencyMember also created:
  agencyId: newAgency.id,
  userId: application.userId,
  role: 'owner',
}
```

**Residential Complex:**
```typescript
{
  name: application.companyName || application.name,
  ownerUserId: application.userId,
  status: EntityStatus.DRAFT,
}
```

**Individual Agent:**
- No separate entity created
- The application itself serves as the record
- `entityId` remains null
- User's `isIndividualAgent` flag may be set on Customer entity

### 4.2 Reject Application

**Endpoint:** `PATCH /api/admin/business-applications/:id/reject`

```json
{
  "reason": "Şirkət sənədləri yanlışdır. Zəhmət olmasa düzgün sənədləri göndərin."
}
```

- Status set to `REJECTED`
- `adminNotes` populated with reason
- Rejection email sent with reason text
- In-app notification created
- User can reapply after rejection

### 4.3 Send Note to Applicant

**Endpoint:** `PATCH /api/admin/business-applications/:id/note`

```json
{
  "note": "Zəhmət olmasa şirkət haqqında ətraflı məlumat əlavə edin."
}
```

- Does NOT change application status
- Sets `applicantNote` and `applicantNoteAt`
- Note email sent to applicant
- Useful for requesting additional information before approve/reject

---

## 5. Entity Auto-Creation on Approval

When an application is approved, the system automatically creates the corresponding entity:

### Agency Creation

```
Application (APPROVED)
    │
    ├── Create Agency entity
    │   ├── name = companyName || applicant name
    │   ├── status = DRAFT
    │   ├── ownerUserId = application.userId
    │   └── entityId written back to application
    │
    └── Create AgencyMember
        ├── agencyId = new agency ID
        ├── userId = application.userId
        └── role = 'owner'
```

### Residential Complex Creation

```
Application (APPROVED)
    │
    └── Create ResidentialComplex entity
        ├── name = companyName || applicant name
        ├── status = DRAFT
        ├── ownerUserId = application.userId
        └── entityId written back to application
```

### Individual Agent

No entity is created. The user is flagged as an individual agent. Listing and service balances are tracked directly against the user ID.

---

## 6. Link to Existing Entity

**Endpoint:** `POST /api/admin/business-applications/:id/link-entity`

Admin can link an application to an already-existing Agency or ResidentialComplex entity (e.g., if the entity was pre-created or the user is joining an existing organization).

```json
{
  "entityId": "uuid-of-existing-entity"
}
```

### Flow

1. Validate application exists and is APPROVED
2. Validate entity exists (Agency or ResidentialComplex based on serviceType)
3. Set `application.entityId = entityId`
4. For agencies, also create an `AgencyMember` entry if not already present
5. Notify user of entity linking

---

## 7. Entity Publishing

Publishing makes the brand page visible on the public site.

### Publish Agency

**Endpoint:** `PATCH /api/business/my-agency/publish`

### Publish Complex

**Endpoint:** `PATCH /api/business/my-complex/publish`

### Decision Tree

```
publishEntityByUser(userId, entityType)
    │
    ├── Load entity (Agency or ResidentialComplex)
    ├── Verify user is owner
    │
    ├── Check: Has ACTIVE package?
    │   └── YES → Set entity status = ACTIVE, done
    │
    ├── Check: Has PENDING package (purchased but not activated)?
    │   └── YES → Activate package → Initialize balances → Set ACTIVE
    │
    ├── Check: Has used trial before?
    │   ├── YES → Throw "Sınaq müddəti artıq istifadə olunub. Paket alın."
    │   └── NO → Start trial → Set ACTIVE
    │
    └── No package, no trial available
        └── Throw "Aktiv paket tapılmadı" (No active package found)
```

### Package Activation on Publish

If a user purchased a package before publishing, the package sits in `PENDING` status. On first publish:

1. Package status changes to `ACTIVE`
2. `activatedAt` set to current timestamp
3. Service balance initialized (from package definition)
4. Listing balance initialized (from package definition)
5. Individual agent listing balance initialized (if applicable)
6. Entity status set to `ACTIVE`

---

## 8. Trial System

### Configuration

| Setting | Default | Source |
|---------|---------|--------|
| Trial duration | 10 days | `AdminSettings.trialDurationDays` or hardcoded |
| Agency listing quota | 15 | `AdminSettings.trialAgencyListings` or hardcoded |
| Complex listing quota | 20 | `AdminSettings.trialComplexListings` or hardcoded |
| Grace period | 3 days | Hardcoded |

### Trial Initialization (`ensureTrialOnPublish`)

When a user publishes for the first time with no package:

```
1. Check: User already has a UserPackage with isTrial=true?
   └── YES → Skip (trial already used)
   └── NO → Continue

2. Fetch trial config from AdminSettings (or use defaults)

3. Create UserPackage:
   {
     userId,
     packageType: entity service type (AGENCY / RESIDENTIAL_COMPLEX),
     status: ACTIVE,
     isTrial: true,
     startDate: now,
     endDate: now + trialDurationDays,
     agencyId or complexId: entity ID,
   }

4. Initialize balances:
   - Service balance: 0 (trials don't include service credits)
   - Listing balance: 15 (agency) or 20 (complex)

5. Send "Trial Started" email notification
6. Create in-app notification
```

### Trial Restrictions

- **One trial per user per service type** — cannot restart trial
- **No service balance** — promotions require separate purchase
- **Listing balance only** — for creating new listings
- **Individual agents do NOT get trials** — must purchase package

---

## 9. Trial Expiry & Grace Period

### Expiry Cron Job

**Runs:** Every hour (`expireBusinessTrials`)

```
1. Find all ACTIVE trial packages where endDate < now

2. For each expired trial:
   a. Set package status = EXPIRED
   b. Set entity to grace period state
   c. Record grace period end = endDate + 3 days
   d. Send "Trial Expired" email (mentions grace period)
   e. Create in-app notification

3. Find all grace-period-expired trials (endDate + 3 days < now):
   a. Set entity status = INACTIVE
   b. Unpublish all entity listings (set to INACTIVE or EXPIRED)
   c. Send "Grace Period Expired" email
   d. Create final notification
```

### Grace Period Behavior

During the 3-day grace period after trial expiry:

| Feature | Available? |
|---------|:----------:|
| Brand page visible | Yes |
| Existing listings visible | Yes |
| Create new listings | No |
| Purchase promotions | No |
| Edit existing listings | Yes |
| View dashboard | Yes |
| Purchase package | Yes (recommended) |

If the user purchases a package during the grace period:
- Entity remains `ACTIVE`
- New balances initialized from package
- Seamless transition, no downtime

### Notification Timeline

| Days Before/After Expiry | Notification |
|:------------------------:|-------------|
| -3 days | "Sınaq müddətiniz 3 gün sonra bitəcək" (Trial expires in 3 days) |
| -1 day | "Sınaq müddətiniz sabah bitəcək" (Trial expires tomorrow) |
| 0 (expiry day) | "Sınaq müddətiniz bitdi" (Trial expired, 3-day grace) |
| +3 days | "Güzəşt müddəti bitdi" (Grace period expired, entity deactivated) |

---

## 10. Entity Unpublish

### Unpublish Agency

**Endpoint:** `PATCH /api/business/my-agency/unpublish`

### Unpublish Complex

**Endpoint:** `PATCH /api/business/my-complex/unpublish`

### Flow

1. Verify user is entity owner
2. Set entity status = `INACTIVE`
3. All entity listings become invisible in search (but not deleted)
4. Active promotions continue running (not paused)
5. Active package continues (time still counts down)
6. User can re-publish at any time

### Admin Set Entity Status

Admin can also change entity status:

```
setEntityStatus(entityId, entityType, newStatus)
    │
    ├── ACTIVE → entity visible, listings visible
    ├── INACTIVE → entity hidden, listings hidden
    └── SUSPENDED → entity hidden, listings hidden, user cannot re-publish
```

---

## 11. Unified Dashboard

**Endpoint:** `GET /api/business/dashboard`

Returns a consolidated view of the user's business entity state:

```json
{
  "entity": {
    "type": "agency",
    "id": "uuid",
    "name": "Premium Daşınmaz Əmlak",
    "status": "active",
    "logoUrl": "...",
    "publishedAt": "2026-02-01T..."
  },
  "package": {
    "id": "uuid",
    "type": "AGENCY",
    "tier": "GOLD",
    "status": "ACTIVE",
    "isTrial": false,
    "startDate": "2026-02-01T...",
    "endDate": "2026-05-02T...",
    "daysRemaining": 70
  },
  "balances": {
    "serviceBalance": { "total": 500, "used": 120, "remaining": 380 },
    "listingBalance": { "total": 100, "used": 45, "remaining": 55 }
  },
  "applications": [
    {
      "id": "uuid",
      "serviceType": "agency",
      "status": "approved",
      "createdAt": "2026-01-15T..."
    }
  ]
}
```

---

## 12. Entity Status History

**Endpoint:** `GET /api/business/my-entity/status-history`

Returns audit trail of publish/unpublish events:

```json
[
  {
    "action": "publish",
    "previousStatus": "draft",
    "newStatus": "active",
    "triggeredBy": "user",
    "timestamp": "2026-02-01T10:00:00Z"
  },
  {
    "action": "unpublish",
    "previousStatus": "active",
    "newStatus": "inactive",
    "triggeredBy": "user",
    "timestamp": "2026-02-15T14:30:00Z"
  },
  {
    "action": "suspend",
    "previousStatus": "active",
    "newStatus": "suspended",
    "triggeredBy": "admin",
    "timestamp": "2026-02-20T09:00:00Z",
    "reason": "Şikayət əsasında dayandırıldı"
  }
]
```

---

## 13. Cron Jobs

| Job | Schedule | Description |
|-----|----------|-------------|
| `expireBusinessTrials` | Every hour | Expire trials past endDate, enforce grace period, deactivate after grace |
| `sendTrialExpiryNotifications` | Daily at 9:00 AM | Send 3-day and 1-day expiry warnings |

### Trial Expiry Cron Detail

```
expireBusinessTrials():
  │
  ├── Query: isTrial=true, status=ACTIVE, endDate < now
  │   └── For each: set EXPIRED, start grace period, notify
  │
  └── Query: isTrial=true, status=EXPIRED, endDate + 3 days < now
      └── For each: set entity INACTIVE, disable listings, notify
```

### Trial Notification Cron Detail

```
sendTrialExpiryNotifications():
  │
  ├── Query: isTrial=true, status=ACTIVE, endDate between now+2d and now+3d
  │   └── Send "3 gün qalıb" (3 days left) notification
  │
  └── Query: isTrial=true, status=ACTIVE, endDate between now and now+1d
      └── Send "1 gün qalıb" (1 day left) notification
```

---

## 14. Notifications

### Email Notifications

| Event | Email Method | Recipient |
|-------|-------------|-----------|
| Application approved | `sendBusinessApplicationApproved` | Applicant |
| Application rejected | `sendBusinessApplicationRejected` | Applicant (includes reason) |
| Admin sends note | `sendBusinessApplicationNote` | Applicant |
| Trial started | `sendTrialStarted` | Entity owner |
| Trial expiring (3d) | `sendTrialExpiring` | Entity owner |
| Trial expiring (1d) | `sendTrialExpiring` | Entity owner |
| Trial expired | `sendTrialExpired` | Entity owner (mentions grace) |
| Grace period expired | — | Entity owner (entity deactivated) |

### In-App Notifications (CustomerNotification)

| Event | Type | Priority |
|-------|------|----------|
| Application approved | `business_approved` | HIGH |
| Application rejected | `business_rejected` | HIGH |
| Admin note received | `business_note` | NORMAL |
| Trial started | `trial_started` | NORMAL |
| Trial expiring | `trial_expiring` | HIGH |
| Trial expired | `trial_expired` | URGENT |
| Entity ready for review | `entity_ready` | NORMAL |

### Admin Notifications (AdminNotification)

| Event | Category |
|-------|----------|
| New application submitted | `moderation` |
| Application approved by other admin | `system` |

---

## 15. API Endpoints

### User Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| POST | `/api/business/apply` | JWT | Submit business application |
| GET | `/api/business/my-applications` | JWT | List user's applications |
| GET | `/api/business/my-agency` | JWT | Get user's agency profile |
| GET | `/api/business/my-complex` | JWT | Get user's residential complex |
| GET | `/api/business/my-individual-agent` | JWT | Get individual agent application |
| PATCH | `/api/business/my-agency` | JWT | Update agency profile |
| PATCH | `/api/business/my-complex` | JWT | Update complex profile |
| PATCH | `/api/business/my-agency/publish` | JWT | Publish agency brand page |
| PATCH | `/api/business/my-complex/publish` | JWT | Publish complex brand page |
| PATCH | `/api/business/my-agency/unpublish` | JWT | Unpublish agency page |
| PATCH | `/api/business/my-complex/unpublish` | JWT | Unpublish complex page |
| GET | `/api/business/my-entity/status-history` | JWT | Get publish/unpublish audit trail |
| GET | `/api/business/dashboard` | JWT | Unified entity + package + balance dashboard |

### Admin Endpoints

| Method | Path | Auth | Description |
|--------|------|:----:|-------------|
| GET | `/api/admin/business-applications` | Admin | List all applications (filterable) |
| GET | `/api/admin/business-applications/:id` | Admin | Get single application detail |
| PATCH | `/api/admin/business-applications/:id/approve` | Admin | Approve application |
| PATCH | `/api/admin/business-applications/:id/reject` | Admin | Reject with reason |
| PATCH | `/api/admin/business-applications/:id/note` | Admin | Send note to applicant |
| POST | `/api/admin/business-applications/:id/link-entity` | Admin | Link to existing entity |
| PATCH | `/api/admin/entities/:id/status` | Admin | Set entity status (active/inactive/suspended) |

---

## Entity Type Comparison

| Feature | Agency | Residential Complex | Individual Agent |
|---------|--------|-------------------|------------------|
| Entity created on approval | Agency + AgencyMember | ResidentialComplex | None |
| Brand page | Yes | Yes | No |
| Can publish/unpublish | Yes | Yes | No |
| Trial available | Yes (10 days) | Yes (10 days) | No |
| Trial listing quota | 15 | 20 | — |
| Service balance | Yes (from package) | Yes (from package) | No |
| Listing balance | Yes (from package) | No | Yes (individual quota) |
| Agent discount on promotions | No | No | Yes (per-agent %) |
| Package types available | AGENCY tier packages | RESIDENTIAL_COMPLEX tier packages | INDIVIDUAL_AGENT packages |
| Members/agents | Multiple (AgencyMember) | N/A | Solo |

---

**Last Updated:** February 2026
