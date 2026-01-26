# Setup Guide - Real Estate Platform

**Complete step-by-step guide for development and production setup**

---

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Development Setup](#development-setup)
3. [Production Setup](#production-setup)
4. [Environment Variables](#environment-variables)
5. [Database Setup](#database-setup)
6. [Infrastructure Services](#infrastructure-services)
7. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Software

- **Node.js** >= 18.x
- **npm** >= 9.x (or yarn/pnpm)
- **Docker** >= 20.x
- **Docker Compose** >= 2.x
- **Git**

### Verify Installation

```bash
node --version  # Should be >= 18
npm --version   # Should be >= 9
docker --version
docker-compose --version
```

---

## Development Setup

### Step 1: Clone Repository

```bash
git clone <repository-url>
cd realestate
```

### Step 2: Install Dependencies

```bash
npm install
```

This installs dependencies for all apps and packages in the monorepo.

### Step 3: Create Environment Files

Create `.env` files for each app. Copy the example files:

```bash
# API Environment
cp apps/api/.env.example apps/api/.env

# Public Web App Environment
cp apps/public/.env.example apps/public/.env.local

# Admin Panel Environment
cp apps/admin/.env.example apps/admin/.env
```

**Important:** 
- Edit each `.env` file and configure the values for your local setup
- **Never commit `.env` files to git** - they contain sensitive information
- The `.env.example` files are templates and are safe to commit

### Step 4: Start Infrastructure Services

Start PostgreSQL, Redis, MinIO, and Elasticsearch using Docker Compose:

```bash
docker-compose up -d
```

This starts:
- **PostgreSQL** on port `5433`
- **Redis** on port `6379`
- **MinIO** (S3-compatible) on ports `9010` (API) and `9011` (Console)
- **Elasticsearch** on port `9200`

Verify services are running:

```bash
docker-compose ps
```

### Step 5: Run Database Migrations

```bash
npm run db:migrate
```

This creates all necessary database tables and indexes.

### Step 6: Start Development Servers

```bash
npm run dev
```

This starts all services in development mode:
- **Admin Panel**: http://localhost:9000
- **Backend API**: http://localhost:9002
- **Public Web**: http://localhost:9004
- **API Docs**: http://localhost:9002/api/docs

### Step 7: Verify Setup

1. **Check API Health**: http://localhost:9002/api/health
2. **Check API Docs**: http://localhost:9002/api/docs
3. **Check Admin Panel**: http://localhost:9000
4. **Check Public Web**: http://localhost:9004

---

## Production Setup

### Step 1: Server Requirements

**Minimum Requirements:**
- CPU: 4 cores
- RAM: 8GB
- Storage: 100GB SSD
- Network: 100Mbps

**Recommended for High Traffic:**
- CPU: 8+ cores
- RAM: 16GB+
- Storage: 500GB+ SSD
- Network: 1Gbps+

### Step 2: Install Dependencies

```bash
# Install Node.js 18+ (using nvm recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18

# Install dependencies
npm ci --production=false
```

### Step 3: Build Applications

```bash
npm run build
```

This builds:
- Admin Panel (React)
- Public Web App (Next.js)
- Backend API (NestJS)

### Step 4: Configure Environment Variables

Create production `.env` files for each app with production values (see [Environment Variables](#environment-variables) section).

**Critical Production Variables:**
- `NODE_ENV=production`
- `JWT_SECRET` (strong, random secret)
- `DATABASE_HOST`, `DATABASE_PASSWORD`
- `CORS_ORIGIN` (comma-separated list of allowed origins)
- `S3_ENDPOINT` or AWS S3 credentials
- `REDIS_HOST`, `REDIS_PASSWORD`
- `CDN_BASE_URL` (if using CDN)

### Step 5: Set Up Infrastructure

#### Option A: Docker Compose (Recommended for Single Server)

```bash
# Update docker-compose.yml with production settings
docker-compose -f docker-compose.prod.yml up -d
```

#### Option B: Managed Services (Recommended for Scale)

- **Database**: AWS RDS, Google Cloud SQL, or Azure Database
- **Redis**: AWS ElastiCache, Redis Cloud, or self-hosted
- **Storage**: AWS S3, Google Cloud Storage, or Azure Blob
- **CDN**: CloudFront, Cloudflare, or Fastly
- **Elasticsearch**: AWS Elasticsearch, Elastic Cloud, or self-hosted

### Step 6: Run Database Migrations

```bash
NODE_ENV=production npm run db:migrate
```

### Step 7: Start Production Servers

#### Using PM2 (Recommended)

```bash
# Install PM2
npm install -g pm2

# Start API
cd apps/api
pm2 start dist/main.js --name "apartments-api" --env production

# Start Public Web (Next.js)
cd ../public
pm2 start npm --name "apartments-public" -- start

# Start Admin Panel (if needed)
cd ../admin
pm2 start npm --name "apartments-admin" -- start
```

#### Using Systemd

Create systemd service files for each application (see examples in `docs/`).

#### Using Docker

```bash
docker-compose -f docker-compose.prod.yml up -d
```

### Step 8: Set Up Reverse Proxy (Nginx)

Example Nginx configuration:

```nginx
# API
server {
    listen 80;
    server_name api.example.com;
    
    location / {
        proxy_pass http://localhost:9002;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Public Web
server {
    listen 80;
    server_name example.com;
    
    location / {
        proxy_pass http://localhost:9004;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}

# Admin Panel
server {
    listen 80;
    server_name admin.example.com;
    
    location / {
        proxy_pass http://localhost:9000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

### Step 9: Set Up SSL/TLS

Use Let's Encrypt with Certbot:

```bash
sudo apt-get install certbot python3-certbot-nginx
sudo certbot --nginx -d example.com -d api.example.com -d admin.example.com
```

### Step 10: Configure Monitoring

- Set up health check monitoring
- Configure log aggregation (ELK, CloudWatch, etc.)
- Set up error tracking (Sentry, Rollbar, etc.)
- Configure uptime monitoring

---

## Environment Variables

### API Environment (`apps/api/.env`)

#### Required Variables

```bash
# Application
NODE_ENV=development
PORT=9002
API_HOST=0.0.0.0
API_URL=http://localhost:9002

# Database
DATABASE_HOST=localhost
DATABASE_PORT=5433
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_db

# JWT Authentication (REQUIRED - must be set)
JWT_SECRET=your-strong-random-secret-key-here
JWT_EXPIRES_IN=15m

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# S3/MinIO Storage
S3_ENDPOINT=http://localhost:9010
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments-media
S3_PUBLIC_URL=http://localhost:9010

# Elasticsearch
ELASTICSEARCH_NODE=http://localhost:9200
ELASTICSEARCH_HOST=localhost
ELASTICSEARCH_PORT=9200
ELASTICSEARCH_USERNAME=
ELASTICSEARCH_PASSWORD=

# CORS (Development)
CORS_ORIGIN_DEV=http://localhost:9000,http://localhost:9001,http://localhost:9004,http://localhost:9005

# Frontend URLs (for media proxy)
ADMIN_URL=http://localhost:9000
PUBLIC_URL=http://localhost:9004
```

#### Optional Variables

```bash
# CDN Configuration
CDN_ENABLED=false
CDN_BASE_URL=
CDN_PATH_PREFIX=

# Redis Sentinel (High Availability)
REDIS_SENTINELS=
REDIS_SENTINEL_MASTER=mymaster

# Database Connection Pool
DB_POOL_SIZE=20
DB_STATEMENT_TIMEOUT=30000
DB_QUERY_TIMEOUT=30000

# Logging
LOG_LEVEL=info

# MinIO Configuration
MINIO_HOST=localhost
MINIO_PORT=9010

# Elasticsearch Configuration
ELASTICSEARCH_ENABLED=true
```

### Public Web App Environment (`apps/public/.env.local`)

```bash
# Application
NODE_ENV=development
NEXT_PUBLIC_BASE_URL=http://localhost:9004
NEXT_PUBLIC_API_URL=http://localhost:9002/api
```

### Admin Panel Environment (`apps/admin/.env`)

```bash
# Application
VITE_API_URL=http://localhost:9002/api
ADMIN_PORT=9000
```

### Production Environment Variables

#### API Production (`apps/api/.env`)

```bash
# Application
NODE_ENV=production
PORT=9003
API_HOST=0.0.0.0
API_URL=https://api.example.com

# Database (Production)
DATABASE_HOST=your-db-host.rds.amazonaws.com
DATABASE_PORT=5432
DATABASE_USER=apartments_prod
DATABASE_PASSWORD=your-strong-db-password
DATABASE_NAME=apartments_prod

# JWT (REQUIRED - use strong random secret)
JWT_SECRET=your-production-jwt-secret-min-32-characters
JWT_EXPIRES_IN=15m

# Redis (Production)
REDIS_HOST=your-redis-host.cache.amazonaws.com
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password
REDIS_DB=0

# Redis Sentinel (High Availability)
REDIS_SENTINELS=sentinel1:26379,sentinel2:26379,sentinel3:26379
REDIS_SENTINEL_MASTER=mymaster

# AWS S3
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY=your-aws-access-key
S3_SECRET_KEY=your-aws-secret-key
S3_BUCKET=apartments-media-prod
S3_PUBLIC_URL=https://s3.amazonaws.com/apartments-media-prod

# CDN (CloudFront)
CDN_ENABLED=true
CDN_BASE_URL=https://d1234567890.cloudfront.net
CDN_PATH_PREFIX=/media

# Elasticsearch (Production)
ELASTICSEARCH_NODE=https://your-es-cluster.es.amazonaws.com
ELASTICSEARCH_HOST=your-es-cluster.es.amazonaws.com
ELASTICSEARCH_PORT=443
ELASTICSEARCH_USERNAME=elastic
ELASTICSEARCH_PASSWORD=your-es-password

# CORS (Production - REQUIRED)
CORS_ORIGIN=https://example.com,https://www.example.com,https://admin.example.com
CORS_METHODS=GET,POST,PUT,PATCH,DELETE,OPTIONS
CORS_ALLOWED_HEADERS=Content-Type,Authorization,Accept-Language,X-Request-ID
CORS_EXPOSED_HEADERS=X-Total-Count,X-Page-Count
CORS_MAX_AGE=86400

# Frontend URLs
ADMIN_URL=https://admin.example.com
ADMIN_URL_PROD=https://admin.example.com
PUBLIC_URL=https://example.com
PUBLIC_URL_PROD=https://www.example.com

# Logging
LOG_LEVEL=info
```

#### Public Web Production (`apps/public/.env.local`)

```bash
NODE_ENV=production
NEXT_PUBLIC_BASE_URL=https://example.com
NEXT_PUBLIC_API_URL=https://api.example.com/api
```

#### Admin Panel Production (`apps/admin/.env`)

```bash
VITE_API_URL=https://api.example.com/api
ADMIN_PORT=9001
```

---

## Database Setup

### Initial Setup

1. **Create Database** (if not using Docker):

```sql
CREATE DATABASE apartments_db;
CREATE USER apartments WITH PASSWORD 'your-password';
GRANT ALL PRIVILEGES ON DATABASE apartments_db TO apartments;
```

2. **Run Migrations**:

```bash
npm run db:migrate
```

### Migration Commands

```bash
# Run all pending migrations
npm run db:migrate

# Generate migration from entity changes
npm run db:generate MigrationName

# Revert last migration
npm run db:revert

# Show migration status
npm run db:show
```

### Database Backup

```bash
# Backup
pg_dump -h localhost -U apartments -d apartments_db > backup.sql

# Restore
psql -h localhost -U apartments -d apartments_db < backup.sql
```

---

## Infrastructure Services

### PostgreSQL

**Development:**
- Host: `localhost`
- Port: `5433`
- User: `apartments`
- Password: `apartments_dev`
- Database: `apartments_db`

**Production:**
- Use managed service (AWS RDS, Google Cloud SQL, Azure Database)
- Enable automated backups
- Configure read replicas for high traffic
- Set up connection pooling

### Redis

**Development:**
- Host: `localhost`
- Port: `6379`
- No password

**Production:**
- Use managed service (AWS ElastiCache, Redis Cloud)
- Enable Redis Sentinel for high availability
- Set strong password
- Configure persistence (AOF)

### MinIO / S3

**Development:**
- Endpoint: `http://localhost:9010`
- Access Key: `minioadmin`
- Secret Key: `minioadmin`
- Bucket: `apartments-media`

**Production:**
- Use AWS S3, Google Cloud Storage, or Azure Blob
- Configure bucket policies
- Enable versioning
- Set up lifecycle policies
- Configure CDN (CloudFront, Cloudflare)

### Elasticsearch

**Development:**
- Node: `http://localhost:9200`
- No authentication

**Production:**
- Use managed service (AWS Elasticsearch, Elastic Cloud)
- Enable authentication
- Configure cluster with multiple nodes
- Set up index templates
- Configure snapshot backups

---

## Troubleshooting

### Common Issues

#### 1. Database Connection Failed

**Error:** `ECONNREFUSED` or `Connection refused`

**Solution:**
- Verify PostgreSQL is running: `docker-compose ps`
- Check `DATABASE_HOST` and `DATABASE_PORT` in `.env`
- Verify credentials match docker-compose.yml

#### 2. Redis Connection Failed

**Error:** `Redis connection failed`

**Solution:**
- Verify Redis is running: `docker-compose ps`
- Check `REDIS_HOST` and `REDIS_PORT` in `.env`
- For Sentinel: Verify `REDIS_SENTINELS` format

#### 3. MinIO/S3 Connection Failed

**Error:** `MinIO/S3 not available`

**Solution:**
- Verify MinIO is running: `docker-compose ps`
- Check `S3_ENDPOINT` in `.env`
- Access MinIO console: http://localhost:9011
- Verify bucket exists

#### 4. Elasticsearch Connection Failed

**Error:** `Elasticsearch connection failed`

**Solution:**
- Verify Elasticsearch is running: `docker-compose ps`
- Check `ELASTICSEARCH_NODE` in `.env`
- Verify Elasticsearch is accessible: `curl http://localhost:9200`

#### 5. CORS Errors

**Error:** `CORS policy blocked`

**Solution:**
- Set `CORS_ORIGIN` in API `.env` file
- Include all frontend URLs (comma-separated)
- For development: Use `CORS_ORIGIN_DEV`
- Restart API server after changes

#### 6. JWT Authentication Failed

**Error:** `JWT_SECRET environment variable is required`

**Solution:**
- Set `JWT_SECRET` in API `.env` file
- Use strong, random secret (min 32 characters)
- Never use default value `'your-secret-key'`
- Restart API server after changes

#### 7. Port Already in Use

**Error:** `EADDRINUSE: address already in use`

**Solution:**
- Find process using port: `lsof -i :9002`
- Kill process: `kill -9 <PID>`
- Or change port in `.env` file

#### 8. Migration Errors

**Error:** `Migration failed`

**Solution:**
- Check database connection
- Verify database user has permissions
- Check migration file syntax
- Review migration logs

---

## Security Checklist

### Before Production Deployment

- [ ] All `.env` files have production values
- [ ] `JWT_SECRET` is strong and unique
- [ ] Database passwords are strong
- [ ] `CORS_ORIGIN` is set (no wildcards in production)
- [ ] SSL/TLS certificates configured
- [ ] Firewall rules configured
- [ ] Database backups enabled
- [ ] Logging and monitoring configured
- [ ] Error tracking configured (Sentry, etc.)
- [ ] Rate limiting configured
- [ ] File upload limits configured
- [ ] CDN configured (if using)
- [ ] Redis password set (if using)
- [ ] Elasticsearch authentication enabled (if using)

---

## Next Steps

After setup:

1. **Create Admin User**: Use admin registration endpoint or database seed
2. **Configure Email/SMS**: Set up Twilio, SendGrid, etc.
3. **Set Up Monitoring**: Configure health checks, alerts
4. **Load Testing**: Test system under load
5. **Backup Strategy**: Configure automated backups
6. **Documentation**: Update API documentation

---

## Support

For issues or questions:
- Check logs: `docker-compose logs -f`
- Review documentation in `docs/` folder
- Check GitHub issues
- Contact development team

---

## Quick Reference

### Development Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Copy environment files
cp apps/api/.env.example apps/api/.env
cp apps/public/.env.example apps/public/.env.local
cp apps/admin/.env.example apps/admin/.env

# 3. Start infrastructure
docker-compose up -d

# 4. Run migrations
npm run db:migrate

# 5. Start dev servers
npm run dev
```

### Production Quick Start

```bash
# 1. Install dependencies
npm ci

# 2. Build applications
npm run build

# 3. Configure production .env files
# Edit apps/api/.env with production values

# 4. Run migrations
NODE_ENV=production npm run db:migrate

# 5. Start with PM2
pm2 start apps/api/dist/main.js --name "apartments-api"
pm2 start apps/public --name "apartments-public" -- start
```

### Environment File Locations

- **API**: `apps/api/.env`
- **Public Web**: `apps/public/.env.local`
- **Admin Panel**: `apps/admin/.env`

### Default Ports

| Service | Development | Production |
|---------|-------------|------------|
| Admin Panel | 9000 | 9001 |
| API | 9002 | 9003 |
| Public Web | 9004 | 9005 |
| PostgreSQL | 5433 | - |
| Redis | 6379 | - |
| MinIO | 9010 | - |
| Elasticsearch | 9200 | - |

---

**Last Updated:** January 26, 2026
