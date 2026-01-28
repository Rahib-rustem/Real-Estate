# Apartments Sales Platform

A modern, scalable apartment sales platform with separate public web app, admin panel, and backend API.

## Architecture

- **Public Web App** (`apps/public`): Next.js with TypeScript, SSR/SSG for SEO
- **Admin Panel** (`apps/admin`): React SPA with TypeScript
- **Backend API** (`apps/api`): NestJS with TypeScript
- **Database**: PostgreSQL with migrations
- **Media Storage**: S3-compatible (MinIO/AWS S3)
- **Shared Packages**: Common types and utilities

## Tech Stack

- **Frontend**: Next.js 14, React 18, TypeScript, Tailwind CSS
- **Backend**: NestJS, TypeScript, PostgreSQL, TypeORM
- **Media**: S3-compatible storage, background processing
- **Auth**: Mobile OTP, JWT (Passport.js)
- **DevOps**: Docker, Turborepo (monorepo)

## Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 9
- Docker & Docker Compose

### Quick Setup

1. Install dependencies:
```bash
npm install
```

2. Start infrastructure (PostgreSQL, Redis, MinIO):
```bash
docker-compose up -d
```

**Note:** If MinIO doesn't start automatically after laptop restart, run:
```bash
./scripts/start-minio.sh
```

Or manually:
```bash
docker start apartments-minio
```

3. Run database migrations:
```bash
npm run db:migrate
```

4. Start all services in development:
```bash
npm run dev
```

This will start:
- **Public Web**: http://localhost:9004
- **Admin Panel**: http://localhost:9000
- **Backend API**: http://localhost:9002
- **API Docs**: http://localhost:9002/api/docs

### Port Configuration

| Service | Dev Port | Prod Port |
|---------|----------|-----------|
| Admin Panel | 9000 | 9001 |
| API | 9002 | 9003 |
| Public Web | 9004 | 9005 |
| PostgreSQL | 5433 | - |
| Redis | 6379 | - |
| MinIO | 9010 | - |

### Environment Variables

See `SETUP.md` for detailed environment configuration.

## Project Structure

```
apartments/
├── apps/
│   ├── public/          # Next.js public web app
│   ├── admin/           # React admin panel
│   └── api/             # NestJS backend API
├── packages/
│   ├── shared/          # Shared TypeScript types
│   ├── database/        # Database migrations & schema
│   └── media-worker/    # Background media processing
└── docker-compose.yml   # Local development services
```

## Development

- `npm run dev` - Start all apps in development mode
- `npm run start` - Start all apps in production mode
- `npm run build` - Build all apps
- `npm run lint` - Lint all apps
- `npm run test` - Run tests
- `npm run db:migrate` - Run database migrations
- `npm run db:generate` - Generate migration from entity changes

## Documentation

- **QUICKSTART.md** - Get up and running in 5 minutes
- **SETUP.md** - Detailed setup and configuration guide
- **DOCUMENTATION.md** - Complete technical documentation (architecture, API, database schema, etc.)

## Features

### Current (MVP)
✅ Apartment listing creation
✅ Admin moderation workflow
✅ Mobile OTP authentication
✅ SEO-optimized listing pages
✅ Role-based access control (RBAC)
✅ Audit logging
✅ Responsive UI with Tailwind CSS

### Planned
- Media upload with S3
- Advanced search & filters
- Ad promotion/highlighting
- Payment integration
- User messaging
- Mobile app (React Native)

## License

ISC

