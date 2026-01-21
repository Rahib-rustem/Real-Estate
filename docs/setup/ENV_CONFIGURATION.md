# Environment Configuration Guide

**Last Updated:** January 21, 2026

This document lists all environment variables required to run the Real Estate Platform.

---

## Quick Start (Development)

Create a `.env` file in the project root with these minimal settings:

```env
# Database
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/apartments

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production

# Redis
REDIS_HOST=localhost
REDIS_PORT=6379

# API URLs
API_URL=http://localhost:9002
PUBLIC_URL=http://localhost:9004
FRONTEND_URL=http://localhost:9004

# Development mode - logs to console instead of sending
EMAIL_PROVIDER=log
SMS_PROVIDER=log
```

---

## Full Configuration

### Database

```env
# PostgreSQL connection string
DATABASE_URL=postgresql://user:password@host:5432/database_name
```

### JWT Authentication

```env
# Secret key for JWT token signing (CHANGE THIS IN PRODUCTION!)
JWT_SECRET=your-super-secret-jwt-key-minimum-32-chars

# Token expiration (optional)
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d
```

### Redis (Caching & Sessions)

```env
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=optional_password
```

### URLs

```env
# Backend API URL
API_URL=http://localhost:9002

# Public frontend URL
PUBLIC_URL=http://localhost:9004
FRONTEND_URL=http://localhost:9004

# CORS allowed origins (comma-separated)
CORS_ORIGIN=http://localhost:9004,http://localhost:9000
```

---

## Email Configuration

### Option 1: SendGrid (Recommended)

```env
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@yourdomain.com
```

### Option 2: AWS SES

```env
EMAIL_PROVIDER=ses
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@yourdomain.com
```

### Development Mode (No actual emails)

```env
EMAIL_PROVIDER=log
FROM_EMAIL=noreply@apartments.az
```

---

## SMS/OTP Configuration

### Option 1: Twilio (International)

```env
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=AC...
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+1234567890
```

### Option 2: AWS SNS

```env
SMS_PROVIDER=sns
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=AKIA...
AWS_SECRET_ACCESS_KEY=xxxxxxxxxxxxxxxx
```

### Option 3: Azercell (Azerbaijan)

```env
SMS_PROVIDER=azercell
AZERCELL_API_URL=https://api.azercell.com/sms
AZERCELL_API_KEY=your-api-key
AZERCELL_SENDER=Apartments
```

### Development Mode (No actual SMS)

```env
SMS_PROVIDER=log
```

---

## S3/MinIO Storage

### MinIO (Local Development)

```env
S3_ENDPOINT=http://localhost:9000
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
S3_BUCKET=apartments-media
S3_PUBLIC_URL=http://localhost:9000
```

### AWS S3 (Production)

```env
S3_ENDPOINT=https://s3.amazonaws.com
S3_ACCESS_KEY=AKIA...
S3_SECRET_KEY=xxxxxxxxxxxxxxxx
S3_BUCKET=your-bucket-name
S3_PUBLIC_URL=https://your-bucket-name.s3.amazonaws.com
S3_REGION=us-east-1
```

---

## Payment (Stripe)

```env
STRIPE_SECRET_KEY=sk_test_... or sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

---

## AI/ML Moderation

### OpenAI (Text Moderation - FREE)

```env
OPENAI_API_KEY=sk-...
```

### Sightengine (Image/Video Moderation - FREE tier: 500/month)

```env
SIGHTENGINE_API_USER=your-user-id
SIGHTENGINE_API_SECRET=your-secret-key
```

---

## Complete Production Example

```env
# ===================
# DATABASE
# ===================
DATABASE_URL=postgresql://produser:prodpass@db.example.com:5432/apartments_prod

# ===================
# AUTHENTICATION
# ===================
JWT_SECRET=your-production-secret-key-minimum-32-characters-long
JWT_EXPIRES_IN=7d
JWT_REFRESH_EXPIRES_IN=30d

# ===================
# REDIS
# ===================
REDIS_HOST=redis.example.com
REDIS_PORT=6379
REDIS_PASSWORD=your-redis-password

# ===================
# URLS
# ===================
API_URL=https://api.apartments.az
PUBLIC_URL=https://apartments.az
FRONTEND_URL=https://apartments.az
CORS_ORIGIN=https://apartments.az,https://admin.apartments.az

# ===================
# EMAIL (SendGrid)
# ===================
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=SG.xxxxxxxxxxxxxxxxxxxxxxxx
FROM_EMAIL=noreply@apartments.az

# ===================
# SMS (Twilio)
# ===================
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=xxxxxxxxxxxxxxxx
TWILIO_PHONE_NUMBER=+994501234567

# ===================
# STORAGE (AWS S3)
# ===================
S3_ENDPOINT=https://s3.eu-central-1.amazonaws.com
S3_ACCESS_KEY=AKIA...
S3_SECRET_KEY=xxxxxxxxxxxxxxxx
S3_BUCKET=apartments-media-prod
S3_PUBLIC_URL=https://apartments-media-prod.s3.eu-central-1.amazonaws.com
S3_REGION=eu-central-1

# ===================
# PAYMENTS (Stripe)
# ===================
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...

# ===================
# AI MODERATION
# ===================
OPENAI_API_KEY=sk-...
SIGHTENGINE_API_USER=12345
SIGHTENGINE_API_SECRET=xxxxxxxx
```

---

## Environment Variable Summary

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| DATABASE_URL | Yes | - | PostgreSQL connection string |
| JWT_SECRET | Yes | - | JWT signing secret |
| REDIS_HOST | No | localhost | Redis host |
| REDIS_PORT | No | 6379 | Redis port |
| API_URL | No | http://localhost:9002 | Backend API URL |
| PUBLIC_URL | No | http://localhost:9004 | Frontend URL |
| EMAIL_PROVIDER | No | log | Email provider (sendgrid/ses/log) |
| SMS_PROVIDER | No | log | SMS provider (twilio/sns/azercell/log) |
| STRIPE_SECRET_KEY | No | - | Stripe API key |
| OPENAI_API_KEY | No | - | OpenAI API key |

---

## Checking Configuration

The API will log warnings if critical services are not configured:

```
[WARN] EMAIL_PROVIDER not configured. Email not sent. Set EMAIL_PROVIDER=sendgrid or ses
[WARN] SMS_PROVIDER not configured. SMS not sent. Set SMS_PROVIDER=twilio, sns, or azercell
```

In development, this is expected. For production, ensure all providers are configured.
