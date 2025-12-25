# DEVELOPMENT SETUP GUIDE
## Complete Configuration for Local Development

**Last Updated:** 2025-12-25

---

## TABLE OF CONTENTS
1. [Prerequisites](#prerequisites)
2. [Database Setup (PostgreSQL)](#database-setup-postgresql)
3. [Redis Setup](#redis-setup)
4. [MinIO / S3 Setup](#minio--s3-setup)
5. [Email Configuration](#email-configuration)
6. [SMS Configuration](#sms-configuration)
7. [Docker Setup](#docker-setup)
8. [Environment Variables](#environment-variables)
9. [Running the Application](#running-the-application)
10. [Troubleshooting](#troubleshooting)

---

## PREREQUISITES

### Required Software

```bash
# Node.js (v18 or higher)
node --version  # Should be v18.x or higher

# npm (v9 or higher)
npm --version

# PostgreSQL (v14 or higher)
psql --version

# Redis (v7 or higher)
redis-server --version

# Docker (optional but recommended)
docker --version
docker-compose --version
```

### Install Node.js

```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 18
nvm use 18
```

---

## DATABASE SETUP (PostgreSQL)

### Option 1: Using Docker (Recommended)

```bash
# Start PostgreSQL with Docker
docker run --name apartments-postgres \
  -e POSTGRES_PASSWORD=apartments_dev \
  -e POSTGRES_USER=apartments \
  -e POSTGRES_DB=apartments_dev \
  -p 5432:5432 \
  -d postgres:14

# Verify it's running
docker ps | grep apartments-postgres
```

### Option 2: Install Locally (Mac)

```bash
# Install PostgreSQL
brew install postgresql@14

# Start PostgreSQL
brew services start postgresql@14

# Create database and user
psql postgres
```

```sql
-- In psql console:
CREATE DATABASE apartments_dev;
CREATE USER apartments WITH PASSWORD 'apartments_dev';
GRANT ALL PRIVILEGES ON DATABASE apartments_dev TO apartments;

-- Exit psql
\q
```

### Option 3: Install Locally (Ubuntu/Debian)

```bash
# Install PostgreSQL
sudo apt update
sudo apt install postgresql postgresql-contrib

# Start PostgreSQL
sudo systemctl start postgresql
sudo systemctl enable postgresql

# Create database
sudo -u postgres psql

-- In psql:
CREATE DATABASE apartments_dev;
CREATE USER apartments WITH PASSWORD 'apartments_dev';
GRANT ALL PRIVILEGES ON DATABASE apartments_dev TO apartments;
\q
```

### Verify Connection

```bash
# Test connection
PGPASSWORD=apartments_dev psql -U apartments -h localhost -d apartments_dev

# Should connect successfully
# Type \q to exit
```

---

## REDIS SETUP

### Option 1: Using Docker (Recommended)

```bash
# Start Redis with Docker
docker run --name apartments-redis \
  -p 6379:6379 \
  -d redis:7-alpine

# Verify it's running
docker ps | grep apartments-redis
```

### Option 2: Install Locally (Mac)

```bash
# Install Redis
brew install redis

# Start Redis
brew services start redis

# Verify
redis-cli ping
# Should return: PONG
```

### Option 3: Install Locally (Ubuntu/Debian)

```bash
# Install Redis
sudo apt update
sudo apt install redis-server

# Start Redis
sudo systemctl start redis-server
sudo systemctl enable redis-server

# Verify
redis-cli ping
# Should return: PONG
```

---

## MINIO / S3 SETUP

### Option 1: MinIO (Local Development - Recommended)

```bash
# Start MinIO with Docker
docker run --name apartments-minio \
  -p 9000:9000 \
  -p 9001:9001 \
  -e "MINIO_ROOT_USER=minioadmin" \
  -e "MINIO_ROOT_PASSWORD=minioadmin" \
  -d quay.io/minio/minio server /data --console-address ":9001"

# Access MinIO Console
# Open browser: http://localhost:9001
# Login: minioadmin / minioadmin
```

**Create Bucket:**
1. Go to http://localhost:9001
2. Login with minioadmin/minioadmin
3. Click "Buckets" → "Create Bucket"
4. Name: `apartments-media`
5. Click "Create"
6. Go to bucket settings → Access Policy → Set to "Public"

### Option 2: AWS S3 (Production)

```bash
# Install AWS CLI
brew install awscli  # Mac
# OR
sudo apt install awscli  # Ubuntu

# Configure AWS
aws configure
# Enter:
# AWS Access Key ID: [your-key]
# AWS Secret Access Key: [your-secret]
# Default region: us-east-1
# Default output format: json

# Create S3 bucket
aws s3 mb s3://apartments-media-production

# Set bucket policy (public read)
aws s3api put-bucket-policy --bucket apartments-media-production --policy file://bucket-policy.json
```

**bucket-policy.json:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadGetObject",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::apartments-media-production/*"
    }
  ]
}
```

---

## EMAIL CONFIGURATION

### Option 1: Gmail (Development)

**Setup:**
1. Go to Google Account Settings
2. Enable 2-Factor Authentication
3. Generate App Password:
   - Go to: https://myaccount.google.com/apppasswords
   - Select "Mail" and "Other (Custom name)"
   - Generate password
   - Copy the 16-character password

**Environment Variables:**
```bash
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password  # 16-character app password
EMAIL_FROM=your-email@gmail.com
```

### Option 2: SendGrid (Production Recommended)

**Setup:**
1. Sign up: https://sendgrid.com
2. Create API Key:
   - Go to Settings → API Keys
   - Create API Key with "Full Access"
   - Copy the key

**Environment Variables:**
```bash
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxx
EMAIL_FROM=noreply@yourdomain.com
```

### Option 3: AWS SES (Production)

**Setup:**
```bash
# Verify domain in AWS SES
aws ses verify-domain-identity --domain yourdomain.com

# Verify email address
aws ses verify-email-identity --email-address noreply@yourdomain.com
```

**Environment Variables:**
```bash
EMAIL_PROVIDER=aws-ses
AWS_SES_REGION=us-east-1
AWS_SES_ACCESS_KEY=your-access-key
AWS_SES_SECRET_KEY=your-secret-key
EMAIL_FROM=noreply@yourdomain.com
```

---

## SMS CONFIGURATION

### Option 1: Twilio (Recommended)

**Setup:**
1. Sign up: https://www.twilio.com
2. Get credentials from console:
   - Account SID
   - Auth Token
   - Phone Number

**Environment Variables:**
```bash
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890
```

### Option 2: AWS SNS

**Setup:**
```bash
# Configure AWS CLI (if not already done)
aws configure

# Create SNS topic
aws sns create-topic --name apartments-sms
```

**Environment Variables:**
```bash
SMS_PROVIDER=aws-sns
AWS_SNS_REGION=us-east-1
AWS_SNS_ACCESS_KEY=your-access-key
AWS_SNS_SECRET_KEY=your-secret-key
```

### Option 3: Local SMS Service (Azerbaijan)

For Azerbaijan-specific SMS providers, you'll need to:
1. Contact local SMS provider (e.g., AzInTelecom)
2. Get API credentials
3. Implement custom SMS service

**Environment Variables:**
```bash
SMS_PROVIDER=custom
SMS_API_URL=https://sms.provider.az/api
SMS_API_KEY=your-api-key
SMS_SENDER_NAME=Apartments
```

---

## DOCKER SETUP

### Using Docker Compose (All Services)

**Create `docker-compose.dev.yml`:**

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:14
    container_name: apartments-postgres
    environment:
      POSTGRES_USER: apartments
      POSTGRES_PASSWORD: apartments_dev
      POSTGRES_DB: apartments_dev
    ports:
      - "5432:5432"
    volumes:
      - postgres-data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    container_name: apartments-redis
    ports:
      - "6379:6379"
    restart: unless-stopped

  minio:
    image: quay.io/minio/minio
    container_name: apartments-minio
    environment:
      MINIO_ROOT_USER: minioadmin
      MINIO_ROOT_PASSWORD: minioadmin
    ports:
      - "9000:9000"
      - "9001:9001"
    volumes:
      - minio-data:/data
    command: server /data --console-address ":9001"
    restart: unless-stopped

volumes:
  postgres-data:
  minio-data:
```

**Start all services:**
```bash
# Start all services
docker-compose -f docker-compose.dev.yml up -d

# Check status
docker-compose -f docker-compose.dev.yml ps

# View logs
docker-compose -f docker-compose.dev.yml logs -f

# Stop all services
docker-compose -f docker-compose.dev.yml down
```

---

## ENVIRONMENT VARIABLES

### API (.env file location: `apps/api/.env`)

```bash
# Database
DATABASE_HOST=localhost
DATABASE_PORT=5432
DATABASE_USER=apartments
DATABASE_PASSWORD=apartments_dev
DATABASE_NAME=apartments_dev

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# MinIO / S3
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments-media
S3_PUBLIC_URL=http://localhost:9000

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Email (Choose one)
# Gmail:
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_SECURE=false
EMAIL_USER=your-email@gmail.com
EMAIL_PASS=your-app-password
EMAIL_FROM=your-email@gmail.com

# OR SendGrid:
# EMAIL_PROVIDER=sendgrid
# SENDGRID_API_KEY=SG.xxxxxxxx
# EMAIL_FROM=noreply@yourdomain.com

# SMS (Choose one)
# Twilio:
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxx
TWILIO_AUTH_TOKEN=your-auth-token
TWILIO_PHONE_NUMBER=+1234567890

# Payment (Stripe)
STRIPE_SECRET_KEY=sk_test_xxxxxxxx
STRIPE_WEBHOOK_SECRET=whsec_xxxxxxxx

# App
PORT=9003
NODE_ENV=development
```

### Frontend (.env.local file location: `apps/public/.env.local`)

```bash
# API URL
NEXT_PUBLIC_API_URL=http://localhost:9003

# Google Maps (for location features)
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your-google-maps-key

# Analytics (optional)
NEXT_PUBLIC_GA_ID=G-XXXXXXXXXX
```

---

## RUNNING THE APPLICATION

### 1. Install Dependencies

```bash
# From project root
cd /Users/rahib/Desktop/generals/realestate

# Install all dependencies
npm install

# This will install dependencies for:
# - Root workspace
# - apps/api
# - apps/public
# - packages/shared
# - packages/database
```

### 2. Run Database Migrations

```bash
# Go to API directory
cd apps/api

# Run migrations
npm run migration:run

# OR manually with psql
PGPASSWORD=apartments_dev psql -U apartments -h localhost -d apartments_dev < path/to/migration.sql
```

### 3. Start Development Servers

**Option 1: Run All Services (Recommended)**

```bash
# From project root
npm run dev

# This starts:
# - API server (http://localhost:9003)
# - Frontend (http://localhost:9004)
```

**Option 2: Run Services Separately**

```bash
# Terminal 1: Start API
cd apps/api
npm run dev
# API running on http://localhost:9003

# Terminal 2: Start Frontend
cd apps/public
npm run dev
# Frontend running on http://localhost:9004
```

### 4. Verify Everything is Running

```bash
# Check API
curl http://localhost:9003/health
# Should return: {"status":"ok"}

# Check Frontend
# Open browser: http://localhost:9004
# Should see the homepage

# Check PostgreSQL
PGPASSWORD=apartments_dev psql -U apartments -h localhost -d apartments_dev -c "SELECT version();"

# Check Redis
redis-cli ping
# Should return: PONG

# Check MinIO
# Open browser: http://localhost:9001
# Login: minioadmin / minioadmin
```

---

## TROUBLESHOOTING

### PostgreSQL Connection Issues

**Error:** `FATAL: password authentication failed`

```bash
# Solution 1: Reset password
sudo -u postgres psql
ALTER USER apartments WITH PASSWORD 'apartments_dev';
\q

# Solution 2: Check pg_hba.conf
sudo nano /etc/postgresql/14/main/pg_hba.conf
# Change "peer" to "md5" for local connections
sudo systemctl restart postgresql
```

**Error:** `Port 5432 already in use`

```bash
# Find process using port 5432
lsof -i :5432
# OR
sudo netstat -tulpn | grep 5432

# Kill the process
kill -9 <PID>

# OR change port in .env
DATABASE_PORT=5433
```

### Redis Connection Issues

**Error:** `Could not connect to Redis at localhost:6379`

```bash
# Check if Redis is running
redis-cli ping

# If not running, start it
# Mac:
brew services start redis

# Linux:
sudo systemctl start redis-server

# Check Redis logs
# Mac:
tail -f /usr/local/var/log/redis.log

# Linux:
sudo journalctl -u redis-server -f
```

### MinIO Connection Issues

**Error:** `Access Denied`

```bash
# Solution: Check bucket policy
# 1. Open MinIO Console: http://localhost:9001
# 2. Go to Buckets → apartments-media → Access Policy
# 3. Set to "Public" or custom policy
```

**Error:** `Bucket does not exist`

```bash
# Create bucket via mc CLI
brew install minio/stable/mc  # Mac
mc alias set local http://localhost:9000 minioadmin minioadmin
mc mb local/apartments-media
mc policy set public local/apartments-media
```

### Email Not Sending

**Gmail App Password Issues:**

```bash
# 1. Enable 2FA on Google Account
# 2. Generate App Password:
#    https://myaccount.google.com/apppasswords
# 3. Use the 16-character password in .env
```

**SendGrid Issues:**

```bash
# Verify API key
curl -X POST https://api.sendgrid.com/v3/mail/send \
  -H "Authorization: Bearer YOUR_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "personalizations":[{"to":[{"email":"test@example.com"}]}],
    "from":{"email":"noreply@yourdomain.com"},
    "subject":"Test",
    "content":[{"type":"text/plain","value":"Test email"}]
  }'
```

### Port Already in Use

```bash
# Find and kill process on port 9003 (API)
lsof -ti:9003 | xargs kill -9

# Find and kill process on port 9004 (Frontend)
lsof -ti:9004 | xargs kill -9
```

### NPM Install Fails

```bash
# Clear cache
npm cache clean --force

# Delete node_modules
rm -rf node_modules package-lock.json
rm -rf apps/*/node_modules
rm -rf packages/*/node_modules

# Reinstall
npm install
```

---

## QUICK START CHECKLIST

- [ ] Node.js v18+ installed
- [ ] PostgreSQL running on port 5432
- [ ] Redis running on port 6379
- [ ] MinIO running on port 9000
- [ ] Database created: `apartments_dev`
- [ ] MinIO bucket created: `apartments-media`
- [ ] `.env` files created in apps/api and apps/public
- [ ] Dependencies installed: `npm install`
- [ ] Database migrated
- [ ] API running on http://localhost:9003
- [ ] Frontend running on http://localhost:9004

---

## NEXT STEPS

1. Review `PROMOTION_IMPLEMENTATION_GUIDE.md` for promotion feature
2. Review `SEO_OPTIMIZATION_GUIDE.md` for SEO setup
3. Start development!

**Need help?** Create an issue or contact the team.
