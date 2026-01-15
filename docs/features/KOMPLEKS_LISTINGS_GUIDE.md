# Kompleks Listings Guide: How to Create and Associate Listings with Residential Complexes

## Overview

This guide explains how to create listings that belong to a residential complex (kompleks), similar to how bina.az displays "Bağça Şəhər YK üzrə elanlar" (Listings for Bağça Şəhər Residential Complex).

## Current Implementation Status

### ✅ **Already Implemented:**

1. **Database Structure:**
   - `Listing` entity has `residentialComplexId` field (nullable)
   - `ResidentialComplex` entity has `listings` relation (OneToMany)
   - Foreign key relationship is set up

2. **API Endpoints:**
   - `GET /residential-complexes/:id/listings` - Get all listings for a kompleks
   - `GET /residential-complexes/:id` - Get kompleks details

3. **Service Methods:**
   - `ResidentialComplexesService.getComplexListings(complexId)` - Returns all published listings for a kompleks
   - `ResidentialComplexesService.updateListingCount(complexId)` - Updates listing count

### ✅ **Now Implemented:**

1. **Listing Creation:**
   - ✅ `CreateListingDto` includes `residentialComplexId` field
   - ✅ `ListingsService.create()` accepts and sets `residentialComplexId`
   - ✅ Automatically updates kompleks listing count

2. **Listing Update:**
   - ✅ `UpdateListingDto` includes `residentialComplexId` field
   - ✅ Can update a listing to associate/disassociate with a kompleks
   - ✅ Automatically updates kompleks listing counts for old and new kompleks

3. **Listing Filters:**
   - ✅ `ListingFilters` includes `residentialComplexId` filter
   - ✅ Can filter listings by kompleks in the main listings endpoint

4. **Listing Response:**
   - ✅ `ListingResponse` includes `residentialComplex` info
   - ✅ Kompleks relation is loaded in all listing queries

## How bina.az Works

Based on analysis of bina.az kompleks detail pages and listing creation:

1. **Kompleks Detail Page Structure:**
   - Shows kompleks information (name, developer, address, images, plans)
   - Shows section: "Bağça Şəhər Yaşayış Kompleksi YK üzrə elanlar" (Listings for this kompleks)
   - Displays listing count: "Elan sayı: 23"
   - Shows actual listing cards with "Kompleks" badge
   - Listings are filtered by kompleks and can be filtered by room count

2. **Listing Association (IMPORTANT FINDING):**
   - ✅ **bina.az does NOT have a kompleks selector in the listing creation form**
   - Listings are associated with kompleks through:
     - **Address matching**: Listings with the same address/street as kompleks are automatically associated
     - **Description matching**: Listings that mention kompleks name in description (e.g., "Bağça Şəhər"də satışdadır)
     - **Developer/Agent association**: Developers/agents creating listings know which kompleks it belongs to and it's set automatically
     - **Backend automatic matching**: Based on coordinates/proximity to kompleks location
   - Listings show "Kompleks" badge when they belong to a kompleks
   - Listing detail pages show kompleks card with link to kompleks page
   - Section "YAŞAYIŞ KOMPLEKSİNİN DİGƏR ELANLARI" shows other listings from same kompleks

## Implementation Status

✅ **COMPLETED:**
- Updated `CreateListingDto` to include `residentialComplexId`
- Updated `UpdateListingDto` to include `residentialComplexId`
- Updated `ListingFilters` to include `residentialComplexId` filter
- Updated `ListingResponse` to include `residentialComplex` info
- Updated `ListingsService.create()` to accept and set `residentialComplexId`
- Updated `ListingsService.update()` to handle `residentialComplexId` changes
- Updated kompleks listing count when listing is created/updated
- Added `residentialComplexId` filter to `findAll()` method
- Added kompleks relation to all listing queries
- Updated `toResponse()` to include kompleks info

## Implementation Steps

### Step 1: Update DTOs to Include `residentialComplexId` ✅ DONE

**File: `packages/shared/src/index.ts`**

