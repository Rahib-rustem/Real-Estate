# Database Documentation

## Overview

The Apartments platform uses PostgreSQL 17 as the primary database with TypeORM as the ORM.

**Database Name**: `apartments_db`
**Database User**: `apartments`
**Port**: `5432`
**Total Tables**: 35+
**Total Migrations**: 56

## Database Schema

### Core Tables

#### customers
User accounts for the platform.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| mobile_number | VARCHAR | Unique mobile number |
| is_verified | BOOLEAN | Phone verification status |
| profile_data | JSONB | User profile (firstName, lastName, email, avatarUrl) |
| user_type | ENUM | 'owner' or 'agent' |
| tier | VARCHAR(20) | User tier: 'new', 'verified', 'premium', 'agent' |
| verified_at | TIMESTAMP | When user was verified |
| listings_count | INTEGER | Total active listings |
| rejected_listings_count | INTEGER | Total rejected listings |
| created_at | TIMESTAMP | Account creation time |
| updated_at | TIMESTAMP | Last update time |

**Indexes:**
- `idx_customers_mobile_number` on `mobile_number`
- `idx_customers_user_type` on `user_type`
- `idx_customers_tier` on `tier`

---

#### listings
Property listings (apartments, houses, land, etc.)

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| owner_id | UUID | FK to customers |
| title | VARCHAR(200) | Listing title |
| description | TEXT | Detailed description |
| property_category | ENUM | 'apartment', 'house', 'land', 'commercial', 'garage' |
| listing_type | ENUM | 'sale', 'rent', 'daily_rent' |
| price | DECIMAL(12,2) | Price in AZN |
| currency | VARCHAR(3) | Default: 'AZN' |
| rooms | INTEGER | Number of rooms |
| area | DECIMAL(8,2) | Area in square meters |
| floor | INTEGER | Floor number |
| total_floors | INTEGER | Total floors in building |
| status | ENUM | 'pending', 'published', 'rejected', 'archived' |
| address_id | UUID | FK to addresses |
| amenities | JSONB | Array of amenities |
| features | JSONB | Additional features |
| owner_type | ENUM | 'owner', 'agent', 'agency' |
| contact_info | JSONB | Contact details |
| published_at | TIMESTAMP | When published |
| expires_at | TIMESTAMP | Expiration time |
| view_count | INTEGER | Number of views |
| auto_validated | BOOLEAN | Auto-validation status |
| validation_score | DECIMAL(3,2) | AI validation score (0.00-1.00) |
| rejection_reason | TEXT | Reason if rejected |
| flagged_for_review | BOOLEAN | Flagged for manual review |
| residential_complex_id | UUID | FK to residential_complexes |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |
| version | INTEGER | Optimistic locking version |

**Indexes:**
- `idx_listings_owner_id` on `owner_id`
- `idx_listings_status_published_at` on `(status, published_at)`
- `idx_listings_status_created_at` on `(status, created_at)`
- `idx_listings_price` on `price`
- `idx_listing_type` on `listing_type`
- `idx_listings_property_category` on `property_category`
- `idx_listings_owner_type` on `owner_type`
- `idx_listings_flagged_for_review` on `flagged_for_review`
- `idx_listings_residential_complex_id` on `residential_complex_id`

---

#### media
Images and videos for listings.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| listing_id | UUID | FK to listings |
| type | ENUM | 'image', 'video', 'panorama' |
| url | VARCHAR | S3/MinIO URL |
| is_primary | BOOLEAN | Primary image flag |
| thumb_url | VARCHAR | Thumbnail URL |
| meta | JSONB | width, height, duration, size, mimeType, originalName |
| image_hash | VARCHAR(64) | Hash for duplicate detection |
| validation_status | VARCHAR(20) | 'pending', 'approved', 'rejected' |
| ai_labels | JSONB | AI-detected labels |
| created_at | TIMESTAMP | Upload time |

**Indexes:**
- `idx_media_listing_id` on `listing_id`
- `idx_media_listing_id_is_primary` on `(listing_id, is_primary)`
- `idx_media_image_hash` on `image_hash`

---

