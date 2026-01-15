# Duplicate Listing Rejection Fixes

## Issues Fixed

### 1. **Notifications Not Showing Rejected Listings**
**Problem**: Users were seeing old success notifications for duplicate listings instead of new rejection notifications.

**Fix**: Updated `getListingNotifications` in `apps/public/src/shared/libs/api/index.ts` to:
- Include ALL rejected listings with a `rejectionReason`, regardless of the 30-day filter
- Increased the limit from 50 to 100 to ensure all recent listings are fetched
- Prioritize rejected listings in the sort order (most recent rejected first)

**Code Changes**:
```typescript
// Now includes ALL rejected listings with rejectionReason, regardless of date
const rejectedListings = listings
  .filter((listing: any) => {
    const hasRejectionReason = !!(listing.rejectionReason || listing.rejection_reason);
    const createdAt = new Date(listing.createdAt);
    return listing.status === 'rejected' && (hasRejectionReason || createdAt > thirtyDaysAgo);
  })
```

### 2. **Rejected Listings Not Visible in Admin Moderation Queue**
**Problem**: Rejected listings were not appearing in the admin panel's moderation queue.

**Fix**: Enhanced `getModerationQueue` in `apps/api/src/admin/admin.service.ts` to:
- Use `createQueryBuilder` for more robust filtering
- Add detailed logging to help debug issues
- Ensure rejected listings are correctly ordered (most recent first)

**Code Changes**:
```typescript
// Added detailed logging for rejected listings
if (status === ListingStatus.REJECTED) {
  console.log(
    `   Rejected listings details:`,
    listings.map((l) => ({
      id: l.id,
      title: l.title,
      rejectionReason: l.rejectionReason,
      createdAt: l.createdAt,
    })),
  );
}
```

### 3. **Audit Logs Not Working Properly**
**Problem**: Audit logs were not being created or displayed correctly for rejected listings.

**Fix**: Enhanced `getAuditLogs` in `apps/api/src/admin/admin.service.ts` to:
- Add better error handling and logging
- Parse JSON payloads correctly
- Add console logging to track audit log creation

**Code Changes**:
```typescript
// Added logging and better payload parsing
console.log(
  `✅ getAuditLogs: Found ${auditLogs.length} audit logs for entityType=${entityType || 'ALL'}, entityId=${entityId || 'ALL'}`,
);
```

### 4. **Rejection Reason Not Being Saved**
**Problem**: The `rejectionReason` was not being properly saved to the database.

**Fix**: Enhanced the listing creation flow in `apps/api/src/listings/listings.service.ts` to:
- Add explicit logging when saving rejection reasons
- Verify the rejection reason is saved correctly
- Log the final status and rejection reason

**Code Changes**:
```typescript
// Ensure rejectionReason is saved if listing was rejected
if (listingStatus === ListingStatus.REJECTED && rejectionReason) {
  console.log(`🔴 Saving rejection reason for listing ${savedListing.id}:`, rejectionReason);
  savedListing.rejectionReason = rejectionReason;
  const updatedListing = await this.listingsRepository.save(savedListing);
  console.log(
    `✅ Rejection reason saved. Listing status: ${updatedListing.status}, rejectionReason: ${updatedListing.rejectionReason}`,
  );
}
```

## Testing Instructions

### 1. Test User Notifications
1. Create a listing with specific details (room count, area, address, phone number)
2. Wait for it to be approved/published
3. Create a duplicate listing with the same phone number and similar property details (same room count, area, city, district)
4. Check your notifications in the public app
5. **Expected**: You should see a NEW rejection notification at the top with the rejection reason

### 2. Test Admin Moderation Queue
1. Log in to the admin panel
2. Navigate to "Moderation Queue"
3. Filter by "Rejected" status
4. **Expected**: You should see the rejected duplicate listing with its rejection reason displayed

### 3. Test Audit Logs
1. Log in to the admin panel
2. Navigate to "Audit Logs"
3. Filter by entity type "listing" and the rejected listing's ID
4. **Expected**: You should see a `listing.rejected` entry with:
   - `action`: `listing.rejected`
   - `entityType`: `listing`
   - `entityId`: The rejected listing's ID
   - `payload`: Contains `reason`, `autoRejected: true`, `duplicateDetected: true`, `listingTitle`, `ownerId`, `ownerPhone`

### 4. Check API Logs
When creating a duplicate listing, you should see these log messages in the API console:
```
🔴 Saving rejection reason for listing <id>: <reason>
✅ Rejection reason saved. Listing status: rejected, rejectionReason: <reason>
✅ Rejection notification sent for listing <id>
✅ Audit log created for rejected listing <id>: <auditLogId>
```

## Files Modified

1. `apps/public/src/shared/libs/api/index.ts` - Fixed notification filtering
2. `apps/api/src/admin/admin.service.ts` - Enhanced moderation queue and audit logs
3. `apps/api/src/listings/listings.service.ts` - Enhanced rejection reason saving and logging

## Next Steps

If issues persist after these fixes:
1. Clear browser cache and perform a hard refresh
2. Check API console logs for any errors
3. Verify the database has the correct `rejectionReason` value for rejected listings
4. Check that the notification service is working correctly

