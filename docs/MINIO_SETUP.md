# MinIO Setup Guide

## Problem

If you see this error:
```
Error: connect ECONNREFUSED ::1:9010
Error: connect ECONNREFUSED 127.0.0.1:9010
```

This means MinIO (S3-compatible storage) is not running. The API needs MinIO for media file storage.

## Quick Fix

### Option 1: Start MinIO with Docker Compose (Recommended)

```bash
# Start all services (PostgreSQL, Redis, MinIO)
docker-compose up -d

# Or start only MinIO
docker-compose up -d minio
```

### Option 2: Start Docker Desktop First

1. **macOS**: Open Docker Desktop application
2. **Wait** for Docker to start (whale icon in menu bar)
3. **Then** run: `docker-compose up -d minio`

### Option 3: Verify MinIO is Running

```bash
# Check if MinIO container is running
docker ps | grep minio

# Check if port 9010 is accessible
curl http://localhost:9010/minio/health/live
```

## MinIO Access

Once MinIO is running:

- **API Endpoint**: http://localhost:9010
- **Web Console**: http://localhost:9011
- **Username**: `minioadmin`
- **Password**: `minioadmin`
- **Bucket**: `apartments-media` (created automatically)

## Troubleshooting

### Docker is not running

**macOS:**
```bash
# Check if Docker Desktop is installed
which docker

# Start Docker Desktop manually from Applications
open -a Docker
```

**Linux:**
```bash
# Start Docker service
sudo systemctl start docker
```

### Port 9010 already in use

```bash
# Find what's using port 9010
lsof -i :9010

# Kill the process or change MinIO port in docker-compose.yml
```

### MinIO container keeps stopping

```bash
# Check MinIO logs
docker logs apartments-minio

# Restart MinIO
docker-compose restart minio
```

## Development Without MinIO

The API will start even if MinIO is not running, but:
- ⚠️ Media uploads will fail
- ⚠️ Image processing will fail
- ✅ Other API endpoints will work
- ✅ Database operations will work

**Note**: The API now handles MinIO connection errors gracefully and will log warnings instead of crashing.

## Production

For production, use:
- **AWS S3** (set `S3_ENDPOINT` to AWS endpoint)
- **DigitalOcean Spaces**
- **Cloudflare R2**
- Or any S3-compatible storage

Update environment variables:
```env
S3_ENDPOINT=https://your-s3-endpoint.com
S3_ACCESS_KEY=your-access-key
S3_SECRET_KEY=your-secret-key
S3_BUCKET=your-bucket-name
```