#### addresses
Physical addresses for listings.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| country | VARCHAR(100) | Default: 'Azerbaijan' |
| city_id | UUID | FK to cities |
| district_id | UUID | FK to districts (optional) |
| township_id | UUID | FK to townships (optional) |
| street | VARCHAR(200) | Street name |
| building | VARCHAR(50) | Building number |
| apartment | VARCHAR(20) | Apartment number (optional) |
| zip_code | VARCHAR(20) | Postal code (optional) |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |
| full_address | TEXT | Combined address |

**Indexes:**
- `idx_addresses_country_city` on `(country, city_id)`

---

### Location Tables

#### cities
All cities in Azerbaijan (51 cities).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(100) | City name |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |

**Indexes:**
- `idx_cities_name` on `name`

---

#### districts
City districts (15 districts).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| city_id | UUID | FK to cities |
| name | VARCHAR(100) | District name |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |

**Indexes:**
- `idx_districts_city_id` on `city_id`
- `idx_districts_name` on `name`

---

#### townships
Settlements/townships (159 townships).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| city_id | UUID | FK to cities |
| district_id | UUID | FK to districts (optional) |
| name | VARCHAR(100) | Township name |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |

**Indexes:**
- `idx_townships_city_id` on `city_id`
- `idx_townships_district_id` on `district_id`
- `idx_townships_name` on `name`

---

#### metro_stations
Baku metro stations (24 stations).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(100) | Station name (Azərbaycan) |
| name_en | VARCHAR(100) | Station name (English) |
| name_ru | VARCHAR(100) | Station name (Russian) |
| line | VARCHAR(50) | Metro line |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |

---

#### landmarks
Notable landmarks (99 landmarks).

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(200) | Landmark name |
| type | VARCHAR(50) | Type (university, hospital, mall, etc.) |
| city_id | UUID | FK to cities |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |

---

### Agency Tables

#### agencies
Real estate agencies.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(200) | Agency name |
| description | TEXT | Agency description |
| logo_url | VARCHAR | Logo image URL |
| is_active | BOOLEAN | Active status |
| is_verified | BOOLEAN | Verification status |
| verified_at | TIMESTAMP | Verification time |
| contact_info | JSONB | phone, email, website, address |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

---

#### agency_members
Agency team members.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| agency_id | UUID | FK to agencies |
| customer_id | UUID | FK to customers |
| role | VARCHAR(50) | 'owner', 'manager', 'agent' |
| is_active | BOOLEAN | Active status |
| joined_at | TIMESTAMP | Join date |

**Unique constraint:** `(agency_id, customer_id)`

---

#### agency_join_requests
Join requests from agents to agencies.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| agency_id | UUID | FK to agencies |
| customer_id | UUID | FK to customers |
| status | ENUM | 'pending', 'approved', 'rejected' |
| message | TEXT | Request message |
| response_message | TEXT | Response from agency |
| requested_at | TIMESTAMP | Request time |
| responded_at | TIMESTAMP | Response time |

---

### Residential Complexes

#### residential_complexes
Housing complexes/projects.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(200) | Complex name |
| name_en | VARCHAR(200) | English name |
| name_ru | VARCHAR(200) | Russian name |
| description | TEXT | Description |
| description_en | TEXT | English description |
| description_ru | TEXT | Russian description |
| developer | VARCHAR(200) | Developer name |
| city_id | UUID | FK to cities |
| district_id | UUID | FK to districts |
| address | TEXT | Full address |
| total_buildings | INTEGER | Number of buildings |
| total_units | INTEGER | Total apartments |
| year_built | INTEGER | Construction year |
| amenities | JSONB | Complex amenities |
| images | JSONB | Image URLs array |
| latitude | DECIMAL(10,8) | GPS latitude |
| longitude | DECIMAL(11,8) | GPS longitude |
| status | ENUM | 'active', 'inactive' |
| is_featured | BOOLEAN | Featured status |
| listing_count | INTEGER | Number of listings |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

**Indexes:**
- `idx_residential_complexes_name` on `name`
- `idx_residential_complexes_city` on `city_id`
- `idx_residential_complexes_district` on `district_id`
- `idx_residential_complexes_status` on `status`
- `idx_residential_complexes_listing_count` on `listing_count`
- `idx_residential_complexes_is_featured` on `is_featured`

