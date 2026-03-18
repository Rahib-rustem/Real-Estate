# apartments.az Platform Documentation

> Real estate platform for Azerbaijan market with advanced listing management, promotion system, and payment gateway integration.

## Platform Overview

apartments.az is a full-featured real estate marketplace built on a modern monorepo architecture. The platform enables users to post property listings (residential and commercial), purchase promotional packages to boost visibility, and manage their real estate portfolios through a comprehensive dashboard.

### Key Features

- **Listing Management**: Create, edit, and manage property listings with rich media support
- **Promotion System**: VIP, Premium, and Highlight promotions to boost listing visibility
- **Package System**: Credit-based balance system for purchasing listings and promotions
- **Payment Integration**: Kapital Bank payment gateway for secure transactions
- **OTP Authentication**: Phone-based authentication with SMS verification
- **Admin Panel**: Comprehensive admin interface for platform management
- **Search & Filters**: Advanced search with PostgreSQL full-text search + optional Elasticsearch
- **Multi-tenant**: Support for individual users, agencies, and residential complexes
- **Notifications**: Email and SMS notifications for all platform events

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                      apartments.az Platform                  │
├─────────────────────────────────────────────────────────────┤
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │   Public     │  │    Admin     │  │   Mobile     │     │
│  │   Next.js    │  │ React + Vite │  │   (Future)   │     │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘     │
│         │                 │                  │              │
│         └─────────────────┴──────────────────┘              │
│                           │                                 │
│                  ┌────────▼────────┐                        │
│                  │   API (NestJS)  │                        │
│                  │   Port 9002/3   │                        │
│                  └────────┬────────┘                        │
│                           │                                 │
│         ┌─────────────────┼─────────────────┐              │
│         │                 │                 │              │
│  ┌──────▼──────┐  ┌──────▼──────┐  ┌──────▼──────┐        │
│  │ PostgreSQL  │  │    Redis    │  │Elasticsearch│        │
│  │   Primary   │  │ Cache/OTP/  │  │  (Optional) │        │
│  │   Database  │  │  Throttle   │  │             │        │
│  └─────────────┘  └─────────────┘  └─────────────┘        │
│                                                              │
│  External Services:                                         │
│  ├─ Kapital Bank (Payment Gateway)                          │
│  ├─ Twilio/Azercell (SMS OTP)                               │
│  ├─ SendGrid/SES (Email)                                    │
│  └─ MinIO (S3-compatible storage)                           │
└─────────────────────────────────────────────────────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Backend** | NestJS 10.x | REST API, business logic, cron jobs |
| **Frontend (Public)** | Next.js 14.x | User-facing marketplace |
| **Frontend (Admin)** | React 18 + Vite | Admin panel |
| **Database** | PostgreSQL 14+ | Primary data store |
| **Cache** | Redis 7.x | Session, OTP, rate limiting |
| **Search** | PostgreSQL tsvector | Full-text search (primary) |
| | Elasticsearch 8.x | Autocomplete, similar listings (optional) |
| **ORM** | TypeORM 0.3.x | Database migrations, entities |
| **Payment** | Kapital Bank API | Payment processing |
| **SMS** | Twilio | OTP verification |
| **Email** | SendGrid/SES | Transactional emails |
| **File Storage** | MinIO (S3) | Image and video storage |
| **Language** | TypeScript | Type-safe development |

## Monorepo Structure

```
realestate/
├── apps/
│   ├── api/                    # NestJS backend (Port 9002 dev / 9003 prod)
│   ├── public/                 # Next.js public frontend (Port 9004 dev / 9005 prod)
│   └── admin/                  # React + Vite admin panel (Port 9000 dev / 9001 prod)
├── packages/
│   ├── database/               # TypeORM entities, migrations
│   └── shared/                 # Shared types, utilities, i18n
├── docs/                       # Documentation (this directory)
├── nginx/                      # Nginx configuration
└── docker-compose.prod.yml     # Production deployment
```

## Documentation Index

### Getting Started

- **[BUSINESS_FLOWS.md](./BUSINESS_FLOWS.md)** - **START HERE.** End-to-end business flows, balances, packages, promotions, trials
- [API_INSTALLATION_GUIDE.md](./API_INSTALLATION_GUIDE.md) - Setup instructions for local development
- [EMAIL_SETUP_GUIDE.md](./EMAIL_SETUP_GUIDE.md) - Email provider configuration

