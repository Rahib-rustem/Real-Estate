# MinIO Image Loading Fix

## Problem
Old images load but new listing images don't load. This is typically caused by:
1. **Port mismatch** - MinIO runs on port 9010, but API might be configured for 9000
2. **Missing CORS configuration** - Browser blocks cross-origin requests
3. **Missing bucket policy** - Bucket doesn't allow public read access
4. **Incorrect public URL** - Generated URLs point to wrong endpoint

## Quick Fix

### Step 1: Check Environment Variables

Make sure your `apps/api/.env` has:
```env
S3_ENDPOINT=http://localhost:9010
S3_PUBLIC_URL=http://localhost:9010
S3_BUCKET=apartments-media
S3_ACCESS_KEY=minioadmin
S3_SECRET_KEY=minioadmin
```

**Important**: Port should be **9010** (not 9000), because Docker exposes MinIO on port 9010.

### Step 2: Configure MinIO Bucket

Run the configuration script:
```bash
./scripts/configure-minio.sh
```

Or manually configure via MinIO Console:

1. **Start MinIO** (if not running):
   ```bash
   docker-compose up -d minio
   ```

2. **Open MinIO Console**: http://localhost:9011
   - Username: `minioadmin`
   - Password: `minioadmin`

3. **Configure Bucket**:
   - Select bucket `apartments-media`
   - Go to **Access Rules** → **Anonymous**
   - Enable **Download** access
   - Go to **Access Rules** → **CORS**
   - Add CORS rule:
     - **Allowed Origins**: `*`
     - **Allowed Methods**: `GET`, `HEAD`, `PUT`, `POST`, `DELETE`
     - **Allowed Headers**: `*`
     - **Max Age**: `3000`

### Step 3: Verify MinIO is Running

```bash
# Check if MinIO container is running
docker ps | grep minio

# Check if port 9010 is accessible
curl http://localhost:9010/minio/health/live
```

### Step 4: Test Image Access

1. **Check if bucket exists**:
   ```bash
   curl http://localhost:9010/apartments-media/
   ```

2. **Test direct image URL** (replace with actual image path):
   ```bash
   curl -I http://localhost:9010/apartments-media/listings/[listingId]/[mediaId].jpg
   ```

3. **Check API logs** when loading images:
   ```bash
   # In API logs, you should see:
   # [MediaService] Fetching media [mediaId]
   # [MediaService] Using S3 key: listings/[listingId]/[mediaId].jpg
   # [MediaService] ✅ Successfully fetched from S3
   ```

## After MinIO Restart

If images stopped loading after restarting MinIO:

1. **Restart the API** – The API may have cached a connection or be using a stale S3 client:
   ```bash
   # If using Docker
   docker-compose restart api

   # If running locally
   # Stop and restart the API process
   ```

2. **Check MinIO is ready** – MinIO can take a few seconds to become ready after restart:
   ```bash
   curl http://localhost:9010/minio/health/live
   # Wait for 200 OK before using the API
   ```

3. **Verify bucket exists** – MinIO data is in a volume; the bucket should persist. If using a fresh MinIO instance, run the configure script:
   ```bash
   ./scripts/configure-minio.sh
   ```

4. **Check API logs** – Look for S3/MinIO connection errors:
   ```bash
   docker logs -f apartments-api 2>&1 | grep -E "MediaService|S3|MinIO|ECONNREFUSED"
   ```

## Common Issues

### Issue 1: Port Mismatch
**Symptom**: API can't connect to MinIO
**Fix**: Set `S3_ENDPOINT=http://localhost:9010` (not 9000)

### Issue 2: CORS Error in Browser
**Symptom**: Browser console shows CORS error
**Fix**: Configure CORS in MinIO console (see Step 2)

### Issue 3: 403 Forbidden
**Symptom**: Images return 403 Forbidden
**Fix**: Enable anonymous download access in MinIO console

### Issue 4: Images Load via API Proxy but Not Directly
**Symptom**: Images work at `/api/v1/media/[id]` but not at direct MinIO URLs
**Fix**: 
- Check `S3_PUBLIC_URL` is set correctly
- Verify bucket policy allows public read
- Check CORS configuration

## Debugging

### Check API Logs
```bash
# Watch API logs for media requests
docker logs -f apartments-api 2>&1 | grep -i media
```

### Check MinIO Logs
```bash
docker logs apartments-minio
```

### Test Direct S3 Access
```bash
# List objects in bucket
mc ls local/apartments-media/listings/

# Check bucket policy
mc anonymous get local/apartments-media
```

### Check Database URLs
```sql
-- Check what URLs are stored in database
SELECT id, url, "listingId" FROM media ORDER BY "createdAt" DESC LIMIT 10;
```

URLs should be in format: `http://localhost:9010/apartments-media/listings/[listingId]/[mediaId].jpg`

If URLs are `s3://` format, they need to be converted to HTTP URLs in `completeUpload`.

## Production

For production, use:
- **AWS S3**: Set `S3_ENDPOINT` to AWS endpoint
- **Cloudflare R2**: Set `S3_ENDPOINT` to R2 endpoint
- **DigitalOcean Spaces**: Set `S3_ENDPOINT` to Spaces endpoint

Make sure to:
1. Configure CORS on your S3-compatible service
2. Set bucket policy for public read (or use presigned URLs)
3. Update `S3_PUBLIC_URL` to your CDN/public endpoint if using one
