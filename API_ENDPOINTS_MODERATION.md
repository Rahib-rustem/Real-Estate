# Automatic Moderation System - API Endpoints Documentation

## Base URL
```
http://localhost:9002/api
```

---

## Admin Endpoints (Requires Authentication)

### 1. Get Moderation Queue
Get listings that need moderation, with optional filtering.

**Endpoint:** `GET /admin/moderation-queue`

**Query Parameters:**
- `status` (optional): Filter by status (`pending`, `approved`, `rejected`)
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 20)

**Response:**
```json
{
  "data": [
    {
      "id": "listing-id",
      "title": "Listing title",
      "description": "Description",
      "price": 100000,
      "status": "pending",
      "auto_validated": true,
      "validation_score": 0.95,
      "flagged_for_review": false,
      "rejection_reason": null,
      "expires_at": "2025-03-23T00:00:00.000Z",
      "owner": {
        "id": "user-id",
        "mobileNumber": "+994501234567",
        "tier": "verified",
        "profileData": {
          "firstName": "John",
          "lastName": "Doe"
        }
      },
      "address": {
        "city": "Baku",
        "district": "Nasimi"
      },
      "createdAt": "2025-12-23T10:00:00.000Z"
    }
  ],
  "total": 50,
  "page": 1,
  "totalPages": 3
}
```

**Example:**
```bash
curl http://localhost:9002/api/admin/moderation-queue?status=pending&page=1&limit=20 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 2. Get Moderation Statistics
Get overall moderation statistics.

**Endpoint:** `GET /admin/moderation-stats`

**Response:**
```json
{
  "pending": 15,
  "approved_today": 23,
  "rejected_today": 3,
  "auto_approved_percentage": 78.5,
  "avg_validation_score": 0.87,
  "flagged_for_review": 5
}
```

**Example:**
```bash
curl http://localhost:9002/api/admin/moderation-stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 3. Get Validation History
Get validation history for a specific listing.

**Endpoint:** `GET /admin/listings/:id/validation-history`

**Path Parameters:**
- `id`: Listing ID

**Response:**
```json
{
  "data": [
    {
      "id": "validation-id",
      "listingId": "listing-id",
      "validationType": "rule_based",
      "isValid": true,
      "severity": null,
      "errors": [],
      "warnings": [
        {
          "field": "title",
          "message": "Title contains excessive capital letters",
          "messageAz": "Başlıqda həddindən artıq böyük hərf var",
          "severity": "warning"
        }
      ],
      "validatedAt": "2025-12-23T10:00:00.000Z"
    }
  ]
}
```

**Example:**
```bash
curl http://localhost:9002/api/admin/listings/listing-id-123/validation-history \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 4. Get User Tier Statistics
Get statistics about user tiers.

**Endpoint:** `GET /admin/user-tier-stats`

**Response:**
```json
{
  "tiers": {
    "new": 45,
    "verified": 120,
    "premium": 30,
    "agent": 15
  },
  "avg_listings_per_tier": {
    "new": 1.2,
    "verified": 3.5,
    "premium": 12.8,
    "agent": 25.3
  },
  "approval_rates": {
    "new": 0.65,
    "verified": 0.92,
    "premium": 0.98,
    "agent": 0.99
  }
}
```

**Example:**
```bash
curl http://localhost:9002/api/admin/user-tier-stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 5. Get Revenue Statistics
Get revenue statistics from promotions and premiums.

**Endpoint:** `GET /admin/revenue-stats`

**Query Parameters:**
- `startDate` (optional): Start date (ISO format)
- `endDate` (optional): End date (ISO format)

**Response:**
```json
{
  "total_revenue": 15000,
  "revenue_by_type": {
    "premium_placement": 8000,
    "highlight": 4500,
    "urgent": 2500
  },
  "transactions_count": 156,
  "avg_transaction_value": 96.15
}
```

**Example:**
```bash
curl http://localhost:9002/api/admin/revenue-stats?startDate=2025-12-01&endDate=2025-12-31 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 6. Approve Listing
Approve a pending listing.

**Endpoint:** `POST /admin/listings/:id/approve`

**Path Parameters:**
- `id`: Listing ID

**Request Body (optional):**
```json
{
  "comment": "Approved - looks good"
}
```

**Response:**
```json
{
  "id": "listing-id",
  "status": "approved",
  "publishedAt": "2025-12-23T10:30:00.000Z",
  "message": "Listing approved successfully"
}
```

**Example:**
```bash
curl -X POST http://localhost:9002/api/admin/listings/listing-id-123/approve \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"comment": "Approved"}'
```

---

### 7. Reject Listing
Reject a pending listing with a reason.

**Endpoint:** `POST /admin/listings/:id/reject`

**Path Parameters:**
- `id`: Listing ID

**Request Body:**
```json
{
  "reason": "Images are not clear / Şəkillər aydın deyil"
}
```

**Response:**
```json
{
  "id": "listing-id",
  "status": "rejected",
  "rejection_reason": "Images are not clear / Şəkillər aydın deyil",
  "message": "Listing rejected successfully"
}
```

**Example:**
```bash
curl -X POST http://localhost:9002/api/admin/listings/listing-id-123/reject \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Images are not clear"}'
```

---

## User Endpoints

### 8. Get User Statistics
Get current user's listing statistics and tier information.

**Endpoint:** `GET /listings/my/stats`

**Headers:**
- `Authorization: Bearer YOUR_JWT_TOKEN`

**Response:**
```json
{
  "tier": "verified",
  "activeListings": 5,
  "weeklyListings": 3,
  "totalListings": 12,
  "rejectedListings": 2,
  "limits": {
    "maxActiveListings": 10,
    "maxPerWeek": 20,
    "requiresManualApproval": false,
    "listingDurationDays": 60
  },
  "usage": {
    "activePercentage": 50,
    "weeklyPercentage": 15
  }
}
```

**Example:**
```bash
curl http://localhost:9002/api/listings/my/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 9. Get Expiring Soon Listings
Get user's listings that are expiring within 7 days.

