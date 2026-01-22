# API Improvements - Installation Guide

## Required Package Installation

Run these commands in `apps/api` directory:

```bash
cd apps/api

# Install required packages
npm install @nestjs/throttler sanitize-html winston nest-winston

# Install TypeScript types
npm install --save-dev @types/sanitize-html
```

## Environment Variables

Add to your `.env` or `.env.local`:

```env
# Stripe Webhook (required for production)
STRIPE_WEBHOOK_SECRET=whsec_...  # Get from Stripe Dashboard > Webhooks > Your endpoint > Signing secret

# Logging (optional)
LOG_LEVEL=info  # Options: error, warn, info, debug, verbose
```

## Database Migration

Run the index migration to optimize queries:

```bash
# Option 1: Using psql
psql -U apartments -d apartments_db -f apps/api/src/database/migrations/add-indexes.sql

# Option 2: Using database client
# Copy and paste the SQL from apps/api/src/database/migrations/add-indexes.sql
```

## Stripe Webhook Configuration

1. Go to Stripe Dashboard > Developers > Webhooks
2. Click "Add endpoint"
3. Set endpoint URL: `https://your-domain.com/api/webhooks/stripe`
4. Select events to listen to:
   - `payment_intent.succeeded`
   - `payment_intent.payment_failed`
   - `payment_intent.canceled`
   - `charge.refunded`
5. Copy the "Signing secret" and add to `STRIPE_WEBHOOK_SECRET`

## Testing

### Test Rate Limiting:
```bash
# Try to request OTP more than 3 times in 15 minutes
curl -X POST http://localhost:9002/api/auth/otp/request \
  -H "Content-Type: application/json" \
  -d '{"mobileNumber": "+994501234567"}'
# Should return 429 Too Many Requests after 3 attempts
```

### Test Webhook (Development):
```bash
# Install Stripe CLI
stripe listen --forward-to localhost:9002/api/webhooks/stripe

# Trigger test event
stripe trigger payment_intent.succeeded
```

### Test Health Check:
```bash
curl http://localhost:9002/api/health
curl http://localhost:9002/api/health/ready
curl http://localhost:9002/api/health/live
```

## Verification Checklist

- [ ] Packages installed successfully
- [ ] Environment variables configured
- [ ] Database indexes created
- [ ] Stripe webhook endpoint configured
- [ ] Rate limiting working (test OTP endpoint)
- [ ] Health check endpoints responding
- [ ] Logs showing correlation IDs
- [ ] Input sanitization working (test with HTML in listing description)