### Operations & Services

- **[Paid Services](./PAID_SERVICES.md)** - External services audit: pricing, hardcoded vs dynamic, recommendations
- **[Reusability & Best Practices Audit](./REUSABILITY_AND_BEST_PRACTICES_AUDIT.md)** - Code reuse, duplicates, libraries, professional approaches

### API Documentation

- [Authentication](./api/AUTH.md) - OTP-based auth, JWT, guards, rate limiting
- [Listings](./api/LISTINGS.md) - Property listing CRUD, search, filtering, geo, expiration
- [Promotions](./api/PROMOTIONS.md) - VIP, Premium, Highlight promotion system, pricing, auto-renewal
- [Packages](./api/PACKAGES.md) - Credit balance system, package tiers, purchase, activation
- [Payments](./api/PAYMENTS.md) - Kapital Bank integration, payment flows, webhooks
- [Business Applications](./api/BUSINESS_APPLICATIONS.md) - Agency/complex applications, entity publish, trial
- [Notifications](./api/NOTIFICATIONS.md) - Email and SMS notification system (23 email types)
- [Media](./api/MEDIA.md) - Image and video upload, transcoding, CDN, moderation
- [Admin API](./api/ADMIN_API.md) - Admin panel endpoints: users, listings, balances, CMS

### Frontend Documentation

#### Public App (Next.js)

- [Homepage](./views/public/HOMEPAGE.md) - Homepage sections, VIP Elanlar, filtered view, map search
- [Listings](./views/public/LISTINGS.md) - Listing detail, create/edit, filtering, cards
- [Cabinet](./views/public/CABINET.md) - User dashboard, my listings, promotions, packages
- [Packages](./views/public/PACKAGES.md) - Package purchase, balance top-up, service balance
- [Agencies](./views/public/AGENCIES.md) - Agency pages, complex pages, profiles, join requests
- [Auth](./views/public/AUTH.md) - Login, register, OTP verification

#### Admin Panel (React + Vite)

- [Admin Panel](./views/admin/ADMIN_PANEL.md) - All admin pages, modules, components

### Database

- [Entities](./database/ENTITIES.md) - 50+ entities, relations, enums, constraints, migrations

## Key Business Rules

### Listing Types

| Type | Azerbaijani | Description |
|------|-------------|-------------|
| SALE | Satılır | Properties for sale |
| RENT | Kirayə | Properties for rent |
| DAILY_RENT | Günlük kirayə | Short-term daily rentals |

### Property Categories

| Category | Azerbaijani | Description |
|----------|-------------|-------------|
| APARTMENT | Mənzil | Residential apartments |
| HOUSE | Ev | Houses and villas |
| LAND | Torpaq | Land plots |
| OFFICE | Ofis | Office spaces |
| GARAGE | Qaraj | Garages and parking |
| COMMERCIAL | Kommersiya | Commercial properties |

### Promotion Types

**IMPORTANT**: Internal enum values differ from user-facing labels:

| Enum Value | Azerbaijani Label | English | Description |
|-----------|-------------------|---------|-------------|
| `HIGHLIGHT` | İrəli çək | Boost | Pushes listing to top of search results |
| `FEATURED` | VIP Elan | VIP | Premium badge, top section placement |
| `TOP_PLACEMENT` | Premium Elan | Premium | Featured section, enhanced visibility |

### Balance System

- **Listing Balance**: Credits for creating new listings (1 credit = 1 listing)
- **Service Balance**: Credits for purchasing promotions (prices vary by promotion type)
- **Top-up Packages**: Pre-paid credit packages (e.g., 10 credits, 50 credits, 100 credits)
- **Transactions**: All balance changes are logged with pessimistic locking

### Financial Operations

- All balance operations use **pessimistic locking** (`FOR UPDATE`) to prevent race conditions
- Transactions are atomic - either all operations succeed or all are rolled back
- Insufficient balance checks happen before deducting credits
- All financial changes are logged in `BalanceTransaction` entity

## Environment Configuration

### Development

