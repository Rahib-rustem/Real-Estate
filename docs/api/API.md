# Apartments API Documentation

## Overview

The Apartments API is a RESTful API built with NestJS for managing apartment listings, users, agencies, and related services.

**Base URL**: `http://localhost:9002/api`
**Swagger Documentation**: `http://localhost:9002/api/docs`

## Authentication

Most endpoints require JWT authentication. Include the token in the Authorization header:

```
Authorization: Bearer <your-jwt-token>
```

### Public Endpoints (No Authentication Required)
- `POST /api/auth/send-otp` - Send OTP to mobile number
- `POST /api/auth/verify-otp` - Verify OTP and get JWT token
- `GET /api/listings` - Get public listings
- `GET /api/listings/:id` - Get single listing details
- `GET /api/locations/*` - All location endpoints
- `GET /api/residential-complexes` - Get residential complexes

## API Endpoints

### Authentication

#### Send OTP
```http
POST /api/auth/send-otp
Content-Type: application/json

{
  "mobileNumber": "+994501234567"
}
```

#### Verify OTP
```http
POST /api/auth/verify-otp
Content-Type: application/json

{
  "mobileNumber": "+994501234567",
  "otp": "123456"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "uuid",
    "mobileNumber": "+994501234567",
    "userType": "owner",
    "tier": "new"
  }
}
```

### Listings

#### Get All Listings
```http
GET /api/listings?page=1&limit=20&status=published
```

**Query Parameters:**
- `page` (optional, default: 1) - Page number
- `limit` (optional, default: 20) - Items per page
- `status` (optional) - Filter by status: `published`, `pending`, `rejected`
- `propertyCategory` (optional) - Filter by category: `apartment`, `house`, `land`, `commercial`, `garage`
- `listingType` (optional) - Filter by type: `sale`, `rent`, `daily_rent`
- `cityId` (optional) - Filter by city UUID
- `districtId` (optional) - Filter by district UUID
- `minPrice` (optional) - Minimum price
- `maxPrice` (optional) - Maximum price
- `rooms` (optional) - Number of rooms
- `sort` (optional) - Sort by: `price_asc`, `price_desc`, `date_desc`, `date_asc`

**Response:**
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "3 otaqlı mənzil Nəsimi rayonunda",
      "description": "Tam təmirli, mebelli...",
      "price": 150000,
      "propertyCategory": "apartment",
      "listingType": "sale",
      "rooms": 3,
      "area": 95,
      "floor": 5,
      "totalFloors": 9,
      "status": "published",
      "owner": {
        "id": "uuid",
        "mobileNumber": "+994501234567",
        "tier": "verified"
      },
      "address": {
        "city": { "name": "Bakı" },
        "district": { "name": "Nəsimi" }
      },
      "media": [
        {
          "url": "http://localhost:9010/apartments/...",
          "isPrimary": true
        }
      ],
      "createdAt": "2025-12-30T10:00:00Z"
    }
  ],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

#### Create Listing
```http
POST /api/listings
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "3 otaqlı mənzil",
  "description": "Təmirli, mebelli",
  "price": 150000,
  "propertyCategory": "apartment",
  "listingType": "sale",
  "rooms": 3,
  "area": 95,
  "floor": 5,
  "totalFloors": 9,
  "address": {
    "cityId": "uuid",
    "districtId": "uuid",
    "street": "28 May küçəsi",
    "building": "15"
  },
  "amenities": ["elevator", "parking", "security"]
}
```

#### Update Listing
```http
PATCH /api/listings/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "price": 145000,
  "description": "Updated description"
}
```

#### Delete Listing
```http
DELETE /api/listings/:id
Authorization: Bearer <token>
```

### Locations

#### Get Cities
```http
GET /api/locations/cities
```

**Response:**
```json
[
  {
    "id": "uuid",
    "name": "Bakı",
    "latitude": "40.4093",
    "longitude": "49.8671"
  }
]
```

