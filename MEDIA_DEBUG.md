# Media Not Found Error - Debug Guide

## Issue
When accessing `http://localhost:9002/api/media/{mediaId}`, you get:
```json
{
  "message": "Media not found"
}
```

## Root Cause
The media record with that ID doesn't exist in the database.

## Possible Causes

1. **Upload Flow Interrupted**
   - The image upload flow was interrupted before `completeMediaUpload` was called
   - The media record was created by `generateUploadUrl` but never saved after upload

2. **Database Connection Issue**
   - Media records weren't saved due to database connection problems
   - Transaction rollback occurred

3. **Media ID Mismatch**
   - The media ID in the listing response doesn't match what's in the database

## How to Debug

1. **Check API Server Logs**
   - Look for console.error messages about media lookup
   - Check for database connection errors

2. **Verify Database**
   - Check if media records exist in the `media` table
   - Query: `SELECT * FROM media WHERE id = '5c79678f-59c2-40db-a91c-29c9484f2b8f';`

3. **Check Upload Flow**
   - Verify that `completeMediaUpload` was called after upload
   - Check browser console for upload errors

## Solution

The media proxy endpoint has been updated with:
- Better error logging
- Improved URL extraction logic
- Fallback key reconstruction from media ID

If media records are missing, you may need to:
1. Re-upload the images for that listing
2. Or manually create the media records in the database

