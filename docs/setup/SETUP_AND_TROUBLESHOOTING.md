# Apartments Platform - Setup & Troubleshooting Guide

**Last Updated:** 2026-01-01
**Critical:** Read this document to avoid common setup and database connection issues.

---

## Table of Contents

1. [System Requirements](#system-requirements)
2. [Database Configuration](#database-configuration)
3. [Service Ports](#service-ports)
4. [Environment Files](#environment-files)
5. [Starting the Application](#starting-the-application)
6. [Common Issues & Solutions](#common-issues--solutions)
7. [Database Troubleshooting](#database-troubleshooting)
8. [Performance Optimization](#performance-optimization)

---

## System Requirements

- **Node.js:** >= 18.0.0
- **npm:** >= 9.0.0
- **PostgreSQL:** 15.x (running on port 5432)
- **Redis:** 7.x (running on port 6379)
- **MinIO:** Latest (running on port 9010)
- **Docker:** Latest (for containerized services)

---

## Database Configuration

### ⚠️ CRITICAL: Database Port Configuration

The application uses **TWO database configurations** that must match:

#### 1. API Environment File (`apps/api/.env`)
```env
DATABASE_HOST=localhost
DATABASE_PORT=5432      # ← MUST match your PostgreSQL port
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_db
```

#### 2. API Module TypeORM Configuration (`apps/api/src/app.module.ts`)
```typescript
// Line 35 - CRITICAL: Default fallback port must match your PostgreSQL port
port: parseInt(configService.get('DATABASE_PORT') || '5432'),  // ← Change if using different port
```

### Database Instances

You may have **multiple PostgreSQL instances**:

- **Local PostgreSQL:** Usually on port `5432` (recommended for development)
- **Docker PostgreSQL:** Exposed on port `5433` (backup/testing)

**IMPORTANT:** The API `.env` file and `app.module.ts` default port MUST both point to the SAME database port.

### Verifying Database Connection

Test your PostgreSQL connection:

```bash
# Test local PostgreSQL (port 5432)
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432 -c "SELECT COUNT(*) FROM listings;"

# Test Docker PostgreSQL (port 5433)
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5433 -c "SELECT COUNT(*) FROM listings;"
```

---

## Service Ports

| Service | Port | Description |
|---------|------|-------------|
| **API Server** | 9002 | NestJS backend API |
| **Admin App** | 9000 | Vite-powered admin panel |
| **Public App** | 9004 | Next.js public-facing website |
| **PostgreSQL (Local)** | 5432 | Primary development database |
| **PostgreSQL (Docker)** | 5433 | Docker container database (backup) |
| **Redis** | 6379 | Cache and queue management |
| **MinIO (S3)** | 9010 | S3-compatible object storage |
| **MinIO Console** | 9011 | MinIO web console |

---

## Environment Files

### 1. API Environment (`apps/api/.env`)

```env
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_db

# Redis Configuration
REDIS_HOST=localhost
REDIS_PORT=6379

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# S3/MinIO Configuration
S3_ENDPOINT=http://localhost:9010
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments
S3_REGION=us-east-1

# API Configuration
PORT=9002
NODE_ENV=development

# CORS Origins
CORS_ORIGINS=http://localhost:9000,http://localhost:9001,http://localhost:9004,http://localhost:9005
```

### 2. Admin App Environment (`apps/admin/.env`)

```env
# API Configuration
VITE_API_URL=http://localhost:9002

# Admin Configuration
VITE_APP_NAME=Apartments Admin
```

### 3. Public App Environment (`apps/public/.env`)

Create if doesn't exist:
```env
NEXT_PUBLIC_API_URL=http://localhost:9002
```

---

## Starting the Application

### Prerequisites Checklist

Before starting, ensure:

- [ ] Docker Desktop is running
- [ ] PostgreSQL is running on port 5432 (or your configured port)
- [ ] Redis is running on port 6379
- [ ] MinIO is running on port 9010

### Start Docker Services

```bash
# Start all Docker containers (PostgreSQL, Redis, MinIO)
docker-compose up -d

# Verify containers are running
docker ps --filter "name=apartments"

# Expected output:
# apartments-postgres   Up X minutes (healthy)
# apartments-redis      Up X minutes (healthy)
# apartments-minio      Up X minutes (healthy)
```

### Start Development Environment

From the project root directory:

```bash
# Start all applications (API + Admin + Public)
npm run dev
```

This command will start:
- API server on port 9002
- Admin app on port 9000
- Public app on port 9004

### Verify Services Are Running

```bash
# Check if all ports are listening
lsof -i:9002,9000,9004,5432,6379,9010

# Test API endpoint
curl http://localhost:9002/api/listings?page=1&limit=1

# Access admin panel
open http://localhost:9000

# Access public website
open http://localhost:9004
```

---

## Common Issues & Solutions

### Issue 1: APIs Show "Pending" Status

**Symptoms:**
- All API requests in browser show "pending"
- Requests never complete
- No error messages

**Causes:**
1. API server not running
2. Frontend apps not running
3. Database connection timeout

**Solutions:**

```bash
# 1. Check if API server is running
lsof -i:9002

# If not running, restart it
cd apps/api
npm run dev

# 2. Check if frontend apps are running
lsof -i:9000,9004

# If not running, start them
npm run dev  # From project root

# 3. Check database connection
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432 -c "SELECT 1;"
```

### Issue 2: "Connection Terminated" Database Errors

**Error Message:**
```
Error: Connection terminated due to connection timeout
    at Client._connectionCallback
```

**Causes:**
1. Wrong database port configured
2. Database connection pool exhausted
3. Database not running

**Solutions:**

```bash
# 1. Verify database is running
pg_isready -h localhost -p 5432

# 2. Check API is using correct port
cat apps/api/.env | grep DATABASE_PORT

# 3. Restart API server
pkill -f "nest.*start"
# Wait 5 seconds for Turbo to auto-restart

# 4. If still failing, check app.module.ts default port (line 35)
```

### Issue 3: API Returns 304 (Not Modified)

**Symptoms:**
- API returns 304 status
- Data appears stale or cached
- Changes not reflected

**Cause:**
- Browser caching API responses

**Solution:**

```bash
# Hard refresh browser
# Chrome/Firefox: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

# Clear browser cache entirely
# Or use browser DevTools > Network > Disable cache
```

### Issue 4: MinIO Connection Refused

**Error:**
```
Error: connect ECONNREFUSED ::1:9010
```

**Cause:**
- MinIO container not running

**Solution:**

```bash
# Start MinIO container
docker-compose up -d minio

# Verify MinIO is running
curl http://localhost:9010/minio/health/live

# Check MinIO console
open http://localhost:9011
```

---

## Database Troubleshooting

### Scenario: Multiple Database Instances

If you have both local and Docker PostgreSQL:

1. **Identify which database has your data:**

```bash
# Check local database (port 5432)
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432 -c "SELECT COUNT(*) FROM listings;"

# Check Docker database (port 5433)
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5433 -c "SELECT COUNT(*) FROM listings;"
```

2. **Update API configuration to use the correct database:**

Edit `apps/api/.env`:
```env
DATABASE_PORT=5432  # or 5433, whichever has your data
```

Edit `apps/api/src/app.module.ts` line 35:
```typescript
port: parseInt(configService.get('DATABASE_PORT') || '5432'),  // Match your database port
```

3. **Restart API server:**

```bash
pkill -f "nest.*start"
# Wait for auto-restart, or manually start:
cd apps/api && npm run dev
```

### Migrating Data Between Databases

If you need to copy data from one database to another:

```bash
# Dump from Docker database (5433)
PGPASSWORD=apartments_dev pg_dump -h localhost -U apartments -d apartments_db -p 5433 > backup.sql

# Restore to local database (5432)
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432 < backup.sql
```

---

## Performance Optimization

### Database Connection Pooling

The application configures connection pooling to prevent exhaustion:

**Configuration** (`apps/api/src/app.module.ts`):
```typescript
extra: {
  max: 20,                    // Maximum connections
  min: 2,                     // Minimum connections
  idleTimeoutMillis: 30000,   // Close idle after 30s
  connectionTimeoutMillis: 10000  // Timeout after 10s
}
```

### Monitoring Performance

```bash
# Check active database connections
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432 \
  -c "SELECT COUNT(*) as active, state FROM pg_stat_activity WHERE datname = 'apartments_db' GROUP BY state;"

# Monitor API response times
curl -w "\nTime: %{time_total}s\n" http://localhost:9002/api/listings?page=1&limit=10

# Expected response time: < 0.1s (100ms)
```

### Redis Connection

Verify Redis is working:

```bash
# Test Redis connection
redis-cli -h localhost -p 6379 ping
# Expected: PONG

# Check Redis info
redis-cli -h localhost -p 6379 info
```

---

## Quick Recovery Checklist

If everything breaks, follow these steps in order:

```bash
# 1. Kill all Node processes
pkill -9 -f node

# 2. Restart Docker services
docker-compose down
docker-compose up -d

# 3. Wait for health checks (30 seconds)
sleep 30

# 4. Verify Docker services
docker ps --filter "name=apartments"

# 5. Start development environment
npm run dev

# 6. Wait for startup (30 seconds)
sleep 30

# 7. Verify all services
lsof -i:9002,9000,9004,5432,6379,9010

# 8. Test API
curl http://localhost:9002/api/listings?page=1&limit=1

# 9. Open applications
open http://localhost:9000  # Admin
open http://localhost:9004  # Public
```

---

## Credentials Reference

### Database (PostgreSQL)

- **Host:** localhost
- **Port:** 5432 (local) or 5433 (Docker)
- **Database:** apartments_db
- **Username:** apartments
- **Password:** apartments_dev

### MinIO (S3 Storage)

- **Endpoint:** http://localhost:9010
- **Console:** http://localhost:9011
- **Access Key:** minioadmin
- **Secret Key:** minioadmin
- **Bucket:** apartments

### Redis

- **Host:** localhost
- **Port:** 6379
- **Password:** (none)

---

## Support

If you encounter issues not covered in this guide:

1. Check the API logs in the terminal running `npm run dev`
2. Check browser console for frontend errors
3. Verify all environment variables are set correctly
4. Ensure all services are running on their designated ports

---

**Remember:** Always verify your database port configuration in BOTH `apps/api/.env` AND `apps/api/src/app.module.ts` when switching between database instances!
