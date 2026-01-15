# Kompleks Structure Comparison: Our System vs bina.az

## Overview
This document compares our residential complex (kompleks) structure with bina.az's structure to identify any mismatches or missing fields.

## Field Comparison

### Basic Information

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Name | `name` | ✅ Name displayed | ✅ | Matches |
| Azerbaijani Name | `nameAz` | ✅ Azerbaijani name | ✅ | Matches |
| Russian Name | `nameRu` | ✅ Russian name (ru.bina.az) | ✅ | Matches |
| Description | `description` | ✅ Full description | ✅ | Matches |
| Description (AZ) | `descriptionAz` | ✅ Azerbaijani description | ✅ | Matches |
| Description (RU) | `descriptionRu` | ✅ Russian description | ✅ | Matches |

### Developer Information

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Developer Name | `developerName` | ✅ Developer name shown | ✅ | Matches |
| Developer Description | `developerDescription` | ❓ Not clearly visible | ⚠️ | May need to extract from kompleks page |
| Developer Description (AZ) | `developerDescriptionAz` | ❓ Not clearly visible | ⚠️ | May need to extract from kompleks page |
| Developer Description (RU) | `developerDescriptionRu` | ❓ Not clearly visible | ⚠️ | May need to extract from kompleks page |
| Logo URL | `logoUrl` | ✅ Developer/kompleks logo | ✅ | Matches |

### Media

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Cover Image | `coverImageUrl` | ✅ Main image | ✅ | Matches |
| Images Array | `images` | ✅ Gallery images | ✅ | Matches |

### Location

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| City | `city` | ✅ City shown (e.g., "Bakı ş.") | ✅ | Matches |
| District | `district` | ✅ District shown (e.g., "Nərimanov r.") | ✅ | Matches |
| Address | `address` | ✅ Full address | ✅ | Matches |
| Latitude | `lat` | ❓ Not visible on listing | ⚠️ | May be available on detail page map |
| Longitude | `lng` | ❓ Not visible on listing | ⚠️ | May be available on detail page map |
| Landmark Nearby | `landmarkNearby` | ✅ Metro stations mentioned | ✅ | Matches (e.g., "28 May", "Nizami") |
| Location Description | `locationDescription` | ❓ Not clearly visible | ⚠️ | May be in description text |

### Building Details

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Total Buildings | `totalBuildings` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Total Apartments | `totalApartments` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Total Floors | `totalFloors` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Elevators per Block | `elevatorsPerBlock` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Apartments per Floor | `apartmentsPerFloor` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Apartment Types | `apartmentTypes` | ❓ Not visible on listing | ⚠️ | May be on detail page (JSONB array) |

### Completion & Status

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Completion Year | `completionYear` | ✅ Date shown (e.g., "2027", "Təhvil verilib") | ✅ | Matches |
| Finish Type | `finishType` | ❓ Not visible on listing | ⚠️ | May be on detail page ("raw", "fully_finished", "both") |
| Status | `status` | ✅ Implied from date | ✅ | Can infer from completion date |

### Pricing

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Price Range Min | `priceRangeMin` | ✅ Price per m² shown (e.g., "60 500 -dən") | ✅ | Matches |
| Price Range Max | `priceRangeMax` | ❓ Not visible on listing | ⚠️ | May be on detail page |

### Amenities & Features

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Amenities | `amenities` | ❓ Not visible on listing | ⚠️ | May be in description or detail page |
| Features | `features` | ❓ Not visible on listing | ⚠️ | May be in description or detail page |

### Financing

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Financing Options | `financing` | ❓ Not visible on listing | ⚠️ | May be on detail page (JSONB object) |

### Contact Information

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| Contact Email | `contactEmail` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Contact Phone | `contactPhone` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Main Office Address | `mainOfficeAddress` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Sales Office Address | `salesOfficeAddress` | ❓ Not visible on listing | ⚠️ | May be on detail page |
| Working Hours | `workingHours` | ❓ Not visible on listing | ⚠️ | May be on detail page |

### Metadata

| Field | Our System | bina.az | Match | Notes |
|-------|------------|---------|-------|-------|
| View Count | `viewCount` | ✅ Tracked | ✅ | Matches |
| Listing Count | `listingCount` | ✅ Number of listings | ✅ | Matches |
| Is Featured | `isFeatured` | ✅ Featured complexes | ✅ | Matches |

## Summary

### ✅ Fully Matched Fields (Available on Listing Page)
- Name (all languages)
- Description (all languages)
- Developer name
- Cover image
- City, District, Address
- Completion year/date
- Price per m² (minimum)
- Status (can be inferred)
- Landmark nearby

### ⚠️ Partially Matched Fields (May be on Detail Page)
- Developer description
- Additional images
- Building details (floors, apartments, etc.)
- Apartment types
- Finish type
- Price range max
- Amenities & features
- Financing options
- Contact information
- Office addresses
- Working hours
- Coordinates (lat/lng)

### ❌ Missing or Not Visible on bina.az
- None identified - all our fields appear to have potential sources on bina.az

## Recommendations

1. **Detail Page Scraping**: The scraping script should visit each kompleks detail page to extract:
   - Full description
   - All images
   - Building details (floors, apartments, etc.)
   - Amenities and features
   - Contact information
   - Financing options

2. **Data Extraction from Description**: Many fields (amenities, features) can be extracted from the description text using keyword matching.

3. **Status Inference**: Status can be inferred from completion date:
   - Past year → `completed`
   - Current year → `active`
   - Future year → `upcoming`
   - "Təhvil verilib" → `completed`

4. **Price Parsing**: Price per m² is shown as "60 500 -dən" (from 60,500), which should be parsed and stored in `priceRangeMin`.

5. **Address Parsing**: Address format is consistent: "District r., Settlement qəs., Street küç. Number" or "City ş., District r., Settlement qəs."

## Next Steps

1. ✅ Created scraping script (`scrape-kompleks.ts`)
2. ⏳ Test the script with 20 kompleks
3. ⏳ Verify all fields are being scraped correctly
4. ⏳ Update script if any fields are missing or incorrectly parsed

