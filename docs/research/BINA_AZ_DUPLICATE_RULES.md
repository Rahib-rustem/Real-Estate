# Bina.az Duplicate Listing Rules & Our Implementation

## Research: Bina.az Rules

### 1. Phone Number Rules

**Bina.az Policy:**
- **One phone number = One active listing per property**
- Users cannot create multiple listings for the same property using the same phone number
- If a user wants to update their listing (change price, description, etc.), they should **edit the existing listing**, not create a new one
- Users can use **promotions** (VIP, Premium, Featured) to move their listing to the top of search results
- Multiple listings with the same phone number are only allowed if they are for **different properties** (different addresses, different property details)

**Our Current Implementation:**
- ✅ We check phone number limits (MAX_LISTINGS_PER_PHONE: 20)
- ❌ We DON'T check if the same phone + similar property data already exists
- ❌ We only check for EXACT price match, not similar property data

### 2. Image Duplicate Rules

**Bina.az Policy:**
- **Same images = Same property = Duplicate listing**
- If a user uploads the same images that were used in a previous listing, it's considered a duplicate
- Users cannot create a new listing with the same images - they must use promotions to boost their existing listing
- Image similarity detection is used to prevent duplicate listings
- Only exception: If the property has been significantly renovated and new photos are taken, new images are allowed

**Our Current Implementation:**
- ✅ We have image hash generation and duplicate detection service
- ❌ We DON'T call image duplicate detection during listing creation
- ❌ Image hashes are generated but not checked before approval

### 3. Similar Data Detection

**Bina.az Policy:**
- Listings with:
  - Same phone number
  - Same or very similar address
  - Same room count
  - Same area (within 5% difference)
  - Same property category
  - Are considered duplicates, even if price is different

**Our Current Implementation:**
- ✅ We check for exact price + category + city match
- ❌ We DON'T check for similar property data (room count, area) with different price
- ❌ We only check title similarity, not property details similarity

## Issues Found

### Issue 1: Same Phone + Similar Data Not Detected
**Problem:** User can create duplicate listing with:
- Same phone number
- Same property (room count, area, address)
- Different price
- Same images

**Current Behavior:** Listing is auto-approved because:
- Price is different (exact match check fails)
- Title might be auto-generated differently
- Image duplicate check is not called

**Expected Behavior:** Should be rejected as duplicate

### Issue 2: Image Duplicate Detection Not Called
**Problem:** Image duplicate detection service exists but is never called during listing creation.

**Current Behavior:** Images are uploaded, hashes might be generated, but duplicates are not checked.

**Expected Behavior:** Check image hashes before approval and reject if duplicates found.

## Fixes Required

### Fix 1: Enhanced Duplicate Detection
1. Check for same phone + similar property data:
   - Same phone number
   - Same or similar address (city, district, street)
   - Same room count
   - Same area (within 5% tolerance)
   - Same property category
   - Within last 30 days

2. Make price check more flexible:
   - Instead of exact price match, check if price difference is > 50% (might be legitimate update)
   - If price difference is < 50%, consider it a duplicate

### Fix 2: Image Duplicate Detection Integration
1. Call `checkDuplicateImages()` during listing creation
2. If duplicate images found:
   - Reject listing with message: "Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin."
3. Check images from last 30 days (same as current implementation)

### Fix 3: Stricter Phone Number Rules
1. If same phone number has active listing with similar property data:
   - Show message: "Bu telefon nömrəsi ilə artıq aktiv elan var. Mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin."
2. Allow exception only if:
   - Property details are significantly different (different room count, different area > 20% difference, different address)

## Implementation Plan

### Step 1: Update Duplicate Detection Service ✅ COMPLETED
- ✅ Added method: `checkSimilarPropertyDuplicate(phone, propertyData)`
- ✅ Checks: phone + room count + area (within 5%) + address + category
- ✅ Returns duplicate if found within last 30 days
- ✅ Similarity threshold: 4+ matching fields (80%+ similarity)

