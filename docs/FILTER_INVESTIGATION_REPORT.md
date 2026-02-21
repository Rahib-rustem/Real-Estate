# Public App Filter Investigation Report

**Date:** February 13, 2025  
**Scope:** Filter functionality audit + Filter modal UI/UX design recommendations  
**Status:** All reported bugs fixed ✅

---

## 1. Filter Functionality – Deep Investigation

### 1.1 Architecture Overview

| Component | Purpose |
|-----------|---------|
| `FilterState` (types.ts) | Client-side filter state (cities, price, rooms, district, metroStationIds, landmarkIds, etc.) |
| `buildApiFilters` (utils) | Converts FilterState → API query params (ListingFilters) |
| `getListings` (api) | Sends params to `GET /api/v1/listings` |
| `ListingsService.findAll` (API) | Applies filters via TypeORM QueryBuilder |
| `useUrlSync` | Syncs filter ↔ URL pathname + query params (bina.az-style URLs) |
| `hasActiveFilters` (filterService) | Determines if filtered sections (VIP Elanlar, Elanlar) should show |

### 1.2 Working Filters ✅

| Filter | Frontend | API | Status |
|--------|----------|-----|--------|
| **Cities** | `filter.cities[]` | `address.city IN (...)` with normalized names | ✅ Works |
| **Price (min/max)** | `minPrice`, `maxPrice` | `listing.price >=/<=` | ✅ Works |
| **Rooms** | `rooms[]` (1,2,3,4,5+) | `roomCount`, `roomCounts`, `minRoomCount` | ✅ Works |
| **Property category** | `propertyCategory`, `commercialType` | Category + commercialType filters | ✅ Works |
| **Metro stations** | `metroStationIds[]` | Haversine proximity (2km radius) | ✅ Works |
| **Landmarks** | `landmarkIds[]` | Haversine proximity | ✅ Works |
| **Area (m²)** | `minArea`, `maxArea` | JSONB `property_details->>'area'` | ✅ Works |
| **Land area (sot)** | `minLandAreaSot`, `maxLandAreaSot` | JSONB `property_details->>'landAreaSot'` | ✅ Works |
| **Floor** | `minFloor`, `maxFloor`, `excludeFirstFloor`, etc. | JSONB floor conditions | ✅ Works |
| **Renovation** | `renovation` | `renovationStatus` | ✅ Works |
| **Title deed / Mortgage** | `hasTitleDeed`, `hasMortgage` | JSONB checks | ✅ Works |
| **Rental type** | `rentalType` (daily/long_term) | JSONB `rentalType` | ✅ Works |
| **Office type** | `officeType` | For Ofis only | ✅ Works |
| **Only developers** | `onlyDevelopers` | `listing.residentialComplexId IS NOT NULL` (kompleks) | ✅ Works |
| **Listing ID** | `listingId` | `listing.id ILIKE` | ✅ Works |
| **Map bounds** | `swLat`, `swLng`, `neLat`, `neLng` | Bounding box geo filter | ✅ Works |

### 1.3 Bugs & Issues Found 🐛

#### Bug 1: Multiple district selection does not work correctly

**Location:** `apps/api/src/listings/listings.service.ts` (district filter)

**Problem:** When user selects multiple districts (e.g. "Əhmədli" and "Nəsimi"), `filter.district` = `"Əhmədli, Nəsimi"`. The API uses:

```ts
queryBuilder.andWhere('address.district ILIKE :district', { district: `%${filters.district}%` });
```

This looks for `address.district` containing the full string `"Əhmədli, Nəsimi"`. A listing with `address.district = "Əhmədli"` will **not** match.

**Fix:** Split `filters.district` by comma and use OR:

```ts
if (filters.district) {
  const districts = filters.district.split(',').map(d => d.trim()).filter(Boolean);
  if (districts.length > 0) {
    queryBuilder.andWhere(
      districts.map((_, i) => `address.district ILIKE :district${i}`).join(' OR '),
      Object.fromEntries(districts.map((d, i) => [`district${i}`, `%${d}%`]))
    );
  }
}
```

---

#### Bug 2: Metro and landmark filters not counted as “active filters”

**Location:** `apps/public/src/modules/listings/services/filterService.ts` – `hasActiveFilters()`

**Problem:** `hasActiveFilters()` does not check `metroStationIds` or `landmarkIds`. When user selects only metro or landmark:

- `hasFilters` stays `false`
- Homepage shows Premium/Residential/Agency sections instead of FilteredVIPSection + FilteredRegularSection
- User expects filtered results but sees default homepage content

**Fix:** Add to `hasActiveFilters()`:

```ts
(filter.metroStationIds && filter.metroStationIds.length > 0) ||
(filter.landmarkIds && filter.landmarkIds.length > 0)
```

---

#### Bug 3: AdvancedFilters “Sıfırla” does not clear metro/landmark

**Location:** `apps/public/src/modules/listings/components/AdvancedFilters.tsx` – Reset button

**Problem:** Reset sets `district: undefined` but does not clear `metroStationIds` or `landmarkIds`. User can have metro/landmark filters still active after reset.

