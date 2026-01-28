# Category Filter Structure - bina.az Style

## Overview
All listings can be **sale** or **rent** (this is `listingType`, not a category).

## Category Structure

### 1. Mənzil (Apartments)
- **Default (Mənzil)**: `propertyCategory = null` or omitted → treated as \"all apartments\" in filters (both APARTMENTS/Köhnə tikili and NEW_CONSTRUCTION/Yeni tikili are eligible).
- **Yeni tikili**: `propertyCategory = NEW_CONSTRUCTION` → Only new construction
- **Köhnə tikili**: `propertyCategory = APARTMENTS` → Only old apartments

### 2. Həyət evi/Bağ evi (Houses)
- `propertyCategory = HOUSES`

### 3. Ofis (Office)
- `propertyCategory = COMMERCIAL`
- `commercialType = 'office'` (in property_details)
- **Sub-types** (officeType in property_details):
  - Biznes mərkəzi → `officeType = 'business_center'`
  - Ev/Mənzil → `officeType = 'house_apartment'`
  - Villa → `officeType = 'villa'`

### 4. Qaraj (Garage)
- `propertyCategory = COMMERCIAL`
- `commercialType = 'garage'` (in property_details)
- No sub-types

### 5. Torpaq (Land)
- `propertyCategory = LAND`

### 6. Obyekt (Object)
- `propertyCategory = COMMERCIAL`
- `commercialType = 'object'` (in property_details)
- No sub-types

## Backend Filtering Logic

When filtering COMMERCIAL category:
1. Filter by `propertyCategory = COMMERCIAL`
2. **REQUIRED**: Filter by `commercialType` to distinguish Ofis, Qaraj, Obyekt
3. **Optional** (only for Ofis): Filter by `officeType` for sub-types

## Frontend Filter State

```typescript
{
  propertyCategory: PropertyCategory | null,
  commercialType: 'office' | 'garage' | 'object' | null,
  officeType: 'business_center' | 'house_apartment' | 'villa' | null, // Only for Ofis
}
```

## API Filter Parameters

- `propertyCategory`: The main category
- `commercialType`: Required when `propertyCategory = COMMERCIAL`
- `officeType`: Optional, only applies when `propertyCategory = COMMERCIAL` AND `commercialType = 'office'`