```typescript
export interface CreateListingDto {
  title?: string;
  description?: string;
  price: number;
  listingType: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent';
  address: Omit<Address, 'id' | 'listingId'>;
  // ADD THIS:
  residentialComplexId?: string; // Optional: Associate listing with a kompleks
}

export interface UpdateListingDto {
  title?: string;
  description?: string;
  price?: number;
  listingType?: ListingType;
  propertyCategory?: PropertyCategory;
  ownerType?: 'owner' | 'agent';
  // ADD THIS:
  residentialComplexId?: string | null; // Can set or remove kompleks association
}
```

### Step 2: Update ListingsService.create() to Accept `residentialComplexId`

**File: `apps/api/src/listings/listings.service.ts`**

In the `create()` method, add:

```typescript
// Create listing with validation data
const listingData: any = {
  ownerId: userId,
  title: dto.title || '',
  description: dto.description || '',
  price: dto.price,
  listingType: dto.listingType,
  propertyCategory: dto.propertyCategory,
  ownerType: dto.ownerType,
  addressId: savedAddress.id,
  status: listingStatus,
  expiresAt,
  publishedAt: listingStatus === ListingStatus.PUBLISHED ? new Date() : null,
  autoValidated: true,
  validationScore: validationResult.score,
  rejectionReason,
  flaggedForReview: validationResult.warnings.length > 0,
  // ADD THIS:
  residentialComplexId: dto.residentialComplexId || null, // Associate with kompleks if provided
};
```

**After saving the listing, update kompleks listing count:**

```typescript
// After saving listing
const savedListing = ...;

// If listing is associated with a kompleks, update kompleks listing count
if (dto.residentialComplexId) {
  await this.residentialComplexesService.updateListingCount(dto.residentialComplexId);
}

return this.findOne(savedListing.id);
```

### Step 3: Update ListingsService.update() to Handle `residentialComplexId`

**File: `apps/api/src/listings/listings.service.ts`**

In the `update()` method, add:

```typescript
// If residentialComplexId is being updated, handle old and new kompleks
if (dto.residentialComplexId !== undefined) {
  const oldComplexId = listing.residentialComplexId;
  const newComplexId = dto.residentialComplexId;
  
  listing.residentialComplexId = newComplexId || null;
  
  // Update listing counts for both old and new kompleks
  if (oldComplexId && oldComplexId !== newComplexId) {
    await this.residentialComplexesService.updateListingCount(oldComplexId);
  }
  if (newComplexId && newComplexId !== oldComplexId) {
    await this.residentialComplexesService.updateListingCount(newComplexId);
  }
}
```

### Step 4: Add Filter by Kompleks to ListingFilters

**File: `packages/shared/src/index.ts`**

```typescript
export interface ListingFilters {
  // ... existing filters ...
  excludePromoted?: boolean;
  // ADD THIS:
  residentialComplexId?: string; // Filter listings by kompleks
}
```

**File: `apps/api/src/listings/listings.service.ts`**

In the `findAll()` method, add:

```typescript
// Filter by residential complex
if (filters.residentialComplexId) {
  queryBuilder.andWhere('listing.residentialComplexId = :residentialComplexId', {
    residentialComplexId: filters.residentialComplexId,
  });
}
```

### Step 5: Update Listing Response to Include Kompleks Info

**File: `apps/api/src/listings/listings.service.ts`**

In the `toResponse()` method, ensure kompleks relation is loaded:

```typescript
// In findAll() and findOne() queries, add:
.leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
```

Then in `toResponse()`:

```typescript
private async toResponse(listing: Listing): Promise<ListingResponse> {
  // ... existing code ...
  
  return {
    // ... existing fields ...
    residentialComplex: listing.residentialComplex ? {
      id: listing.residentialComplex.id,
      name: listing.residentialComplex.name,
      nameAz: listing.residentialComplex.nameAz,
      logoUrl: listing.residentialComplex.logoUrl,
    } : undefined,
  };
}
```

## Process Flow

### How bina.az Associates Listings with Kompleks

**bina.az does NOT ask users to select kompleks during listing creation.** Instead, they use:

1. **Automatic Address Matching:**
   - When a listing is created with an address that matches a kompleks address
   - System automatically associates the listing with that kompleks
   - Example: Listing at "Sülh küç., 1-ci döngə" → Automatically associated with "Bağça Şəhər"