```bash
# Database
DATABASE_URL=postgresql://user:pass@localhost:5432/realestate
REDIS_URL=redis://localhost:6379

# Payment (Mock)
PAYMENT_PROVIDER=mock

# SMS (Log)
SMS_PROVIDER=log

# Email (Log)
EMAIL_PROVIDER=log

# Ports
API_PORT=9002
PUBLIC_PORT=9004
ADMIN_PORT=9000
```

### Production

```bash
# Database
DATABASE_URL=postgresql://user:pass@prod-host:5432/realestate
REDIS_URL=redis://prod-redis:6379

# Payment (Kapital Bank)
PAYMENT_PROVIDER=kapitalbank
KAPITALBANK_BASE_URL=https://api.kapitalbank.az
KAPITALBANK_USERNAME=your_username
KAPITALBANK_PASSWORD=your_password

# SMS (Twilio)
SMS_PROVIDER=twilio
TWILIO_ACCOUNT_SID=your_sid
TWILIO_AUTH_TOKEN=your_token
TWILIO_PHONE_NUMBER=+994xxxxxxxxx

# Email (SendGrid)
EMAIL_PROVIDER=sendgrid
SENDGRID_API_KEY=your_key

# Storage (MinIO/S3)
MINIO_ENDPOINT=minio:9000
MINIO_ACCESS_KEY=your_key
MINIO_SECRET_KEY=your_secret

# Monitoring
SENTRY_DSN=https://your-sentry-dsn

# Ports
API_PORT=9003
PUBLIC_PORT=9005
ADMIN_PORT=9001
```

## Key Design Patterns

### Provider Pattern

All external services (payment, SMS, email) use abstract provider interfaces:

```typescript
// Payment providers
interface PaymentProvider {
  initiatePayment(order: Order): Promise<PaymentResponse>;
  verifyPayment(transactionId: string): Promise<PaymentStatus>;
}

// Implementations: KapitalBankProvider, MockPaymentProvider
```

### Pessimistic Locking

All financial operations use pessimistic write locks:

```typescript
const user = await queryRunner.manager.findOne(User, {
  where: { id: userId },
  lock: { mode: 'pessimistic_write' },
});
```

### Dynamic Imports

Optional dependencies are imported dynamically to avoid requiring them in development:

```typescript
// Only load Stripe if provider is set to 'stripe'
if (process.env.PAYMENT_PROVIDER === 'stripe') {
  const Stripe = await import('stripe');
}
```

### Migration Safety

All migrations use `IF NOT EXISTS`/`IF EXISTS` for idempotency:

```sql
ALTER TABLE listings
ADD COLUMN IF NOT EXISTS tsvector_data tsvector;
```

## Security Features

- **OTP Authentication**: Phone number verification with SMS codes
- **JWT Tokens**: Access and refresh token system
- **Rate Limiting**: Redis-based throttling on sensitive endpoints
- **Input Validation**: Class-validator DTOs on all endpoints
- **SQL Injection**: TypeORM parameterized queries
- **XSS Protection**: HTML sanitization on user inputs
- **CORS**: Configured for production domains only
- **Helmet**: Security headers enabled

## Quick Links

### Repository Structure
- [Apps Directory](../apps/) - Frontend and backend applications
- [Packages Directory](../packages/) - Shared libraries
- [Docker Configuration](../docker-compose.prod.yml) - Production deployment

### External Resources
- [NestJS Documentation](https://docs.nestjs.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [TypeORM Documentation](https://typeorm.io/)
- [Kapital Bank API](https://developer.kapitalbank.az/) (requires access)

## Contributing

When contributing to the platform:

1. Follow the established patterns (providers, pessimistic locking, etc.)
2. Write migrations with `IF NOT EXISTS` guards
3. Add Azerbaijani translations for user-facing strings
4. Test payment flows with mock provider before production
5. Update relevant documentation when adding features

## Support

For questions or issues:
- Technical documentation: See individual doc files in this directory
- Business logic: Refer to [BUSINESS_FLOWS.md](./BUSINESS_FLOWS.md)
- Setup issues: Check [API_INSTALLATION_GUIDE.md](./API_INSTALLATION_GUIDE.md)

---

**Last Updated**: February 2026
**Platform Version**: 1.0.0
**Language**: Azerbaijani (primary), English (secondary)
