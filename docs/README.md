# apartments.az — Documentation Index

> Complete platform documentation. Single source of truth for all systems.

**Last Updated:** February 2026

---

## Core Documentation

| Doc | Description |
|-----|-------------|
| [BUSINESS_FLOWS.md](./BUSINESS_FLOWS.md) | **Start here.** All business logic: balances, packages, promotions, trials, applications |

## API Documentation

| Doc | Covers |
|-----|--------|
| [api/AUTH.md](./api/AUTH.md) | Authentication, OTP, JWT, guards, rate limiting |
| [api/LISTINGS.md](./api/LISTINGS.md) | Listing CRUD, filtering, search, geo, expiration |
| [api/PROMOTIONS.md](./api/PROMOTIONS.md) | Promotion types, pricing, payment, auto-renewal |
| [api/PACKAGES.md](./api/PACKAGES.md) | Package tiers, purchase, activation, balances |
| [api/BUSINESS_APPLICATIONS.md](./api/BUSINESS_APPLICATIONS.md) | Agency/complex applications, entity publish, trial |
| [api/PAYMENTS.md](./api/PAYMENTS.md) | Payment gateway (Kapital Bank), webhooks, callbacks |
| [api/MEDIA.md](./api/MEDIA.md) | Media upload, video transcoding, CDN, moderation |
| [api/NOTIFICATIONS.md](./api/NOTIFICATIONS.md) | 23 email types, SMS OTP, in-app notifications |
| [api/ADMIN_API.md](./api/ADMIN_API.md) | All admin endpoints: users, listings, balances, CMS |

## Frontend Documentation

### Public App (Next.js)

| Doc | Covers |
|-----|--------|
| [views/public/HOMEPAGE.md](./views/public/HOMEPAGE.md) | Homepage sections, VIP Elanlar, filtered view, map search |
| [views/public/LISTINGS.md](./views/public/LISTINGS.md) | Listing detail, create/edit, filtering, cards |
| [views/public/CABINET.md](./views/public/CABINET.md) | User dashboard, my listings, promotions, packages |
| [views/public/PACKAGES.md](./views/public/PACKAGES.md) | Package purchase, balance top-up, service balance |
| [views/public/AGENCIES.md](./views/public/AGENCIES.md) | Agency pages, complex pages, profiles, join requests |
| [views/public/AUTH.md](./views/public/AUTH.md) | Login, register, OTP verification |

### Admin Panel (React + Vite)

| Doc | Covers |
|-----|--------|
| [views/admin/ADMIN_PANEL.md](./views/admin/ADMIN_PANEL.md) | All admin pages, modules, components |

## Database

| Doc | Covers |
|-----|--------|
| [database/ENTITIES.md](./database/ENTITIES.md) | 50+ entities, relations, enums, constraints, migrations |

## Setup Guides

| Doc | Covers |
|-----|--------|
| [API_INSTALLATION_GUIDE.md](./API_INSTALLATION_GUIDE.md) | API setup, environment variables, running locally |
| [EMAIL_SETUP_GUIDE.md](./EMAIL_SETUP_GUIDE.md) | SendGrid / AWS SES email configuration |

## TODO System

See **[TODO/README.md](../TODO/README.md)** for all tasks organized by domain and priority.

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| **API** | NestJS (TypeScript), port 9002 dev / 9003 prod |
| **Public App** | Next.js 14 (TypeScript), port 9004 dev / 9005 prod |
| **Admin Panel** | React 18 + Vite (TypeScript), port 9000 dev / 9001 prod |
| **Database** | PostgreSQL + TypeORM |
| **Cache** | Redis (cache-manager-redis-yet) |
| **Search** | PostgreSQL tsvector + GIN index, optional Elasticsearch |
| **Payment** | Kapital Bank REST API (prod), Mock (dev) |
| **SMS** | Twilio (prod), console log (dev) |
| **Email** | SendGrid or AWS SES (prod), console log (dev) |
| **Storage** | MinIO (S3-compatible) |
| **Error Tracking** | Sentry |

## Monorepo Structure

```
apps/
├── api/          ← NestJS backend
├── public/       ← Next.js public frontend
└── admin/        ← React + Vite admin panel
packages/
├── database/     ← TypeORM entities, migrations
└── shared/       ← Shared types, enums, i18n
```
