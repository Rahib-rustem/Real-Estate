# Setup Guide

This guide will help you set up the Apartments Sales Platform for local development.

## Prerequisites

- Node.js >= 18
- Docker & Docker Compose
- npm >= 9

## Initial Setup

### 1. Install Dependencies

```bash
npm install
```

This will install dependencies for all workspaces (public app, admin panel, API, and shared packages).

### 2. Start Docker Services

Start PostgreSQL, Redis, and MinIO (S3-compatible storage):

```bash
docker-compose up -d
```

This will start:
- PostgreSQL on port 5433
- Redis on port 6379
- MinIO on ports 9010 (API) and 9011 (Console)

You can access MinIO console at http://localhost:9011 (username: `minioadmin`, password: `minioadmin`)

### 3. Configure Environment Variables

Create `.env` files for each app:

#### Backend API (`apps/api/.env`)

```env
# Database Configuration
DATABASE_HOST=localhost
DATABASE_PORT=5433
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

#### Public App (`apps/public/.env.local`)

```env
NEXT_PUBLIC_API_URL=http://localhost:9002/api
```

#### Admin Panel (`apps/admin/.env`)

```env
VITE_API_URL=http://localhost:9002/api
```

### 4. Run Database Migrations

```bash
npm run db:migrate
```

This will create all necessary database tables.

### 5. Start Development Servers

From the root directory:

```bash
npm run dev
```

This will start all apps in development mode:
- **Public web app**: http://localhost:9004
- **Admin panel**: http://localhost:9000
- **Backend API**: http://localhost:9002
- **API Documentation**: http://localhost:9002/api/docs

## Port Configuration

| Service | Dev Port | Prod Port |
|---------|----------|-----------|
| Admin Panel | 9000 | 9001 |
| API | 9002 | 9003 |
| Public Web | 9004 | 9005 |
| PostgreSQL | 5433 | - |
| Redis | 6379 | - |
| MinIO | 9010 | - |
| MinIO Console | 9011 | - |

## Project Structure

```
apartments/
├── apps/
│   ├── public/          # Next.js public web app
│   ├── admin/           # React admin panel
│   └── api/             # NestJS backend API
├── packages/
│   ├── shared/          # Shared TypeScript types
│   ├── database/       # Database entities and migrations
│   └── media-worker/    # Background media processing (future)
├── docker-compose.yml   # Local development services
└── package.json         # Root workspace configuration
```

## Development Workflow

### Running Individual Apps

You can also run apps individually:

```bash
# Public app
cd apps/public && npm run dev

# Admin panel
cd apps/admin && npm run dev

# Backend API
cd apps/api && npm run dev
```

### Database Migrations

```bash
# Run migrations
npm run db:migrate

# Generate new migration
cd packages/database && npm run generate -- -n MigrationName
```

### Building for Production

```bash
npm run build
```

## Testing the Setup

### 1. Test API

Visit http://localhost:9002/api/docs to see the Swagger documentation.

### 2. Create a Listing via UI

1. Visit http://localhost:9004
2. Click "Create Ad"
3. Fill in the form with apartment details
4. Submit to create a listing (saved as DRAFT)

### 3. Browse Listings

Visit http://localhost:9004 to see all published listings.

### 4. Test API Endpoints (Optional)

Use the Swagger UI at http://localhost:9002/api/docs to test all available endpoints:
- GET /api/listings - Get all listings
- POST /api/listings - Create listing (requires auth)
- GET /api/listings/:id - Get listing by ID
- POST /api/auth/otp/request - Request OTP
- POST /api/auth/otp/verify - Verify OTP

## Troubleshooting

### Database Connection Issues

- Ensure Docker containers are running: `docker-compose ps`
- Check database credentials in `.env` files
- Verify PostgreSQL is accessible: `docker-compose logs postgres`

### Port Conflicts

If ports are already in use, you can change them:
- Public app: Edit `apps/public/package.json` scripts (`-p 9004`)
- Admin panel: Edit `apps/admin/package.json` scripts (`--port 9000`)
- API: Change `PORT` in `apps/api/.env`

Find process using port:
```bash
lsof -i :9002
kill -9 <PID>
```

### MinIO/S3 Issues

- Access MinIO console at http://localhost:9011
- Login: minioadmin / minioadmin
- Create bucket `apartments` if it doesn't exist
- Verify S3 credentials in API `.env`
- Check S3_ENDPOINT is `http://localhost:9010`

## What's Working Now

✅ Project structure and monorepo setup (Turborepo)
✅ Database schema with TypeORM migrations
✅ Authentication endpoints (OTP flow) - API only
✅ Listing CRUD operations
✅ Admin moderation workflow
✅ Public listing pages (Next.js SSR)
✅ Create ad page with form
✅ API documentation (Swagger)
✅ All apps running on unified port scheme (9000-9005)

## Next Steps

- Implement media upload with S3 presigned URLs
- Add authentication UI for public app
- Complete admin panel moderation UI
- Add search and filtering
- Implement promotion/highlighting system
- Set up payment integration
- Add user profiles and messaging
- Deploy to production

## Production Deployment

When ready for production:

1. Set up production database (managed PostgreSQL)
2. Configure production S3 (AWS S3, DigitalOcean Spaces, etc.)
3. Set up Redis (managed Redis service)
4. Configure environment variables for production
5. Set up CI/CD pipeline
6. Deploy using Docker or your preferred platform

