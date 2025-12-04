# Apartment Sales Platform - Complete Workflow

## Overview

This document describes the complete end-to-end workflow of the apartment sales platform, from listing creation to publication.

---

## Complete User Journey

### 1. User Creates an Apartment Listing

**Public App** (http://localhost:9004)

1. User visits the public website
2. Clicks "Create Ad" button on homepage
3. Fills in the listing form:
   - Title
   - Description
   - Monthly price
   - Complete address (country, region, city, street, postal code)
4. Submits the form

**What Happens:**
- Listing is created in the database with `status: DRAFT`
- Listing is automatically submitted for review (`status: PENDING`)
- User sees success message: "Listing created and submitted for review!"
- User is redirected to homepage

**API Calls:**
```
POST /api/listings          → Creates listing (DRAFT)
POST /api/listings/:id/submit → Submits for approval (PENDING)
```

---

### 2. Admin Reviews the Listing

**Admin Panel** (http://localhost:9000)

1. Admin opens the admin panel
2. Navigates to "Moderation Queue" (default view)
3. Sees all pending listings with status badges
4. Reviews listing details:
   - Title
   - Description
   - Price
   - Location
   - Owner information
   - Creation date

**Actions Available:**
- **Approve:** Changes status to `PUBLISHED` and sets `publishedAt` timestamp
- **Reject:** Changes status to `REJECTED` with reason

5. Admin clicks "Approve" button
6. Confirms approval in dialog
7. Listing is approved and published

**What Happens:**
- Listing status changes from `PENDING` → `PUBLISHED`
- `publishedAt` timestamp is set to current time
- Audit log is created recording the approval action
- Listing immediately becomes visible on public website

**API Calls:**
```
GET /api/admin/moderation-queue → Fetch pending listings
POST /api/admin/listings/:id/approve → Approve listing
```

---

### 3. Approved Listing Appears Publicly

**Public App** (http://localhost:9004)

1. Homepage automatically shows all `PUBLISHED` listings
2. Listings display:
   - Title
   - Price
   - Location (city, country)
   - Primary image (if available)

**User Actions:**
- Browse all listings on homepage
- Use search and filters (future feature)
- Click on any listing card

---

### 4. View Listing Details

**Public App** (http://localhost:9004/listings/:id)

1. User clicks on a listing card
2. Detail page shows:
   - Full title and description
   - Monthly price
   - Complete address
   - Primary image (large view)
   - Additional images (gallery)
   - "Back to Listings" button

3. User can:
   - View all listing information
   - See image gallery
   - Return to browse more listings

**API Calls:**
```
GET /api/listings/:id → Fetch listing details
```

---

## Listing Status Flow

```
┌─────────────────────────────────────────────────────────────┐
│                    LISTING STATUS FLOW                       │
└─────────────────────────────────────────────────────────────┘

User Creates Listing
         │
         ▼
    ┌─────────┐
    │  DRAFT  │  → Listing created in database
    └─────────┘
         │
         │ (Auto-submit for approval)
         ▼
   ┌──────────┐
   │ PENDING  │  → Visible in Admin Moderation Queue
   └──────────┘
         │
         ├─────────────┬─────────────┐
         │             │             │
    (Approve)      (Reject)     (Wait)
         │             │             │
         ▼             ▼             ▼
  ┌───────────┐  ┌──────────┐  ┌─────────┐
  │ PUBLISHED │  │ REJECTED │  │ PENDING │
  └───────────┘  └──────────┘  └─────────┘
         │
         │
   Visible on
   Public Site
```

---

## System Architecture

```
┌──────────────────────────────────────────────────────────────┐
│                     PUBLIC WEB APP                            │
│                  (Next.js - Port 9004)                        │
│                                                               │
│  • Homepage with listings                                    │
│  • Create Ad form                                            │
│  • Listing detail pages                                      │
│  • SEO-optimized (SSR)                                       │
└──────────────────────────────────────────────────────────────┘
                           │
                           │ HTTP/REST
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                      BACKEND API                              │
│                  (NestJS - Port 9002)                         │
│                                                               │
│  • /api/listings (GET, POST, PUT, DELETE)                   │
│  • /api/listings/:id/submit                                 │
│  • /api/admin/moderation-queue                              │
│  • /api/admin/listings/:id/approve                          │
│  • /api/admin/listings/:id/reject                           │
│  • /api/admin/audit-logs                                    │
│                                                               │
│  Database: PostgreSQL (Port 5433)                           │
│  Cache: Redis (Port 6379)                                   │
│  Storage: MinIO S3 (Port 9010)                              │
└──────────────────────────────────────────────────────────────┘
                           │
                           │ HTTP/REST
                           ▼
┌──────────────────────────────────────────────────────────────┐
│                      ADMIN PANEL                              │
│                   (React - Port 9000)                         │
│                                                               │
│  • Moderation Queue                                          │
│  • Approve/Reject actions                                    │
│  • Audit Logs                                                │
│  • Filter by status                                          │
└──────────────────────────────────────────────────────────────┘
```

---

## Key Features Implemented

### Public App
✅ Homepage with listing grid
✅ "Create Ad" functionality
✅ Listing detail pages with back navigation
✅ Responsive design (Tailwind CSS)
✅ SEO optimization (meta tags, Open Graph)
✅ Server-side rendering (Next.js)

### Admin Panel
✅ Moderation queue with filtering
✅ Approve/Reject actions with confirmation
✅ Status badges (color-coded)
✅ Listing details display
✅ Loading states and error handling
✅ Responsive grid layout

### Backend API
✅ RESTful API endpoints
✅ Listing CRUD operations
✅ Automatic status management
✅ Admin moderation endpoints
✅ Audit logging
✅ Swagger documentation
✅ Authentication structure (JWT ready)

---

## Database Schema

### Core Tables

**listings**
- `id` (UUID)
- `owner_id` (UUID)
- `title` (VARCHAR)
- `description` (TEXT)
- `price` (DECIMAL)
- `address_id` (UUID)
- `status` (ENUM: draft, pending, approved, rejected, published, expired, archived)
- `published_at` (TIMESTAMP)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

**addresses**
- `id` (UUID)
- `listing_id` (UUID)
- `country` (VARCHAR)
- `region` (VARCHAR)
- `city` (VARCHAR)
- `street` (VARCHAR)
- `postal_code` (VARCHAR)
- `lat` (DECIMAL)
- `lng` (DECIMAL)

**audit_logs**
- `id` (UUID)
- `actor_id` (UUID)
- `action` (VARCHAR)
- `entity_type` (VARCHAR)
- `entity_id` (UUID)
- `payload` (JSONB)
- `timestamp` (TIMESTAMP)

---

## Testing the Complete Workflow

### 1. Start All Services

```bash
# From project root
npm run dev
```

This starts:
- Public App: http://localhost:9004
- Admin Panel: http://localhost:9000
- API: http://localhost:9002
- API Docs: http://localhost:9002/api/docs

### 2. Create a Listing

1. Open http://localhost:9004
2. Click "Create Ad"
3. Fill in:
   - Title: "Beautiful 2BR Downtown Apartment"
   - Description: "Spacious apartment with modern amenities..."
   - Price: 2500
   - Address: Complete address details
4. Click "Create Listing"
5. See success message
6. Return to homepage

### 3. Review in Admin Panel

1. Open http://localhost:9000
2. See the pending listing in Moderation Queue
3. Review all details
4. Click "Approve"
5. Confirm approval
6. Listing disappears from PENDING queue

### 4. View Published Listing

1. Return to http://localhost:9004
2. See the approved listing on homepage
3. Click on the listing
4. View full details
5. Click "Back to Listings"

---

## API Endpoints Reference

### Public Endpoints

**GET /api/listings**
- Query params: `page`, `limit`, `status`, `city`, `minPrice`, `maxPrice`
- Returns: Paginated list of PUBLISHED listings
- No authentication required

**GET /api/listings/:id**
- Returns: Single listing details
- No authentication required

**POST /api/listings**
- Body: `CreateListingDto` (title, description, price, address)
- Returns: Created listing (DRAFT status)
- Authentication: Required

**POST /api/listings/:id/submit**
- Changes status: DRAFT → PENDING
- Authentication: Required (owner only)

### Admin Endpoints

**GET /admin/moderation-queue**
- Query params: `status` (optional)
- Returns: List of listings for moderation
- Default: Only PENDING listings
- Authentication: Required (admin)

**POST /admin/listings/:id/approve**
- Body: `{ comment?: string }`
- Changes status: PENDING → PUBLISHED
- Sets `publishedAt` timestamp
- Creates audit log
- Authentication: Required (admin with approver permission)

**POST /admin/listings/:id/reject**
- Body: `{ reason: string }`
- Changes status: PENDING → REJECTED
- Creates audit log
- Authentication: Required (admin with approver permission)

**GET /admin/audit-logs**
- Query params: `entityType`, `entityId`, `limit`
- Returns: Audit log entries
- Authentication: Required (admin)

---

## Future Enhancements

### Phase 2
- [ ] Media upload (images, videos)
- [ ] User authentication UI
- [ ] Search and advanced filters
- [ ] User profiles
- [ ] Email notifications

### Phase 3
- [ ] Ad promotion/highlighting
- [ ] Payment integration
- [ ] Analytics dashboard
- [ ] Messaging between users
- [ ] Favorites/saved listings

### Phase 4
- [ ] Map view with geolocation
- [ ] Mobile app (React Native)
- [ ] Multi-language support
- [ ] Advanced admin permissions
- [ ] Reporting and analytics

---

## Troubleshooting

### Listing not appearing on homepage
- Check listing status (must be PUBLISHED)
- Check API response: `GET /api/listings`
- Verify database: `SELECT * FROM listings WHERE status = 'published'`

### Cannot approve listing
- Check admin authentication
- Verify listing is in PENDING status
- Check API logs for errors

### Admin panel not loading listings
- Verify API is running: http://localhost:9002/api/docs
- Check browser console for errors
- Verify CORS settings in API

---

## Running the Platform

### Development Mode

```bash
# Install dependencies
npm install

# Start infrastructure (PostgreSQL, Redis, MinIO)
docker-compose up -d

# Run migrations
npm run db:migrate

# Start all apps
npm run dev
```

### Production Mode

```bash
# Build all apps
npm run build

# Start all apps in production
npm run start
```

---

## Summary

The apartment sales platform provides a complete workflow:

1. **Users** create apartment listings through an intuitive form
2. **Listings** are automatically submitted for admin review
3. **Admins** review and approve/reject listings in a dedicated panel
4. **Approved listings** are immediately published and visible to everyone
5. **Users** can browse and view detailed information about listings

The system is built with modern technologies (Next.js, NestJS, PostgreSQL) and follows best practices for scalability, security, and user experience.
