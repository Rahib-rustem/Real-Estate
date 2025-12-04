# Apartments Platform - Complete Documentation

## Table of Contents

1. [Project Overview](#project-overview)
2. [Architecture](#architecture)
3. [Tech Stack](#tech-stack)
4. [System Design](#system-design)
5. [Database Schema](#database-schema)
6. [API Documentation](#api-documentation)
7. [Authentication & Authorization](#authentication--authorization)
8. [Media Management](#media-management)
9. [Admin Panel & RBAC](#admin-panel--rbac)
10. [SEO Implementation](#seo-implementation)
11. [Security](#security)
12. [Development Guide](#development-guide)
13. [Deployment](#deployment)
14. [Roadmap](#roadmap)

---

## Project Overview

A modern, scalable apartment sales platform with three main components:

- **Public Web App** (Next.js): User-facing site for browsing and creating apartment listings
- **Admin Panel** (React): Internal dashboard for content moderation and management
- **Backend API** (NestJS): RESTful API with business logic and data management

### Key Features

- Passwordless authentication (mobile + OTP)
- Apartment listing creation and management
- Admin moderation workflow (draft → pending → approved/rejected → published)
- Bulk media upload (images + videos)
- Ad promotion and highlighting
- Role-based access control (RBAC)
- SEO-optimized listing pages
- Audit logging for admin actions

---

## Architecture

### Layered Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        CLIENT LAYER                          │
│  ┌─────────────────────┐      ┌──────────────────────┐     │
│  │   Public Web App    │      │    Admin Panel       │     │
│  │   (Next.js - SSR)   │      │    (React - SPA)     │     │
│  │   Port: 9004/9005   │      │   Port: 9000/9001    │     │
│  └─────────────────────┘      └──────────────────────┘     │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                         API LAYER                            │
│                    (NestJS REST API)                         │
│                    Port: 9002/9003                           │
│  ┌──────────────┬──────────────┬──────────────┐            │
│  │ Controllers  │ Guards/      │  Validation   │            │
│  │              │ Interceptors │  (DTOs)       │            │
│  └──────────────┴──────────────┴──────────────┘            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      SERVICE LAYER                           │
│  ┌──────────┬──────────┬──────────┬──────────┬─────────┐   │
│  │ Listings │  Users   │  Media   │  Auth    │ Promos  │   │
│  │ Service  │ Service  │ Service  │ Service  │ Service │   │
│  └──────────┴──────────┴──────────┴──────────┴─────────┘   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                   REPOSITORY/DAO LAYER                       │
│                     (TypeORM Entities)                       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      DATA & STORAGE                          │
│  ┌──────────────┬──────────────┬──────────────┐            │
│  │  PostgreSQL  │   Redis      │  S3/MinIO    │            │
│  │  Port: 5433  │  Port: 6379  │  Port: 9010  │            │
│  └──────────────┴──────────────┴──────────────┘            │
└─────────────────────────────────────────────────────────────┘
```

### Modular Domain-Driven Structure

Each domain has its own:
- Controllers (API endpoints)
- Services (business logic)
- Entities (database models)
- DTOs (data transfer objects)
- Guards & decorators (security)

**Domains:**
- `listings/` - Apartment listings management
- `users/` - User accounts and profiles
- `auth/` - Authentication and authorization
- `media/` - File uploads and media processing
- `promotions/` - Ad highlighting and campaigns
- `admin/` - Admin operations and moderation
- `audit/` - Audit logging

---

## Tech Stack

### Frontend

**Public Web App:**
- **Framework:** Next.js 14 (TypeScript)
- **Rendering:** SSR (Server-Side Rendering) + SSG (Static Site Generation)
- **Styling:** Tailwind CSS
- **HTTP Client:** Axios
- **Port:** 9004 (dev), 9005 (prod)

**Admin Panel:**
- **Framework:** React 18 (TypeScript)
- **Build Tool:** Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS
- **HTTP Client:** Axios
- **Port:** 9000 (dev), 9001 (prod)

### Backend

- **Framework:** NestJS 10 (Node.js + TypeScript)
- **ORM:** TypeORM
- **Validation:** class-validator + class-transformer
- **Documentation:** Swagger/OpenAPI
- **Authentication:** Passport.js (JWT strategy)
- **Job Queue:** BullMQ + Redis
- **Port:** 9002 (dev), 9003 (prod)

### Database & Storage

- **Database:** PostgreSQL 15
  - Port: 5433
  - ORM: TypeORM with migrations
- **Cache/Queue:** Redis 7
  - Port: 6379
- **Media Storage:** MinIO (S3-compatible)
  - Port: 9010
  - Production: AWS S3 + CloudFront

### DevOps

- **Containerization:** Docker + Docker Compose
- **Monorepo:** Turborepo
- **Package Manager:** npm workspaces
- **CI/CD:** (To be configured)
- **Monitoring:** (To be configured)

---

## System Design

### Design Patterns

1. **Repository Pattern:** Data access abstraction via TypeORM repositories
2. **Service Layer Pattern:** Business logic isolated from controllers
3. **DTO Pattern:** Request/response validation and type safety
4. **Guard Pattern:** Authentication and authorization checks
5. **Interceptor Pattern:** Request/response transformation and logging
6. **Decorator Pattern:** Metadata and custom logic (e.g., @CurrentUser, @Public)

### Key Architectural Decisions

**Type Safety Across Stack:**
- Shared TypeScript types package (`@apartments/shared`)
- Auto-generated API types
- End-to-end type safety from DB to UI

**Event-Driven (Future):**
- Domain events: `listing.created`, `listing.published`, `media.uploaded`
- Event bus for decoupled services
- Webhook support for external integrations

**Caching Strategy:**
- API: Redis for session data and OTP codes
- Public Web: Next.js built-in caching (ISR - Incremental Static Regeneration)
- CDN: CloudFront for static assets and images

**Background Jobs:**
- Media processing (thumbnails, transcoding)
- OTP sending
- Email notifications
- Scheduled expiration checks
- Search index updates

---

## Database Schema

### Core Tables

#### `users`
```sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  mobile_number VARCHAR(20) UNIQUE NOT NULL,
  is_verified BOOLEAN DEFAULT false,
  profile_data JSONB, -- {firstName, lastName, email, avatarUrl}
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_users_mobile ON users(mobile_number);
```

#### `listings`
```sql
CREATE TABLE listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  owner_id UUID NOT NULL REFERENCES users(id),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  price DECIMAL(12, 2) NOT NULL,
  address_id UUID UNIQUE REFERENCES addresses(id),
  status VARCHAR(20) NOT NULL DEFAULT 'draft',
    -- draft, pending, approved, rejected, published, expired, archived
  published_at TIMESTAMP,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW(),
  version INT DEFAULT 1 -- optimistic locking
);

CREATE INDEX idx_listings_owner ON listings(owner_id);
CREATE INDEX idx_listings_status ON listings(status);
CREATE INDEX idx_listings_published ON listings(status, published_at);
CREATE INDEX idx_listings_price ON listings(price);
```

#### `addresses`
```sql
CREATE TABLE addresses (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID UNIQUE NOT NULL REFERENCES listings(id),
  country VARCHAR(100) NOT NULL,
  region VARCHAR(100),
  city VARCHAR(100) NOT NULL,
  street VARCHAR(255) NOT NULL,
  postal_code VARCHAR(20),
  lat DECIMAL(10, 7), -- for map search
  lng DECIMAL(10, 7)
);

CREATE INDEX idx_addresses_location ON addresses(country, city);
CREATE INDEX idx_addresses_coords ON addresses(lat, lng); -- spatial index with PostGIS
```

#### `media`
```sql
CREATE TABLE media (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  type VARCHAR(20) NOT NULL, -- image, video, floorplan, document
  url VARCHAR(500) NOT NULL,
  thumb_url VARCHAR(500),
  is_primary BOOLEAN DEFAULT false,
  meta JSONB, -- {width, height, duration, size, mimeType, originalName}
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_media_listing ON media(listing_id);
CREATE INDEX idx_media_primary ON media(listing_id, is_primary);
```

#### `promotions`
```sql
CREATE TABLE promotions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID NOT NULL REFERENCES listings(id),
  type VARCHAR(20) NOT NULL, -- highlight, featured, top_placement
  start_at TIMESTAMP NOT NULL,
  end_at TIMESTAMP NOT NULL,
  status VARCHAR(20) NOT NULL, -- active, inactive, expired
  payment_ref VARCHAR(100),
  meta JSONB, -- {budget, impressions, clicks}
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_promotions_listing ON promotions(listing_id);
CREATE INDEX idx_promotions_active ON promotions(status, start_at, end_at);
```

#### `roles`
```sql
CREATE TABLE roles (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Default roles: content_reader, content_editor, approver, creator,
--                payment_manager, super_admin
```

#### `permissions`
```sql
CREATE TABLE permissions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  key VARCHAR(100) UNIQUE NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Default permissions: listings:read, listings:write, listings:approve,
--                      users:manage, roles:manage, promotions:manage
```

#### `role_permissions`
```sql
CREATE TABLE role_permissions (
  role_id UUID NOT NULL REFERENCES roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES permissions(id) ON DELETE CASCADE,
  PRIMARY KEY (role_id, permission_id)
);
```

#### `admins`
```sql
CREATE TABLE admins (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID UNIQUE NOT NULL REFERENCES users(id),
  role_id UUID NOT NULL REFERENCES roles(id),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_admins_user ON admins(user_id);
```

#### `audit_logs`
```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  actor_id UUID NOT NULL REFERENCES users(id),
  action VARCHAR(100) NOT NULL, -- approve_listing, reject_listing, create_user
  entity_type VARCHAR(50) NOT NULL, -- listing, user, promotion
  entity_id UUID NOT NULL,
  payload JSONB, -- additional context
  timestamp TIMESTAMP DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
```

### JSONB Field Structures

**users.profile_data:**
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john@example.com",
  "avatarUrl": "https://..."
}
```

**media.meta:**
```json
{
  "width": 1920,
  "height": 1080,
  "duration": 30,
  "size": 5242880,
  "mimeType": "image/jpeg",
  "originalName": "apartment-photo.jpg"
}
```

**promotions.meta:**
```json
{
  "budget": 100.00,
  "impressions": 1500,
  "clicks": 45
}
```

---

## API Documentation

### Base URL

- **Development:** `http://localhost:9002/api`
- **Production:** `https://api.apartments.com/api`

### Swagger Documentation

Available at: `http://localhost:9002/api/docs`

### API Endpoints

#### Authentication

**POST /auth/otp/request**
```typescript
Request:
{
  "mobileNumber": "+1234567890"
}

Response: 200 OK
{
  "message": "OTP sent successfully",
  "expiresIn": 300 // seconds
}
```

**POST /auth/otp/verify**
```typescript
Request:
{
  "mobileNumber": "+1234567890",
  "code": "123456"
}

Response: 200 OK
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": {
    "id": "uuid",
    "mobileNumber": "+1234567890",
    "isVerified": true,
    "profileData": {...}
  }
}
```

**POST /auth/refresh**
```typescript
Request:
{
  "refreshToken": "eyJhbGc..."
}

Response: 200 OK
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc..."
}
```

#### Listings (Public)

**GET /listings**
```typescript
Query Parameters:
- page?: number (default: 1)
- limit?: number (default: 20, max: 100)
- search?: string
- city?: string
- region?: string
- country?: string
- minPrice?: number
- maxPrice?: number
- sortBy?: 'price' | 'createdAt' | 'publishedAt'
- sortOrder?: 'asc' | 'desc'

Response: 200 OK
{
  "data": [
    {
      "id": "uuid",
      "title": "Spacious 2BR Apartment",
      "description": "...",
      "price": 2500,
      "status": "published",
      "publishedAt": "2024-01-15T10:00:00Z",
      "address": {
        "country": "USA",
        "city": "San Francisco",
        "street": "123 Main St"
      },
      "media": [
        {
          "id": "uuid",
          "type": "image",
          "url": "https://...",
          "isPrimary": true
        }
      ],
      "owner": {
        "id": "uuid",
        "profileData": {
          "firstName": "John"
        }
      }
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

**GET /listings/:id**
```typescript
Response: 200 OK
{
  "id": "uuid",
  "title": "...",
  "description": "...",
  "price": 2500,
  "status": "published",
  "address": {...},
  "media": [...],
  "promotions": [...],
  "owner": {...}
}
```

#### Listings (Authenticated)

**POST /listings** (Protected - JWT Required)
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "title": "Spacious 2BR Apartment",
  "description": "Beautiful apartment in downtown...",
  "price": 2500,
  "address": {
    "country": "USA",
    "region": "California",
    "city": "San Francisco",
    "street": "123 Main St, Apt 4B",
    "postalCode": "94102"
  }
}

Response: 201 Created
{
  "id": "uuid",
  "title": "...",
  "status": "draft",
  "ownerId": "user-uuid",
  ...
}
```

**PUT /listings/:id** (Protected)
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "title"?: "Updated Title",
  "description"?: "Updated description",
  "price"?: 2600,
  "address"?: {
    "street": "124 Main St"
  }
}

Response: 200 OK
{...updated listing}
```

**POST /listings/:id/submit** (Protected)
```typescript
Headers:
Authorization: Bearer {accessToken}

Response: 200 OK
{
  "id": "uuid",
  "status": "pending", // Changed from draft
  ...
}
```

**DELETE /listings/:id** (Protected)
```typescript
Headers:
Authorization: Bearer {accessToken}

Response: 204 No Content
```

#### Media Upload (Future Implementation)

**POST /media/upload/initiate**
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "listingId": "uuid",
  "type": "image", // or video, floorplan, document
  "fileName": "apartment.jpg",
  "mimeType": "image/jpeg",
  "size": 5242880
}

Response: 200 OK
{
  "mediaId": "uuid",
  "uploadUrl": "https://s3.../presigned-url",
  "expiresAt": "2024-01-15T11:00:00Z"
}
```

**POST /media/upload/complete**
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "mediaId": "uuid",
  "listingId": "uuid",
  "isPrimary": true
}

Response: 200 OK
{
  "id": "uuid",
  "url": "https://cdn.../apartment.jpg",
  "thumbUrl": "https://cdn.../apartment-thumb.jpg",
  "status": "processing" // or "ready"
}
```

#### Admin - Moderation

**GET /admin/moderation-queue** (Protected - Admin Only)
```typescript
Headers:
Authorization: Bearer {accessToken}

Query Parameters:
- status?: 'pending' | 'approved' | 'rejected'

Response: 200 OK
[
  {
    "id": "uuid",
    "title": "...",
    "status": "pending",
    "owner": {...},
    "createdAt": "...",
    ...
  }
]
```

**POST /admin/listings/:id/approve** (Protected - Admin with 'approver' permission)
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "comment"?: "Looks good!"
}

Response: 200 OK
{
  "id": "uuid",
  "status": "approved",
  ...
}
```

**POST /admin/listings/:id/reject** (Protected - Admin)
```typescript
Headers:
Authorization: Bearer {accessToken}

Request:
{
  "reason": "Missing required information"
}

Response: 200 OK
{
  "id": "uuid",
  "status": "rejected",
  ...
}
```

#### Admin - Audit Logs

**GET /admin/audit-logs** (Protected - Admin)
```typescript
Headers:
Authorization: Bearer {accessToken}

Query Parameters:
- entityType?: string
- entityId?: string
- limit?: number

Response: 200 OK
[
  {
    "id": "uuid",
    "actorId": "admin-uuid",
    "action": "approve_listing",
    "entityType": "listing",
    "entityId": "listing-uuid",
    "payload": {
      "comment": "Looks good!"
    },
    "timestamp": "2024-01-15T10:30:00Z"
  }
]
```

### API Response Codes

| Code | Description |
|------|-------------|
| 200 | Success |
| 201 | Created |
| 204 | No Content (successful delete) |
| 400 | Bad Request (validation error) |
| 401 | Unauthorized (missing/invalid token) |
| 403 | Forbidden (insufficient permissions) |
| 404 | Not Found |
| 409 | Conflict (duplicate resource) |
| 429 | Too Many Requests (rate limit) |
| 500 | Internal Server Error |

### Error Response Format

```typescript
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request",
  "details": [
    {
      "field": "price",
      "message": "price must be a positive number"
    }
  ]
}
```

---

## Authentication & Authorization

### Authentication Flow

```
User → Enter Mobile Number → API sends OTP
                                    ↓
User ← Receives SMS OTP ← Twilio/Provider
                                    ↓
User → Enters OTP Code → API verifies OTP
                                    ↓
User ← Receives JWT Tokens ← API
       (accessToken + refreshToken)
```

### JWT Token Structure

**Access Token (Short-lived: 15 minutes)**
```json
{
  "sub": "user-uuid",
  "mobileNumber": "+1234567890",
  "iat": 1705320000,
  "exp": 1705320900
}
```

**Refresh Token (Long-lived: 7 days)**
```json
{
  "sub": "user-uuid",
  "type": "refresh",
  "iat": 1705320000,
  "exp": 1705924800
}
```

### Authorization - RBAC

**Permission Keys:**
- `listings:read` - View listings
- `listings:write` - Create/edit own listings
- `listings:approve` - Approve/reject listings
- `listings:delete` - Delete any listing
- `users:read` - View users
- `users:manage` - Create/edit/delete users
- `roles:manage` - Manage roles and permissions
- `promotions:read` - View promotions
- `promotions:manage` - Create/edit promotions
- `audit:read` - View audit logs

**Default Roles:**

| Role | Permissions |
|------|-------------|
| **content_reader** | listings:read, promotions:read |
| **content_editor** | listings:read, listings:write |
| **approver** | listings:read, listings:approve, audit:read |
| **creator** | listings:read, listings:write, users:read |
| **payment_manager** | promotions:read, promotions:manage |
| **super_admin** | ALL permissions |

### Guards & Decorators

```typescript
// Protect route with JWT
@UseGuards(JwtAuthGuard)
@Get('/profile')
getProfile(@CurrentUser() user: User) { ... }

// Public route (skip authentication)
@Public()
@Get('/listings')
getListings() { ... }

// Require specific permission
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions('listings:approve')
@Post('/admin/listings/:id/approve')
approveListing() { ... }
```

---

## Media Management

### Media Upload Flow

```
1. User uploads file from UI
           ↓
2. Frontend requests presigned URL from API
   POST /media/upload/initiate
           ↓
3. API generates presigned S3 URL
   Returns: {mediaId, uploadUrl, expiresAt}
           ↓
4. Frontend uploads directly to S3 using presigned URL
   (No file passes through API server)
           ↓
5. Frontend notifies API upload is complete
   POST /media/upload/complete
           ↓
6. API enqueues background job for processing
   - Generate thumbnails (multiple sizes)
   - Transcode video (if video)
   - Extract metadata
   - Virus scan
           ↓
7. Worker processes media and updates database
           ↓
8. Media is ready for display
```

### Supported Media Types

**Images:**
- JPEG, PNG, WebP
- Max size: 10 MB per file
- Max count: 20 images per listing
- Generated thumbnails: 150x150, 300x300, 800x600, 1920x1080

**Videos:**
- MP4, MOV, WebM
- Max size: 100 MB per file
- Max count: 3 videos per listing
- Max duration: 60 seconds
- Transcoded to: H.264 (720p, 1080p)
- Generated: Thumbnail from frame 0:02

**Documents:**
- PDF (floor plans, documents)
- Max size: 5 MB per file

### Media Processing (Background Jobs)

**Image Processing:**
```typescript
// Using Sharp.js
- Resize to multiple sizes
- Generate WebP variants
- Extract EXIF metadata
- Strip sensitive data
- Optimize compression
```

**Video Processing:**
```typescript
// Using FFmpeg
- Transcode to H.264
- Generate multiple resolutions (adaptive streaming)
- Extract thumbnail at 2 seconds
- Extract video metadata (duration, resolution, bitrate)
- Compress for web delivery
```

### CDN Strategy

**Development:**
- MinIO local S3-compatible storage
- Direct URL access

**Production:**
- AWS S3 for storage
- CloudFront CDN for delivery
- Signed URLs for private media
- Cache-Control headers for optimal caching
- WebP with fallback to JPEG

---

## Admin Panel & RBAC

### Admin Features

#### 1. Moderation Queue

**View pending listings:**
- Filter by status (pending, approved, rejected)
- Search by title, owner, location
- Sort by date, priority
- Pagination

**Actions:**
- Approve listing (with optional comment)
- Reject listing (with required reason)
- Edit listing content
- View full listing history

#### 2. User Management

**List users:**
- Search by mobile number, name
- Filter by verification status
- View user activity

**User actions:**
- Create new user
- Suspend/activate account
- Assign admin role
- View user's listings
- Reset authentication

#### 3. Role & Permission Management

**Roles:**
- List all roles
- Create custom role
- Edit role permissions
- Delete role (if not in use)
- Assign role to admin

**Permissions:**
- View all available permissions
- Add new permission keys
- View permission usage

#### 4. Audit Logs

**View logs:**
- Filter by actor, entity type, entity ID
- Date range filter
- Export to CSV
- Pagination

**Log details:**
- Who performed action
- What action was performed
- When it happened
- Full payload/context

#### 5. Analytics Dashboard (Future)

- Total listings by status
- Approval rate and time
- User registration trends
- Popular locations
- Revenue from promotions

### Admin Panel Routes

```
/login              - Admin login (OTP)
/dashboard          - Overview dashboard
/moderation         - Moderation queue
/listings           - All listings management
/users              - User management
/roles              - Role & permission management
/audit-logs         - Audit log viewer
/analytics          - Analytics dashboard
/settings           - System settings
```

---

## SEO Implementation

### Next.js SEO Best Practices

#### 1. Server-Side Rendering (SSR)

```typescript
// app/listings/[id]/page.tsx
export async function generateMetadata({ params }): Promise<Metadata> {
  const listing = await getListing(params.id);

  return {
    title: `${listing.title} - Apartments`,
    description: listing.description.substring(0, 160),
    openGraph: {
      title: listing.title,
      description: listing.description,
      images: [listing.media[0]?.url],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: listing.title,
      description: listing.description,
      images: [listing.media[0]?.url],
    },
  };
}
```

#### 2. Structured Data (JSON-LD)

```typescript
// Listing page structured data
const structuredData = {
  "@context": "https://schema.org",
  "@type": "Apartment",
  "name": listing.title,
  "description": listing.description,
  "address": {
    "@type": "PostalAddress",
    "streetAddress": listing.address.street,
    "addressLocality": listing.address.city,
    "addressRegion": listing.address.region,
    "addressCountry": listing.address.country,
    "postalCode": listing.address.postalCode
  },
  "offers": {
    "@type": "Offer",
    "price": listing.price,
    "priceCurrency": "USD",
    "availability": "https://schema.org/InStock"
  },
  "image": listing.media.map(m => m.url)
};

<script type="application/ld+json">
  {JSON.stringify(structuredData)}
</script>
```

#### 3. Sitemap Generation

```typescript
// app/sitemap.ts
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const listings = await getAllPublishedListings();

  const listingUrls = listings.map(listing => ({
    url: `https://apartments.com/listings/${listing.id}`,
    lastModified: listing.updatedAt,
    changeFrequency: 'weekly',
    priority: 0.8,
  }));

  return [
    {
      url: 'https://apartments.com',
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...listingUrls,
  ];
}
```

#### 4. robots.txt

```typescript
// app/robots.ts
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/admin/', '/api/', '/create'],
      },
    ],
    sitemap: 'https://apartments.com/sitemap.xml',
  };
}
```

#### 5. Canonical URLs & Pagination

```typescript
// Canonical URL
<link rel="canonical" href={`https://apartments.com/listings/${id}`} />

// Pagination
<link rel="prev" href={`https://apartments.com/listings?page=${page-1}`} />
<link rel="next" href={`https://apartments.com/listings?page=${page+1}`} />
```

### SEO Checklist

- ✅ SSR for listing pages
- ✅ Dynamic meta tags (title, description, OG)
- ✅ Structured data (Schema.org)
- ✅ Sitemap generation
- ✅ robots.txt
- ✅ Canonical URLs
- ✅ Alt text for all images
- ✅ Semantic HTML (h1, h2, nav, main, footer)
- ✅ Clean URLs (no query params in primary routes)
- ✅ Fast loading (Next.js Image optimization)
- ✅ Mobile responsive
- ✅ HTTPS only

---

## Security

### Security Measures

#### 1. Authentication Security

**OTP Protection:**
- Rate limit: 3 OTP requests per mobile number per hour
- OTP expiration: 5 minutes
- OTP length: 6 digits
- Brute force protection: Max 5 verification attempts
- Store OTP hash (not plain text) in Redis

**JWT Security:**
- Short-lived access tokens (15 min)
- HTTP-only cookies for refresh tokens
- Token rotation on refresh
- Blacklist compromised tokens in Redis
- Secure, SameSite, HttpOnly flags

#### 2. Input Validation & Sanitization

**Validation:**
```typescript
// Using class-validator
export class CreateListingDto {
  @IsString()
  @MinLength(10)
  @MaxLength(255)
  title: string;

  @IsString()
  @MinLength(50)
  @MaxLength(5000)
  description: string;

  @IsNumber()
  @Min(0)
  @Max(1000000)
  price: number;
}
```

**Sanitization:**
- Strip HTML tags from user input
- Encode output to prevent XSS
- Parameterized queries (TypeORM prevents SQL injection)

#### 3. File Upload Security

**Validation:**
- File size limits
- MIME type validation
- File extension whitelist
- Magic number verification

**Processing:**
- Upload to isolated S3 bucket
- Virus scanning (ClamAV)
- Strip EXIF metadata (privacy)
- Content-Type verification
- Separate upload and serve domains

#### 4. API Security

**Rate Limiting:**
```typescript
// Global rate limit: 100 requests per minute
// Auth endpoints: 5 requests per minute
// Upload endpoints: 10 requests per hour
```

**CORS:**
```typescript
app.enableCors({
  origin: [
    'http://localhost:9000', // admin dev
    'http://localhost:9001', // admin prod
    'http://localhost:9004', // public dev
    'http://localhost:9005', // public prod
    'https://apartments.com',
    'https://admin.apartments.com'
  ],
  credentials: true,
});
```

**Headers:**
```
Strict-Transport-Security: max-age=31536000; includeSubDomains
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Content-Security-Policy: default-src 'self'
```

#### 5. Database Security

- Use environment variables for credentials
- Connection pooling with max connections
- Read replicas for heavy queries
- Prepared statements (SQL injection prevention)
- Row-level security (future enhancement)
- Regular backups (automated)
- Encrypted connections (SSL/TLS)

#### 6. Secrets Management

- Never commit secrets to Git
- Use `.env` files (gitignored)
- Production: AWS Secrets Manager or HashiCorp Vault
- Rotate secrets regularly
- Audit secret access

### GDPR Compliance (Future)

**User Rights:**
- Data export (JSON format)
- Data deletion (right to be forgotten)
- Consent management
- Privacy policy
- Cookie consent banner

**Implementation:**
```typescript
// GET /users/me/export
// Returns all user data in JSON

// DELETE /users/me
// Soft delete user and anonymize data
```

---

## Development Guide

### Prerequisites

- Node.js 18+ and npm 9+
- Docker & Docker Compose
- Git

### Project Structure

```
apartments/
├── apps/
│   ├── admin/          # React admin panel
│   │   ├── src/
│   │   │   ├── pages/
│   │   │   ├── components/
│   │   │   ├── lib/
│   │   │   └── main.tsx
│   │   ├── package.json
│   │   └── vite.config.ts
│   │
│   ├── api/            # NestJS backend
│   │   ├── src/
│   │   │   ├── listings/
│   │   │   ├── users/
│   │   │   ├── auth/
│   │   │   ├── admin/
│   │   │   └── main.ts
│   │   ├── package.json
│   │   └── nest-cli.json
│   │
│   └── public/         # Next.js public web
│       ├── src/
│       │   ├── app/
│       │   │   ├── listings/
│       │   │   ├── create/
│       │   │   └── page.tsx
│       │   ├── components/
│       │   └── lib/
│       ├── package.json
│       └── next.config.js
│
├── packages/
│   ├── database/       # TypeORM entities & migrations
│   │   ├── src/
│   │   │   ├── entities/
│   │   │   ├── migrations/
│   │   │   └── data-source.ts
│   │   └── package.json
│   │
│   └── shared/         # Shared TypeScript types
│       ├── src/
│       │   └── index.ts
│       └── package.json
│
├── docker-compose.yml
├── turbo.json
├── package.json
└── DOCUMENTATION.md
```

### Port Configuration

| Service | Dev Port | Prod Port |
|---------|----------|-----------|
| Admin Panel | 9000 | 9001 |
| API | 9002 | 9003 |
| Public Web | 9004 | 9005 |
| PostgreSQL | 5433 | 5433 |
| Redis | 6379 | 6379 |
| MinIO | 9010 | 9010 |

### Setup Instructions

#### 1. Clone Repository

```bash
git clone <repository-url>
cd apartments
```

#### 2. Install Dependencies

```bash
npm install
```

#### 3. Start Infrastructure

```bash
# Start PostgreSQL, Redis, MinIO
docker-compose up -d
```

#### 4. Environment Variables

Create `.env` files in each app:

**apps/api/.env:**
```env
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5433
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# S3/MinIO
S3_ENDPOINT=http://localhost:9010
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments
S3_REGION=us-east-1

# API
PORT=9002
NODE_ENV=development

# CORS
CORS_ORIGINS=http://localhost:9000,http://localhost:9001,http://localhost:9004,http://localhost:9005
```

**apps/public/.env.local:**
```env
NEXT_PUBLIC_API_URL=http://localhost:9002/api
```

**apps/admin/.env:**
```env
VITE_API_URL=http://localhost:9002/api
```

#### 5. Run Database Migrations

```bash
npm run db:migrate
```

#### 6. Start All Apps

```bash
# Start all apps in development mode
npm run dev
```

Individual app commands:
```bash
# Admin panel
cd apps/admin && npm run dev

# API
cd apps/api && npm run dev

# Public web
cd apps/public && npm run dev
```

#### 7. Access Applications

- **Admin Panel:** http://localhost:9000
- **API Docs:** http://localhost:9002/api/docs
- **Public Web:** http://localhost:9004
- **MinIO Console:** http://localhost:9010

### Common Commands

```bash
# Development
npm run dev              # Run all apps
npm run build            # Build all apps
npm run lint             # Lint all apps
npm run test             # Test all apps

# Database
npm run db:migrate       # Run migrations
npm run db:generate      # Generate migration from entities

# Clean
npm run clean            # Clean build artifacts
```

### Debugging

**VS Code launch.json:**
```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug API",
      "runtimeExecutable": "npm",
      "runtimeArgs": ["run", "start:debug"],
      "cwd": "${workspaceFolder}/apps/api",
      "console": "integratedTerminal"
    }
  ]
}
```

---

## Deployment

### Docker Compose (Local/Staging)

```yaml
# docker-compose.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    ports:
      - "5433:5432"
    environment:
      POSTGRES_USER: apartments
      POSTGRES_PASSWORD: apartments_dev
      POSTGRES_DB: apartments_db
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    ports:
      - "6379:6379"

  minio:
    image: minio/minio
    ports:
      - "9010:9000"
      - "9011:9001"
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    command: server /data --console-address ":9001"
    volumes:
      - minio_data:/data

  api:
    build:
      context: .
      dockerfile: apps/api/Dockerfile
    ports:
      - "9003:9003"
    environment:
      NODE_ENV: production
      PORT: 9003
    depends_on:
      - postgres
      - redis
      - minio

  public:
    build:
      context: .
      dockerfile: apps/public/Dockerfile
    ports:
      - "9005:9005"
    environment:
      NODE_ENV: production
      NEXT_PUBLIC_API_URL: http://api:9003/api
    depends_on:
      - api

  admin:
    build:
      context: .
      dockerfile: apps/admin/Dockerfile
    ports:
      - "9001:9001"
    depends_on:
      - api

volumes:
  postgres_data:
  minio_data:
```

### Production Deployment (Future)

**Infrastructure:**
- AWS ECS/EKS for containers
- RDS PostgreSQL (Multi-AZ)
- ElastiCache Redis
- S3 + CloudFront
- Application Load Balancer
- Route53 for DNS
- ACM for SSL certificates

**CI/CD Pipeline:**
```yaml
# .github/workflows/deploy.yml
name: Deploy

on:
  push:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
      - run: npm install
      - run: npm run lint
      - run: npm run test

  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: docker/build-push-action@v4
        with:
          push: true
          tags: apartments/api:latest

  deploy:
    needs: build
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to ECS
        run: |
          aws ecs update-service \
            --cluster apartments-cluster \
            --service api \
            --force-new-deployment
```

### Monitoring & Observability (Future)

**Logging:**
- Structured JSON logs
- Log aggregation: CloudWatch or ELK stack
- Log levels: error, warn, info, debug

**Metrics:**
- Application metrics: Prometheus
- Infrastructure metrics: CloudWatch
- Custom dashboards: Grafana

**Tracing:**
- Distributed tracing: OpenTelemetry
- APM: New Relic or DataDog

**Alerts:**
- High error rate
- Slow response times
- Database connection failures
- High memory/CPU usage
- Failed background jobs

---

## Roadmap

### Phase 1: MVP (Current)
- ✅ Project setup & architecture
- ✅ Database schema & migrations
- ✅ Authentication (OTP flow)
- ✅ Basic listing CRUD
- ✅ Public web listing pages
- ✅ Admin moderation workflow
- ✅ Create ad page
- ⏳ Media upload (S3 presigned URLs)
- ⏳ User profile management
- ⏳ Search & filters

### Phase 2: Core Features
- [ ] Media processing (thumbnails, video transcoding)
- [ ] Advanced search (full-text, filters)
- [ ] Favorites/saved listings
- [ ] User messaging system
- [ ] Email notifications
- [ ] Listing analytics
- [ ] Mobile responsiveness improvements

### Phase 3: Monetization
- [ ] Ad promotion/highlighting
- [ ] Payment integration (Stripe)
- [ ] Premium listings
- [ ] Featured placements
- [ ] Analytics dashboard for users
- [ ] Pricing tiers

### Phase 4: Advanced Features
- [ ] Map view with clustering
- [ ] Geospatial search (PostGIS)
- [ ] Video tours (360° support)
- [ ] Virtual staging (AI)
- [ ] Price history & trends
- [ ] Mortgage calculator
- [ ] Neighborhood insights

### Phase 5: Scale & Optimization
- [ ] Redis caching layer
- [ ] Read replicas
- [ ] CDN optimization
- [ ] Image lazy loading & WebP
- [ ] Server-side search (Elasticsearch)
- [ ] API rate limiting per user
- [ ] Background job monitoring

### Phase 6: Platform Expansion
- [ ] Mobile apps (React Native)
- [ ] Agent/broker accounts
- [ ] Property management tools
- [ ] Lease management
- [ ] Multi-language support
- [ ] Multi-currency support
- [ ] Regional customization

---

## Appendix

### Useful Resources

**Documentation:**
- [NestJS Docs](https://docs.nestjs.com/)
- [Next.js Docs](https://nextjs.org/docs)
- [TypeORM Docs](https://typeorm.io/)
- [PostgreSQL Docs](https://www.postgresql.org/docs/)

**Tools:**
- [Swagger Editor](https://editor.swagger.io/)
- [DB Diagram](https://dbdiagram.io/)
- [Postman](https://www.postman.com/)

### Glossary

- **SSR:** Server-Side Rendering
- **SSG:** Static Site Generation
- **ISR:** Incremental Static Regeneration
- **OTP:** One-Time Password
- **JWT:** JSON Web Token
- **RBAC:** Role-Based Access Control
- **CRUD:** Create, Read, Update, Delete
- **DTO:** Data Transfer Object
- **CDN:** Content Delivery Network
- **ORM:** Object-Relational Mapping
- **APM:** Application Performance Monitoring

---

**Last Updated:** 2024-12-03
**Version:** 1.0.0
**Maintained By:** Development Team