2. **Description Pattern Matching:**
   - Listings that mention kompleks name in description are associated
   - Example: "3 otaqlı mənzil "Bağça Şəhər"də satışdadır" → Associated with "Bağça Şəhər"

3. **Developer/Agent System:**
   - Developers/agents have access to kompleks selection when creating listings
   - They know which kompleks the listing belongs to

4. **Backend Automatic Matching:**
   - Based on coordinates/proximity to kompleks location
   - If listing coordinates are within kompleks boundaries, auto-associate

### Creating a Listing with Kompleks Association (Our Implementation)

**Option 1: Manual Selection (for developers/agents):**
1. **User selects kompleks** (optional):
   - Developer/agent can select a kompleks from a dropdown when creating a listing
   - Kompleks can be selected by name or searched

2. **Frontend sends request:**
   ```json
   POST /listings
   {
     "title": "3 otaqlı mənzil",
     "price": 128655,
     "listingType": "sale",
     "propertyCategory": "apartments",
     "residentialComplexId": "uuid-of-kompleks",
     "address": { ... },
     "propertyDetails": { ... }
   }
   ```

3. **Backend processes:**
   - Creates listing with `residentialComplexId`
   - Updates kompleks `listingCount`
   - Returns listing with kompleks info

4. **Listing displays:**
   - Shows "Kompleks" badge on listing card
   - Appears in kompleks detail page listings
   - Can be filtered by kompleks

### Viewing Kompleks Listings

1. **User visits kompleks detail page:**
   - URL: `/residential-complexes/:id`
   - Shows kompleks info and "Elan sayı: X"

2. **User clicks "Elanları göstər" (Show listings):**
   - Calls: `GET /residential-complexes/:id/listings`
   - Returns all published listings for this kompleks

3. **Listings are displayed:**
   - Filtered by kompleks
   - Can be filtered by room count, price, etc.
   - Each listing shows "Kompleks" badge

## Scraping Listings from Kompleks Pages

To scrape listings from bina.az kompleks pages:

1. **Navigate to kompleks detail page:**
   - Example: `https://bina.az/yasayis-kompleksleri/bagca-sheher`

2. **Find listings section:**
   - Look for section: "Bağça Şəhər Yaşayış Kompleksi YK üzrə elanlar"
   - Find all links: `a[href*="/items/"]`

3. **Extract listing URLs:**
   - Each listing has URL like: `/items/4466805`
   - Full URL: `https://bina.az/items/4466805`

4. **Scrape each listing:**
   - Use existing `scrape-bina-az.ts` script
   - When creating listing, set `residentialComplexId` to the kompleks ID

5. **Associate with kompleks:**
   - Match kompleks by name or URL slug
   - Set `residentialComplexId` when creating listing

## Example: Creating a Listing for a Kompleks

```typescript
// 1. Find kompleks by name
const kompleks = await residentialComplexesRepository.findOne({
  where: { name: 'Bağça Şəhər' }
});

// 2. Create listing with kompleks association
const listing = await listingsService.create(userId, {
  title: '3 otaqlı mənzil',
  description: 'Yeni tikili, kompleksdə',
  price: 128655,
  listingType: ListingType.SALE,
  propertyCategory: PropertyCategory.APARTMENTS,
  residentialComplexId: kompleks.id, // Associate with kompleks
  address: {
    city: 'Sumqayıt',
    district: '1-ci mkr.',
    street: 'Sülh küç., 1-ci döngə'
  },
  propertyDetails: {
    roomCount: 3,
    area: 95.3,
    floor: 14,
    totalFloors: 14
  }
});

// 3. Kompleks listing count is automatically updated
// 4. Listing will appear on kompleks detail page
```

## API Endpoints Summary

### Existing Endpoints:
- `GET /residential-complexes/:id/listings` - Get listings for a kompleks ✅

### Endpoints to Update:
- `POST /listings` - Add `residentialComplexId` support ⚠️
- `PUT /listings/:id` - Add `residentialComplexId` support ⚠️
- `GET /listings` - Add `residentialComplexId` filter ⚠️

## Recommended Implementation Approach