**Endpoint:** `GET /listings/my/expiring-soon`

**Headers:**
- `Authorization: Bearer YOUR_JWT_TOKEN`

**Response:**
```json
{
  "data": [
    {
      "id": "listing-id",
      "title": "Apartment in Nasimi",
      "expiresAt": "2025-12-25T00:00:00.000Z",
      "daysUntilExpiration": 2,
      "canRenew": true
    }
  ]
}
```

**Example:**
```bash
curl http://localhost:9002/api/listings/my/expiring-soon \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

### 10. Renew Expired Listing
Renew an expired listing (extends the expiration date).

**Endpoint:** `POST /listings/:id/renew`

**Path Parameters:**
- `id`: Listing ID

**Headers:**
- `Authorization: Bearer YOUR_JWT_TOKEN`

**Response:**
```json
{
  "id": "listing-id",
  "status": "published",
  "expiresAt": "2025-03-23T00:00:00.000Z",
  "message": "Listing renewed successfully"
}
```

**Example:**
```bash
curl -X POST http://localhost:9002/api/listings/listing-id-123/renew \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## Validation Fields in Listing Response

When you fetch listings, the following validation-related fields are included:

```typescript
interface Listing {
  // Standard fields
  id: string;
  title: string;
  description: string;
  price: number;
  status: 'pending' | 'approved' | 'published' | 'rejected' | 'expired' | 'archived';

  // Validation fields (NEW)
  auto_validated: boolean | null;           // Was it auto-approved?
  validation_score: number | null;          // Score from 0.0 to 1.0
  rejection_reason: string | null;          // Reason if rejected
  flagged_for_review: boolean;              // Needs manual review
  expires_at: string | null;                // Expiration timestamp

  // Other fields...
  createdAt: string;
  publishedAt: string | null;
  owner: {
    tier: 'new' | 'verified' | 'premium' | 'agent';
  };
}
```

---

## User Tier System

### Tier Types
1. **NEW** - New users with unverified accounts
2. **VERIFIED** - Users with verified phone and 30+ day old accounts
3. **PREMIUM** - Paid subscription (not implemented in payment flow yet)
4. **AGENT** - Real estate agents

### Tier Limits

| Tier | Max Active Listings | Max Per Week | Manual Approval | Duration (days) |
|------|---------------------|--------------|-----------------|-----------------|
| NEW | 3 | 5 | Yes | 30 |
| VERIFIED | 10 | 20 | No | 60 |
| PREMIUM | 50 | 100 | No | 90 |
| AGENT | Unlimited | Unlimited | No | 90 |

---

## Validation Scoring

The validation score is calculated based on:
- **Critical Errors:** -0.2 per error (missing title, invalid price, etc.)
- **Warnings:** -0.05 per warning (excessive caps, phone in title, etc.)

**Score Ranges:**
- `1.0` - Perfect, no issues
- `0.8 - 0.99` - Good, minor warnings
- `0.6 - 0.79` - Acceptable, some issues
- `< 0.6` - Poor quality, multiple issues
- `0.0` - Critical errors present

---

## Status Codes

### Success Codes
- `200` - Success
- `201` - Created

### Error Codes
- `400` - Bad Request (validation failed, missing required fields)
- `401` - Unauthorized (missing or invalid JWT token)
- `403` - Forbidden (insufficient permissions, tier limit reached)
- `404` - Not Found (listing doesn't exist)
- `500` - Internal Server Error

---

## Error Response Format

```json
{
  "statusCode": 400,
  "timestamp": "2025-12-23T10:00:00.000Z",
  "path": "/api/admin/listings/123/reject",
  "message": "Validation failed",
  "error": "BadRequestException",
  "details": {
    "field": "reason",
    "message": "Rejection reason is required",
    "messageAz": "İmtina səbəbi tələb olunur"
  }
}
```

---

## Testing Endpoints

### Without Authentication
Most endpoints require authentication. You can test public endpoints:

```bash
# Get published listings (public)
curl http://localhost:9002/api/listings
```

### With Authentication
For authenticated endpoints, you need a valid JWT token:

```bash
# 1. Login to get token (use existing login endpoint)
# 2. Use token in Authorization header
curl http://localhost:9002/api/admin/moderation-queue \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## Rate Limiting

### Duplicate Detection Limits
- **Max listings per phone:** 20 active listings
- **Rapid creation limit:** 5 listings per hour per user/phone
- **Duplicate check window:** 7 days

### Tier Limits
Enforced per user based on their tier (see User Tier System section).

---

## Cron Jobs

### Listing Expiration
- **Schedule:** Every day at midnight
- **Action:** Sets expired listings to `expired` status
- **Location:** `ListingExpirationService.expireListings()`

### Future Cron Jobs (Not Implemented)
- Send expiration warnings (3 days before)
- Cleanup old rejected listings
- Generate daily moderation reports

---

## WebSocket Events (Not Implemented)

Future enhancement for real-time updates:
- `listing:approved` - When listing is approved
- `listing:rejected` - When listing is rejected
- `listing:expiring` - When listing is expiring soon
- `moderation:stats` - Real-time moderation stats

---

**Last Updated:** December 23, 2025
**API Version:** 1.0
**Base URL:** http://localhost:9002/api
