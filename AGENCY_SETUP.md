# Agency System Setup Guide

This guide contains all commands needed to set up and use the new Agency (Agentlik) system.

## Prerequisites

Make sure Docker services are running:

```bash
docker-compose ps
```

If not running, start them:

```bash
docker-compose up -d
```

## Step-by-Step Setup Commands

### 1. Build Database Package

```bash
cd packages/database
npm run build
cd ../..
```

### 2. Run Database Migration

This creates the `agencies` and `agency_members` tables:

```bash
npm run db:migrate
```

**Expected output:**
```
Migration CreateAgenciesTable1733520000000 has been executed successfully.
```

### 3. Build Shared Package

```bash
cd packages/shared
npm run build
cd ../..
```

### 4. Build API Package

```bash
cd apps/api
npm run build
cd ../..
```

### 5. Start Development Servers

```bash
npm run dev
```

This starts:
- API: http://localhost:9002
- Admin Panel: http://localhost:9000
- Public App: http://localhost:9004

## Verify Migration Success

### Option 1: Check via Docker

```bash
docker-compose exec postgres psql -U apartments -d apartments_db -c "\dt agencies"
docker-compose exec postgres psql -U apartments -d apartments_db -c "\dt agency_members"
```

### Option 2: Direct PostgreSQL Connection

```bash
psql -h localhost -p 5433 -U apartments -d apartments_db
```

Then run:
```sql
\dt agencies
\dt agency_members
SELECT * FROM agencies;
```

## API Endpoints Reference

### Admin Endpoints (Requires Admin Authentication)

**Create Agency:**
```bash
POST http://localhost:9002/api/admin/agencies
Content-Type: application/json
Authorization: Bearer {admin-token}

{
  "name": "Premium Real Estate Agency",
  "description": "Leading real estate agency in Baku",
  "logoUrl": "https://example.com/logo.png",
  "bannerUrl": "https://example.com/banner.png",
  "address": "Baku, Nizami District",
  "workingHours": "Monday-Friday: 9:00-18:00"
}
```

**Get All Agencies:**
```bash
GET http://localhost:9002/api/admin/agencies
Authorization: Bearer {admin-token}
```

**Add Agent User to Agency:**
```bash
POST http://localhost:9002/api/admin/agencies/{agency-id}/members/{customer-id}
Authorization: Bearer {admin-token}
```

**Get Available Agents (not in any agency):**
```bash
GET http://localhost:9002/api/admin/agencies/agents/available
Authorization: Bearer {admin-token}
```

### Public Endpoints (No Authentication)

**Get Agency Details:**
```bash
GET http://localhost:9002/api/agencies/{agency-id}
```

**Get Agency Listings (from all member agents):**
```bash
GET http://localhost:9002/api/agencies/{agency-id}/listings
```

## Workflow: Creating an Agency

1. **Admin creates agency:**
   - Login to admin panel: http://localhost:9000
   - Navigate to "Agencies" section
   - Create new agency with details

2. **Admin adds agent users:**
   - View available agents (users who selected "Mən vasitəçiyəm")
   - Add them to the agency

3. **Agent users create listings:**
   - Agent user creates listing and selects "Mən vasitəçiyəm"
   - If agent belongs to an agency, listing shows agency name/link
   - If agent doesn't belong to agency, listing shows individual agent name

## Troubleshooting

### Migration Fails

If migration fails, check:
```bash
# Check database connection
docker-compose exec postgres psql -U apartments -d apartments_db -c "SELECT version();"

# Check if tables already exist
docker-compose exec postgres psql -U apartments -d apartments_db -c "\dt"

# If needed, revert last migration
cd packages/database
npm run migrate:revert
cd ../..
```

### API Not Recognizing Agency Service

If you get errors about AgenciesService:
1. Stop the dev server (Ctrl+C)
2. Rebuild API:
   ```bash
   cd apps/api
   npm run build
   cd ../..
   ```
3. Restart dev server:
   ```bash
   npm run dev
   ```

### Frontend Not Showing Agency Info

Make sure:
1. API is running on http://localhost:9002
2. Listing owner has `agencyId` in response
3. Frontend code checks for `listing.owner.agencyId`

## Quick Commands Summary

```bash
# Full setup (one-time)
npm run db:migrate
npm run dev

# Check migration status
docker-compose exec postgres psql -U apartments -d apartments_db -c "\dt agencies"

# View agencies in database
docker-compose exec postgres psql -U apartments -d apartments_db -c "SELECT id, name, is_active FROM agencies;"

# View agency members
docker-compose exec postgres psql -U apartments -d apartments_db -c "SELECT * FROM agency_members;"
```