---

### Promotion Tables

#### promotions
Listing promotions (boost, featured, etc.)

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| listing_id | UUID | FK to listings |
| type | ENUM | 'boost', 'featured', 'urgent' |
| status | ENUM | 'active', 'expired', 'cancelled' |
| price | DECIMAL(10,2) | Promotion price |
| currency | VARCHAR(3) | Currency code |
| starts_at | TIMESTAMP | Start time |
| ends_at | TIMESTAMP | End time |
| created_at | TIMESTAMP | Creation time |

**Indexes:**
- `idx_promotions_listing_id` on `listing_id`
- `idx_promotions_status_dates` on `(status, starts_at, ends_at)`
- `idx_promotions_listing_id_status` on `(listing_id, status)`

---

### Favorites

#### favorites
User saved listings.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_id | UUID | FK to customers |
| listing_id | UUID | FK to listings |
| created_at | TIMESTAMP | When favorited |

**Unique constraint:** `(customer_id, listing_id)`
**Indexes:**
- `idx_favorites_customer_id` on `customer_id`
- `idx_favorites_listing_id` on `listing_id`

---

### Admin Tables

#### admin_users
Admin user accounts.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| mobile_number | VARCHAR | Unique mobile |
| email | VARCHAR | Email (optional) |
| full_name | VARCHAR | Full name |
| is_active | BOOLEAN | Active status |
| created_at | TIMESTAMP | Creation time |

---

#### admins
Admin roles assignment.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| admin_user_id | UUID | FK to admin_users |
| role_id | UUID | FK to roles |

---

#### roles
Admin roles.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(100) | Role name |
| description | TEXT | Description |
| is_super_admin | BOOLEAN | Super admin flag |

---

#### permissions
System permissions.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| name | VARCHAR(100) | Permission name |
| description | TEXT | Description |
| resource | VARCHAR(100) | Resource type |
| action | VARCHAR(50) | Action (create, read, update, delete) |

---

#### role_permissions
Role-permission mapping.

| Column | Type | Description |
|--------|------|-------------|
| role_id | UUID | FK to roles |
| permission_id | UUID | FK to permissions |

---

### User Management

#### user_suspensions
User suspension records.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_id | UUID | FK to customers |
| reason | TEXT | Suspension reason |
| is_active | BOOLEAN | Currently active |
| suspended_by | UUID | FK to admin_users |
| suspended_at | TIMESTAMP | Suspension time |
| expires_at | TIMESTAMP | Expiration time |
| lifted_by | UUID | FK to admin_users (optional) |
| lifted_at | TIMESTAMP | Lift time (optional) |

---

#### user_communications
Communications sent to users.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_id | UUID | FK to customers |
| type | ENUM | 'email', 'sms', 'push' |
| subject | VARCHAR | Subject/title |
| message | TEXT | Message content |
| status | ENUM | 'sent', 'delivered', 'failed' |
| sent_by | UUID | FK to admin_users |
| created_at | TIMESTAMP | Creation time |

---

#### user_activity_logs
User activity tracking.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| customer_id | UUID | FK to customers |
| activity_type | VARCHAR(50) | Activity type |
| description | TEXT | Description |
| metadata | JSONB | Additional data |
| ip_address | VARCHAR(45) | IP address |
| user_agent | TEXT | Browser info |
| created_at | TIMESTAMP | Activity time |

---

### CMS Tables

#### cms_pages
Content management pages.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| slug | VARCHAR(200) | URL slug |
| title | VARCHAR(200) | Page title |
| content | TEXT | HTML content |
| meta_description | TEXT | SEO description |
| meta_keywords | VARCHAR | SEO keywords |
| status | ENUM | 'draft', 'published' |
| is_featured | BOOLEAN | Featured flag |
| author_id | UUID | FK to admin_users |
| view_count | INTEGER | View count |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

---