#### Get Districts by City
```http
GET /api/locations/cities/:cityId/districts
```

#### Get Townships by City
```http
GET /api/locations/cities/:cityId/townships
```

#### Get Metro Stations
```http
GET /api/locations/metro-stations
```

#### Get Landmarks
```http
GET /api/locations/landmarks
```

### Media Upload

#### Get Upload URL
```http
POST /api/media/upload-url
Authorization: Bearer <token>
Content-Type: application/json

{
  "fileName": "apartment.jpg",
  "fileType": "image/jpeg",
  "fileSize": 1024000
}
```

**Response:**
```json
{
  "uploadUrl": "http://localhost:9010/...",
  "mediaId": "uuid",
  "key": "apartments/listings/..."
}
```

#### Complete Upload
```http
POST /api/media/complete
Authorization: Bearer <token>
Content-Type: application/json

{
  "mediaId": "uuid",
  "listingId": "uuid",
  "isPrimary": true
}
```

### Favorites

#### Add to Favorites
```http
POST /api/favorites/:listingId
Authorization: Bearer <token>
```

#### Remove from Favorites
```http
DELETE /api/favorites/:listingId
Authorization: Bearer <token>
```

#### Get My Favorites
```http
GET /api/favorites
Authorization: Bearer <token>
```

### Agencies

#### Get Agencies
```http
GET /api/agencies?page=1&limit=20
```

#### Join Agency
```http
POST /api/agencies/:id/join-request
Authorization: Bearer <token>
```

### Residential Complexes

#### Get Residential Complexes
```http
GET /api/residential-complexes?cityId=uuid
```

#### Get Complex Details
```http
GET /api/residential-complexes/:id
```

#### Get Complex Listings
```http
GET /api/residential-complexes/:id/listings
```

## Admin Endpoints

All admin endpoints require admin authentication with appropriate permissions.

### Moderation

#### Get Moderation Queue
```http
GET /api/admin/moderation-queue?status=pending&page=1&limit=20
Authorization: Bearer <admin-token>
```

#### Approve Listing
```http
POST /api/admin/listings/:id/approve
Authorization: Bearer <admin-token>
```

#### Reject Listing
```http
POST /api/admin/listings/:id/reject
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "reason": "Incomplete information"
}
```

### User Management

#### Get Users
```http
GET /api/admin/public-users?page=1&limit=20
Authorization: Bearer <admin-token>
```

#### Suspend User
```http
POST /api/admin/users/:userId/suspend
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "reason": "Spam listings",
  "duration": 7
}
```

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Validation failed",
  "error": "Bad Request"
}
```

### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "UnauthorizedException"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Listing not found",
  "error": "NotFoundException"
}
```

### 500 Internal Server Error
```json
{
  "statusCode": 500,
  "message": "Internal server error",
  "error": "InternalServerErrorException"
}
```

## Rate Limiting

- **Public endpoints**: 100 requests per 15 minutes per IP
- **Authenticated endpoints**: 300 requests per 15 minutes per user
- **Admin endpoints**: 1000 requests per 15 minutes per admin

## Pagination

All list endpoints support pagination with these query parameters:
- `page` - Page number (default: 1)
- `limit` - Items per page (default: 20, max: 100)

Response includes:
```json
{
  "data": [...],
  "total": 150,
  "page": 1,
  "limit": 20,
  "totalPages": 8
}
```

## Environment Variables

```env
# Server
PORT=9002

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_db

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# S3/MinIO
S3_ENDPOINT=http://localhost:9010
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments
S3_REGION=us-east-1

# JWT
JWT_SECRET=your-secret-key
JWT_EXPIRATION=7d

# OTP
OTP_EXPIRATION=300
```

## Getting Started

1. Install dependencies:
```bash
npm install
```

2. Set up environment variables:
```bash
cp .env.example .env
```

3. Run migrations:
```bash
npm run migrate
```

4. Start the server:
```bash
npm run dev
```

5. Access Swagger docs:
```
http://localhost:9002/api/docs
```
