# 🚀 API Server Start Guide

## Issue: ECONNREFUSED on Port 9002

The API server is not running, causing all API requests to fail with `ECONNREFUSED`.

## Solution: Start the API Server

### Option 1: Start All Services (Recommended)

From the root directory:
```bash
npm run dev
```

This will start:
- API server on port 9002
- Public app on port 9000 (or configured port)
- Admin app on port 9001 (or configured port)

### Option 2: Start Only API Server

From the root directory:
```bash
cd apps/api
npm run dev
```

Or from root:
```bash
npm run dev --workspace=@apartments/api
```

## Verify API Server is Running

Once started, you should see:
```
🚀 API server running on http://localhost:9002
📚 API docs available at http://localhost:9002/api/docs
```

## Check if Port is Available

If you get "port already in use" error:
```bash
# Kill process on port 9002
lsof -ti:9002 | xargs kill -9

# Then start again
npm run dev
```

## Required Services

The API server needs:
1. **PostgreSQL Database** - Running on port 5433 (default)
2. **Redis** - Running on port 6379 (default) - for BullMQ queues

## Environment Variables

Make sure `.env` file exists with:
- `DATABASE_HOST` or `DB_HOST`
- `DATABASE_PORT` or `DB_PORT` (default: 5433)
- `DATABASE_USER` or `DB_USER`
- `DATABASE_PASSWORD` or `DB_PASSWORD`
- `DATABASE_NAME` or `DB_NAME`
- `REDIS_HOST` (default: localhost)
- `REDIS_PORT` (default: 6379)

## Troubleshooting

1. **Port 9002 in use but not responding:**
   ```bash
   lsof -ti:9002 | xargs kill -9
   npm run dev
   ```

2. **Database connection error:**
   - Check PostgreSQL is running
   - Verify database credentials in `.env`

3. **Redis connection error:**
   - Check Redis is running: `redis-cli ping`
   - Should return `PONG`

4. **CORS errors:**
   - Check `CORS_ORIGIN` in `.env`
   - Default allows: localhost:9000, 9001, 9004, 9005

