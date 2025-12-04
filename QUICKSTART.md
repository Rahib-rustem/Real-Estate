# Quick Start Guide

Get the Apartments Sales Platform running in 5 minutes!

## Prerequisites Check

```bash
node --version  # Should be >= 18
docker --version  # Should be installed
npm --version  # Should be >= 9
```

## Setup Steps

### 1. Install Dependencies

```bash
npm install
```

### 2. Start Docker Services

```bash
docker-compose up -d
```

Wait a few seconds for services to start, then verify:

```bash
docker-compose ps
```

All services should show "Up" status (PostgreSQL, Redis, MinIO).

### 3. Run Database Migrations

```bash
npm run db:migrate
```

### 4. Start All Apps

```bash
npm run dev
```

This single command starts all three applications in development mode!

## Access Points

| Application | URL | Description |
|-------------|-----|-------------|
| **Public Web** | http://localhost:9004 | User-facing website |
| **Admin Panel** | http://localhost:9000 | Admin dashboard |
| **API** | http://localhost:9002 | Backend API |
| **API Docs** | http://localhost:9002/api/docs | Swagger documentation |
| **MinIO Console** | http://localhost:9011 | S3 storage console |

Default MinIO credentials: `minioadmin` / `minioadmin`

## Port Reference

| Service | Dev Port | Prod Port |
|---------|----------|-----------|
| Admin Panel | 9000 | 9001 |
| API | 9002 | 9003 |
| Public Web | 9004 | 9005 |
| PostgreSQL | 5433 | - |
| Redis | 6379 | - |
| MinIO | 9010 | - |
| MinIO Console | 9011 | - |

## Test the Platform

### 1. Create a Listing

1. Visit http://localhost:9004
2. Click "Create Ad"
3. Fill in the form:
   - Title: "Spacious 2BR Downtown Apartment"
   - Description: "Beautiful apartment with city views..."
   - Price: 2500
   - Complete address information
4. Click "Create Listing"

The listing is created in DRAFT status and requires admin approval.

### 2. Browse Listings

Visit http://localhost:9004 to see all published listings.

### 3. View API Documentation

Visit http://localhost:9002/api/docs to explore all available endpoints with Swagger UI.

### 4. Admin Panel (Future)

Visit http://localhost:9000 to access the admin moderation queue.

## Common Commands

```bash
# Start all apps
npm run dev

# Start in production mode
npm run start

# Build all apps
npm run build

# Run database migrations
npm run db:migrate

# Generate migration from entity changes
npm run db:generate

# Run individual apps
cd apps/api && npm run dev
cd apps/admin && npm run dev
cd apps/public && npm run dev
```

## What's Working Now

✅ All apps running on new port scheme (9000-9005)
✅ Listing creation from public web
✅ Listing browsing with pagination
✅ Admin moderation API endpoints
✅ Database schema with migrations
✅ Authentication endpoints (OTP flow)
✅ Audit logging
✅ API documentation (Swagger)

## Next Steps

- Read `DOCUMENTATION.md` for complete technical details
- Check `SETUP.md` for advanced configuration
- Explore API at http://localhost:9002/api/docs
- Review database schema in `packages/database/src/entities/`

## Troubleshooting

**Port already in use?**
```bash
# Find process using port
lsof -i :9002
# Kill process
kill -9 <PID>
```

**Database connection failed?**
```bash
# Check Docker containers
docker-compose ps

# View PostgreSQL logs
docker-compose logs postgres

# Restart PostgreSQL
docker-compose restart postgres
```

**Can't access apps?**
- Ensure all Docker services are running
- Check API is responding: http://localhost:9002/api/docs
- Verify environment variables in `apps/api/.env`

**MinIO issues?**
- Visit console: http://localhost:9011
- Login: minioadmin / minioadmin
- Create bucket `apartments` if needed

## Getting Help

For detailed documentation, see:
- **DOCUMENTATION.md** - Complete technical documentation
- **SETUP.md** - Detailed setup guide
- **API Docs** - http://localhost:9002/api/docs

