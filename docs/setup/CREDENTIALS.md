# Apartments Platform - Credentials Reference

**Last Updated:** 2026-01-01
**Security Level:** Development Only - CHANGE IN PRODUCTION

---

## Database Credentials

### PostgreSQL (Primary - Local)

```
Host: localhost
Port: 5432
Database: apartments_db
Username: apartments
Password: apartments_dev
```

**Connection String:**
```
postgresql://apartments:apartments_dev@localhost:5432/apartments_db
```

**psql Command:**
```bash
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5432
```

### PostgreSQL (Backup - Docker)

```
Host: localhost
Port: 5433
Database: apartments_db
Username: apartments
Password: apartments_dev
```

**Connection String:**
```
postgresql://apartments:apartments_dev@localhost:5433/apartments_db
```

**psql Command:**
```bash
PGPASSWORD=apartments_dev psql -h localhost -U apartments -d apartments_db -p 5433
```

---

## Redis Credentials

```
Host: localhost
Port: 6379
Password: (none)
```

**Connection Command:**
```bash
redis-cli -h localhost -p 6379
```

---

## MinIO (S3-Compatible Storage) Credentials

### API Access

```
Endpoint: http://localhost:9010
Access Key: minioadmin
Secret Key: minioadmin
Bucket: apartments
Region: us-east-1
```

### Web Console Access

```
URL: http://localhost:9011
Username: minioadmin
Password: minioadmin
```

**AWS CLI Configuration:**
```bash
aws configure --profile minio
# AWS Access Key ID: minioadmin
# AWS Secret Access Key: minioadmin
# Default region: us-east-1
# Default output format: json
```

**Using AWS CLI with MinIO:**
```bash
aws --profile minio --endpoint-url=http://localhost:9010 s3 ls s3://apartments/
```

---

## Application Ports

```
API Server:       http://localhost:9002
Admin Panel:      http://localhost:9000
Public Website:   http://localhost:9004

PostgreSQL (Local):  localhost:5432
PostgreSQL (Docker): localhost:5433
Redis:              localhost:6379
MinIO API:          localhost:9010
MinIO Console:      localhost:9011
```

---

## JWT Configuration (Development)

```
Secret: your-super-secret-jwt-key-change-this-in-production
Expires In: 7d
```

⚠️ **WARNING:** Change this in production!

---

## Docker Container Names

```
PostgreSQL: apartments-postgres
Redis:      apartments-redis
MinIO:      apartments-minio
```

**Docker Commands:**
```bash
# View all containers
docker ps --filter "name=apartments"

# View logs
docker logs apartments-postgres
docker logs apartments-redis
docker logs apartments-minio

# Restart containers
docker restart apartments-postgres
docker restart apartments-redis
docker restart apartments-minio
```

---

## Database Management Tools

### pgAdmin 4

```
1. Open pgAdmin 4
2. Right-click "Servers" > Create > Server
3. General Tab:
   Name: Apartments Local
4. Connection Tab:
   Host: localhost
   Port: 5432
   Database: apartments_db
   Username: apartments
   Password: apartments_dev
5. Save
```

### DBeaver

```
1. Database > New Database Connection
2. Select PostgreSQL
3. Main Tab:
   Host: localhost
   Port: 5432
   Database: apartments_db
   Username: apartments
   Password: apartments_dev
4. Test Connection
5. Finish
```

---

## Default Admin User (If Created)

⚠️ Check your database for admin user credentials or create one using:

```bash
# Via API endpoint
curl -X POST http://localhost:9002/api/auth/admin/register \
  -H "Content-Type: application/json" \
  -d '{
    "mobileNumber": "994501234567",
    "password": "SecurePassword123!",
    "firstName": "Admin",
    "lastName": "User"
  }'
```

---

## Environment Files Locations

```
API:        /apps/api/.env
Admin:      /apps/admin/.env
Public:     /apps/public/.env (create if missing)
Database:   /packages/database/.env (if exists)
```

---

## Security Notes for Production

When deploying to production, YOU MUST change:

1. **Database Password**
   - Generate strong password
   - Update in `.env` files
   - Update in `docker-compose.yml`

2. **JWT Secret**
   - Generate cryptographically secure random string
   - Update `JWT_SECRET` in `/apps/api/.env`

3. **MinIO Credentials**
   - Change `MINIO_ROOT_USER` and `MINIO_ROOT_PASSWORD`
   - Update `S3_ACCESS_KEY` and `S3_SECRET_KEY` in API `.env`

4. **Redis**
   - Enable password authentication
   - Update Redis configuration

5. **CORS Origins**
   - Update `CORS_ORIGINS` to include only production domains

---

## Quick Reference Commands

### Start Everything
```bash
# Start Docker services
docker-compose up -d

# Start development servers
npm run dev
```

### Stop Everything
```bash
# Stop development servers
# Press Ctrl+C in terminal running npm run dev

# Stop Docker services
docker-compose down
```

### Restart Everything
```bash
# Stop all
docker-compose down
pkill -9 -f node

# Start all
docker-compose up -d
sleep 10
npm run dev
```

---

**Remember:** These are DEVELOPMENT credentials only. Never use these in production!