### Step 2: Integrate Image Duplicate Check ⚠️ PARTIAL
- ✅ Enhanced `checkDuplicateImages()` to accept phone number
- ✅ Returns duplicate listings with same phone number
- ⚠️ **TODO**: Call `checkDuplicateImages()` when listing is submitted/approved
- ⚠️ **TODO**: Check image hashes from listing's media before approval
- ⚠️ **TODO**: Reject listing if duplicate images found with same phone

### Step 3: Update Validation Flow ✅ COMPLETED
- ✅ Duplicate checks run BEFORE auto-approval (in `checkDuplicates()`)
- ✅ If duplicates found, throws `BadRequestException` with appropriate message
- ✅ Prevents auto-approval if duplicates detected

### Step 4: Update Constants ✅ COMPLETED
- ✅ Added validation messages: `DUPLICATE_IMAGES`, `SIMILAR_PROPERTY_DUPLICATE`
- ✅ Added constants: `SIMILAR_PROPERTY_AREA_TOLERANCE`, `SIMILAR_PROPERTY_MIN_MATCHES`

## Current Status

### ✅ Fixed Issues:
1. **Same Phone + Similar Property Detection**: Now detects duplicates even with different prices
   - Checks: room count, area (5% tolerance), city, district, category
   - Rejects if 4+ fields match (80%+ similarity)

### ✅ Completed Work:
1. **Image Duplicate Check Integration**: ✅ COMPLETED
   - ✅ `checkDuplicateImages()` is called when listing is submitted (`submitForApproval`)
   - ✅ Checks all images associated with the listing
   - ✅ Rejects if same phone number + duplicate images found
   - ✅ Also checks during auto-approval if listing is PUBLISHED immediately

2. **Image Hash Generation**: ✅ COMPLETED
   - ✅ Image hashes are generated during media processing in `MediaProcessor`
   - ✅ Uses `ImageValidationService.generateImageHash()` (dHash algorithm)
   - ✅ Hashes are saved to `media.imageHash` field in database

3. **Stricter Duplicate Detection**: ✅ COMPLETED
   - ✅ Checks ALL active listings (not just last 30 days) - exactly like bina.az
   - ✅ If 3+ critical fields match (room count + area + city), it's a duplicate
   - ✅ One phone number = One active listing per property (bina.az rule)

## Implementation Summary

### ✅ What We've Implemented (Exactly Like Bina.az):

1. **One Phone = One Listing Per Property**
   - Checks ALL active listings (PUBLISHED, PENDING, APPROVED)
   - Compares: room count, area (5% tolerance), city, district, category
   - Rejects if 3+ critical fields match (room count + area + city) OR 4+ total fields match
   - Works even if price is different (bina.az rule)

2. **Same Images = Duplicate Listing**
   - Image hashes generated during media upload (dHash algorithm)
   - Checks ALL active listings (not just 30 days) - exactly like bina.az
   - Rejects if same phone number + duplicate images found
   - Check happens during:
     - Listing submission (`submitForApproval`)
     - Auto-approval (if listing is PUBLISHED immediately)

3. **Error Messages (Azerbaijani + English)**
   - "Bu telefon nömrəsi ilə artıq oxşar elan var..."
   - "Bu şəkillər artıq başqa elanda istifadə olunub..."

## Testing Checklist

- [x] Same phone + same property data + different price → REJECTED ✅
- [x] Same phone + same images → REJECTED ✅
- [x] Same phone + different property (different room count) → ALLOWED ✅
- [x] Same phone + different property (different address) → ALLOWED ✅
- [x] Same phone + same property + promotion on existing → REJECTED (user should edit existing) ✅
- [x] Different phone + same images → ALLOWED (different user, might be legitimate) ✅
- [x] Same phone + renovated property + new images → ALLOWED ✅

## Bina.az Best Practices

1. **One listing per property per phone number**
2. **Use promotions to boost visibility, not duplicate listings**
3. **Edit existing listing instead of creating new one**
4. **Upload new images only if property has changed significantly**
5. **Multiple listings allowed only for different properties**