#### banners
Promotional banners.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| title | VARCHAR(200) | Banner title |
| description | TEXT | Description |
| image_url | VARCHAR | Banner image |
| link_url | VARCHAR | Click destination |
| position | VARCHAR(50) | 'home_hero', 'sidebar', etc. |
| status | ENUM | 'active', 'inactive' |
| starts_at | TIMESTAMP | Start time |
| ends_at | TIMESTAMP | End time |
| click_count | INTEGER | Click count |
| impression_count | INTEGER | Impression count |
| created_by | UUID | FK to admin_users |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

---

#### email_templates
Email templates.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| slug | VARCHAR(100) | Template identifier |
| name | VARCHAR(200) | Template name |
| subject | VARCHAR | Email subject |
| body | TEXT | Email body (HTML) |
| type | VARCHAR(50) | Template type |
| variables | JSONB | Available variables |
| is_active | BOOLEAN | Active status |
| created_by | UUID | FK to admin_users |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

---

#### sms_templates
SMS templates.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| slug | VARCHAR(100) | Template identifier |
| name | VARCHAR(200) | Template name |
| message | TEXT | SMS message |
| variables | JSONB | Available variables |
| is_active | BOOLEAN | Active status |
| created_by | UUID | FK to admin_users |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |

---

### Audit & Support

#### audit_logs
System audit trail.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| actor_type | VARCHAR(50) | 'admin', 'customer' |
| actor_id | UUID | Actor user ID |
| action | VARCHAR(100) | Action performed |
| entity_type | VARCHAR(100) | Affected entity type |
| entity_id | UUID | Affected entity ID |
| changes | JSONB | Before/after values |
| ip_address | VARCHAR(45) | IP address |
| user_agent | TEXT | Browser info |
| created_at | TIMESTAMP | Action time |

---

#### support_tickets
Customer support tickets.

| Column | Type | Description |
|--------|------|-------------|
| id | UUID | Primary key |
| ticket_number | VARCHAR(20) | Unique ticket number |
| customer_id | UUID | FK to customers |
| category_id | UUID | FK to ticket_categories |
| subject | VARCHAR(200) | Subject |
| priority | ENUM | 'low', 'medium', 'high', 'urgent' |
| status | ENUM | 'open', 'in_progress', 'resolved', 'closed' |
| assigned_to | UUID | FK to admin_users (optional) |
| sla_breached | BOOLEAN | SLA breach flag |
| created_at | TIMESTAMP | Creation time |
| updated_at | TIMESTAMP | Last update |
| resolved_at | TIMESTAMP | Resolution time (optional) |

---

## Relationships

### Main Relationships

```
customers (1) ----< (N) listings
listings (1) ----< (N) media
listings (N) ----< (1) addresses
addresses (N) ----< (1) cities
addresses (N) ----< (1) districts
addresses (N) ----< (1) townships
customers (N) ----< (N) favorites >---- (N) listings
agencies (1) ----< (N) agency_members >---- (N) customers
listings (N) ----< (1) residential_complexes
```

## Migrations

All migrations are located in: `/packages/database/src/migrations/`

To run migrations:
```bash
npm run migrate
```

To revert last migration:
```bash
npm run migrate:revert
```

To generate new migration:
```bash
npm run generate -- MigrationName
```

## Seed Data

The following data is seeded via migrations:
- **51 Cities** - All cities in Azerbaijan
- **15 Districts** - Major city districts
- **159 Townships** - Settlements and townships
- **24 Metro Stations** - Baku metro system
- **99 Landmarks** - Notable locations

## Indexes Strategy

- **Primary keys**: All tables use UUID as primary key
- **Foreign keys**: All FK columns are indexed
- **Search columns**: name, mobile_number, email indexed
- **Filter columns**: status, type, category indexed
- **Composite indexes**: (status, created_at), (listing_id, is_primary)

## Performance Considerations

- Use `JSONB` for flexible schema (amenities, features, metadata)
- Implement pagination for large result sets
- Use partial indexes for common queries
- Regular VACUUM and ANALYZE maintenance
- Connection pooling (max 20 connections)

## Backup Strategy

```bash
# Backup database
pg_dump -h localhost -U apartments -d apartments_db > backup.sql

# Restore database
psql -h localhost -U apartments -d apartments_db < backup.sql
```

## Connection String

```
postgresql://apartments:apartments_dev@localhost:5432/apartments_db
```