**Fix:** Add to reset payload:

```ts
metroStationIds: undefined,
landmarkIds: undefined,
```

---

#### Bug 4: Filter count badge ignores metro/landmark

**Location:** `apps/public/src/modules/listings/views/HomeView.tsx` – `filterCount` calculation

**Problem:** The “Filtrlər” badge count does not include `metroStationIds` or `landmarkIds`, so the badge can show 0 when metro/landmark filters are active.

**Fix:** Add to filterCount:

```ts
if (filterState.filter.metroStationIds?.length) count++;
if (filterState.filter.landmarkIds?.length) count++;
```

---

### 1.4 Minor Observations (Fixed)

- ~~**Debug logging:**~~ **Fixed.** Removed `console.log` from `buildApiFilters.ts` and `pathname.ts`.
- **Request cache:** Verified. Cache key uses `JSON.stringify(params)` — different filter combinations produce unique keys. Listings cache TTL is 10s.

---

### 1.5 Fixes Applied

| Bug | File | Fix |
|-----|------|-----|
| 1. District multi-select | `listings.service.ts` | Split comma-separated districts, use OR conditions |
| 2. Metro/landmark not active | `filterService.ts` | Added `metroStationIds` and `landmarkIds` to `hasActiveFilters()` |
| 3. Reset not clearing metro/landmark | `AdvancedFilters.tsx` | Added `metroStationIds`, `landmarkIds` to reset payload |
| 4. Filter count badge | `HomeView.tsx` | Added metro/landmark to filterCount |
| 5. Debug logging | `buildApiFilters.ts`, `pathname.ts` | Removed all `console.log` calls |

---

## 2. Filter Modal UI/UX – Design Recommendations

### 2.1 Current State

- **AdvancedFilters.tsx:** Full-screen modal with scrollable body
- Sections: Yerləşmə, Alqı-satqı növü, Əmlakın növü, Qiymət, Otaq sayı, Təmir, Kirayə növü, Sahə, Mərtəbə, Satıcı, Elan nömrəsi
- Footer: Sıfırla + “X elanı göstər” / “Elanları göstər”
- Location opens nested CityModal / LocationModal

### 2.2 UX Best Practices (from research)

| Principle | Recommendation |
|-----------|----------------|
| **Progressive disclosure** | Show primary filters first; hide advanced behind “Əlavə filtrlər” |
| **Dynamic updates** | Consider live result count as filters change (already partially done) |
| **Clear feedback** | Show result count prominently; loading state on apply |
| **Mobile-first** | Full-screen overlay works; ensure touch targets ≥ 44px |
| **Shareability** | URL already encodes filters – good for sharing |

### 2.3 UI/UX Improvements

#### A. Visual hierarchy and grouping

- Group related filters with clear section headers and spacing
- Use subtle dividers or cards for each group
- Order by usage: Location → Type → Price → Rooms → Advanced

#### B. Progressive disclosure

- Primary: Location, Alqı-satqı, Əmlak növü, Qiymət, Otaq sayı
- Secondary (collapsible): Təmir, Kirayə növü, Sahə, Mərtəbə, Satıcı, Elan nömrəsi
- “Əlavə filtrlər” accordion for secondary

#### C. Applied filters visibility

- Show active filters as chips/tags at top of modal
- Allow removing individual filters with one click
- Align with FilterChips behavior on main page

#### D. Result count and feedback

- Show “X elan tapıldı” near primary CTA
- Loading skeleton or spinner when count is updating
- Disable “Elanları göstər” while loading

#### E. Mobile optimization

- Bottom sheet on mobile instead of centered modal
- Sticky footer with CTA
- Larger touch targets for buttons (min 44px)

#### F. Accessibility

- `aria-label` on close and action buttons
- Focus trap when modal is open
- Escape key to close
- Semantic structure (headings, labels)

#### G. Consistency

- Use design system tokens (colors, spacing, radius)
- Align button styles with FilterBar and LocationModal
- Consistent terminology (Azerbaijani)

### 2.4 Reference Patterns

- **bina.az:** Familiar pattern for local users
- **Rightmove / Zillow:** Clear filter sections, sticky apply
- **Airbnb:** Progressive disclosure, instant feedback
- **LogRocket / UXPin:** Principles for filter UX (effectiveness, efficiency, safety, utility, shareability)

---

## 3. Summary

### Functionality

- Most filters work correctly end-to-end
- Four issues identified: district multi-select, hasActiveFilters, reset, and filter count
- Fixes are localized and low-risk

### UI/UX

- Modal is functional but can be improved with:
  - Progressive disclosure
  - Stronger visual hierarchy
  - Better mobile behavior
  - Clearer feedback and accessibility

---

## 4. Recommended Fix Order

1. **Bug 2** (hasActiveFilters) – Critical for correct page behavior
2. **Bug 3** (reset) – Quick fix, improves UX
3. **Bug 4** (filter count) – Quick fix
4. **Bug 1** (district multi-select) – Requires API change
5. UI/UX improvements – Can be done incrementally