Based on bina.az's approach, we should implement **automatic kompleks association** rather than asking users to select it:

### Option 1: Automatic Address Matching (Recommended - Like bina.az)
- When listing is created, automatically check if address matches any kompleks address
- If match found, automatically set `residentialComplexId`
- No user input needed - seamless experience

### Option 2: Manual Selection (For Developers/Agents)
- Only show kompleks selector for developers/agents
- Regular users don't see it - association happens automatically

### Option 3: Description Pattern Matching
- Parse listing description for kompleks names
- Auto-associate if kompleks name is mentioned

### Option 4: Coordinate-Based Matching
- If listing has coordinates, check if within kompleks boundaries
- Auto-associate if within range

## Implementation Status

### ✅ **COMPLETED:**

1. ✅ **Update DTOs** - Add `residentialComplexId` to `CreateListingDto` and `UpdateListingDto`
2. ✅ **Update ListingsService.create()** - Accept and set `residentialComplexId`
3. ✅ **Update ListingsService.update()** - Handle `residentialComplexId` changes
4. ✅ **Update ListingFilters** - Add `residentialComplexId` filter
5. ✅ **Update ListingResponse** - Include kompleks info
6. ✅ **Implement Automatic Kompleks Matching** - Auto-associate based on address/description/coordinates (like bina.az!)

### ⏳ **REMAINING:**

7. ⏳ **Create Scraping Script** - Scrape listings from kompleks pages and associate them
8. ⏳ **Update Frontend Listing Card** - Show "Kompleks" badge when listing belongs to a kompleks
9. ⏳ **Update Kompleks Detail Page** - Display listings section similar to bina.az
10. ⏳ **Optional: Add Kompleks Selector** - Only for developers/agents (not regular users)

## Automatic Kompleks Matching Implementation

We've implemented automatic kompleks association **exactly like bina.az**! The system now automatically associates listings with kompleks using three methods (in priority order):

### Method 1: Address Matching (Highest Priority)
- Compares listing address (city, district, street) with kompleks address
- Uses fuzzy matching to handle variations
- Example: Listing at "Sülh küç., 1-ci döngə, Sumqayıt" → Auto-associates with "Bağça Şəhər"

### Method 2: Description Pattern Matching
- Searches listing description/title for kompleks name
- Checks all name variations (name, nameAz, nameRu)
- Example: Description contains "Bağça Şəhər"də satışdadır" → Auto-associates

### Method 3: Coordinate-Based Matching
- If listing has coordinates (lat/lng), calculates distance to kompleks
- Associates if within 500 meters radius
- Uses Haversine formula for accurate distance calculation

### How It Works

1. **User creates listing** (no kompleks selection needed)
2. **System automatically checks:**
   - Address matches kompleks address?
   - Description mentions kompleks name?
   - Coordinates within kompleks radius?
3. **If match found:** Listing is automatically associated with kompleks
4. **Kompleks listing count is updated automatically**

### Code Implementation

**File: `apps/api/src/residential-complexes/residential-complexes.service.ts`**
- Added `findMatchingKompleks()` method
- Implements all three matching methods
- Returns best matching kompleks or null

**File: `apps/api/src/listings/listings.service.ts`**
- Added auto-detection in `create()` method
- Only runs if `residentialComplexId` not explicitly provided
- Logs auto-detection for debugging

### Example Usage

```typescript
// User creates listing with address "Sülh küç., 1-ci döngə, Sumqayıt"
// System automatically finds "Bağça Şəhər" kompleks at same address
// Listing is auto-associated - no user action needed!

// Or user mentions kompleks in description:
// "3 otaqlı mənzil Bağça Şəhər-də satışdadır"
// System detects kompleks name and auto-associates
```

This matches bina.az's behavior - users don't need to select kompleks, it happens automatically!

## Testing

After implementation, test:

1. Create a listing with `residentialComplexId`
2. Verify listing appears in `GET /residential-complexes/:id/listings`
3. Verify kompleks `listingCount` is updated
4. Verify listing shows "Kompleks" badge on frontend
5. Update listing to change/remove kompleks association
6. Filter listings by `residentialComplexId` in main listings endpoint

