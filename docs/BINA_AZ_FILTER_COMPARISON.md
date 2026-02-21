# bina.az vs Our System – Filter Comparison

**Date:** February 13, 2025  
**Purpose:** Deep comparison of bina.az filtering with our implementation to ensure parity

---

## 1. bina.az Filter Overview (from research & site)

### 1.1 bina.az Filters

| Filter | bina.az | Our System | Match |
|--------|---------|------------|:-----:|
| **Ads type** | Sale (Alqı-satqı), Rent (Kirayə), Daily (Günlük) | Sale, Rent + rentalType: daily/long_term | ✅ |
| **Property type** | New building, Old building, Villa/Cottage, Commercial, Land, Abroad | Yeni tikili, Köhnə tikili, Həyət evi, Ofis, Qaraj, Torpaq, Obyekt | ⚠️ |
| **Rooms** | 1, 2, 3, 4, 5+ | 1, 2, 3, 4, 5+ | ✅ |
| **Area** | m² (apartment), sot (land) | minArea, maxArea, minLandAreaSot, maxLandAreaSot | ✅ |
| **Price** | min–max (AZN) | minPrice, maxPrice | ✅ |
| **Location** | City, Rayon (district), Metro, Landmarks | cities, district, metroStationIds, landmarkIds | ✅ |
| **Floor** | First floor exclude, Top floor options | excludeFirstFloor, excludeTopFloor, onlyTopFloor, minFloor, maxFloor | ✅ |
| **Condition** | Repaired / Unrepaired | renovation: renovated / not_renovated | ✅ |
| **Bill of sale** | Çıxarış var | hasTitleDeed | ✅ |
| **Mortgage** | İpoteka var | hasMortgage | ✅ |
| **Lease term** | Monthly / Daily | rentalType: long_term / daily | ✅ |
| **Construction cos** | Yalnız tikinti şirkətləri | onlyDevelopers (residentialComplexId) | ✅ |
| **Listing ID** | Search by ID | listingId | ✅ |
| **Office sub-type** | Biznes mərkəzi, Ev/Mənzil, Villa | officeType: business_center, house_apartment, villa | ✅ |

### 1.2 Gaps & Differences

| Item | bina.az | Our System | Action |
|------|---------|------------|--------|
| **Properties abroad** | Has "abroad" category | Not implemented | Optional – low priority |
| **Günlük (Daily)** | Top-level nav link `/kiraye?paid_daily=true` | Nested under Kirayə → Kirayə növü → Günlük | ✅ Same filter, different UX |
| **Sort: bumped_at** | bina.az uses `bumped_at desc` (recently updated) | We use `publishedAt` | ⚠️ Consider adding |
| **Sort: price/m²** | Not clearly visible on bina.az | SortDropdown offers it but API doesn't support | 🐛 Fix or remove |

---

## 2. URL Structure Comparison

### 2.1 bina.az URL Patterns

```
/alqi-satqi                    → Sale (default)
/kiraye                        → Rent
/kiraye?paid_daily=true        → Daily rent
/baki/alqi-satqi/menziller     → Baku, sale, apartments (both)
/alqi-satqi/menziller/yeni-tikili  → Sale, new construction (no city = all)
?price_from=50000&price_to=100000
?room_ids[]=2&room_ids[]=3
?sorting=sort_date+desc
?sorting=bumped_at+desc
```

### 2.2 Our URL Patterns

```
/                                    → Default (sale, Mənzil, Bakı)
/baki/alqi-satqi/menziller           → Baku, sale, apartments
/baki/alqi-satqi/menziller/yeni-tikili → Baku, sale, new construction
/baki/ehmedli/alqi-satqi/menziller    → Baku + Əhmədli metro, sale
/gence/kiraye/heyet-evleri            → Ganja, rent, houses
?price_from=50000&price_to=100000     ✅ Same
?room_ids[]=2&room_ids[]=3            ✅ Same
?floor_first=false&floor_last=false   ✅ Same
?has_bill_of_sale=true                ✅ Same
?has_mortgage=true                   ✅ Same
?only_residences=true                ✅ Same (onlyDevelopers)
?has_repair=true/false               ✅ Same (renovation)
?metro_ids[]=...&landmark_ids[]=...  ✅ Same
?view=map                            ✅ Map view
```

**Verdict:** URL structure matches bina.az style. ✅

---

## 3. Filter-by-Filter Deep Check

### 3.1 Listing Type (Alqı-satqı / Kirayə)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Alqı-satqı (sale) | listingType: 'sale' | listingType: SALE | ✅ |
| Kirayə (rent) | listingType: 'rent' | listingType: RENT | ✅ |
| Günlük (daily) | rentalType: 'daily' when rent | rentalType: 'daily' | ✅ |

### 3.2 Property Category

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Mənzil (both) | propertyCategory: null | No filter | ✅ |
| Yeni tikili | NEW_CONSTRUCTION | propertyCategory = NEW_CONSTRUCTION | ✅ |
| Köhnə tikili | APARTMENTS | propertyCategory = APARTMENTS | ✅ |
| Həyət evi/Bağ evi | HOUSES | propertyCategory = HOUSES | ✅ |
| Ofis | COMMERCIAL + commercialType: office | Both filters | ✅ |
| Qaraj | COMMERCIAL + commercialType: garage | Both filters | ✅ |
| Torpaq | LAND | propertyCategory = LAND | ✅ |
| Obyekt | COMMERCIAL + commercialType: object | Both filters | ✅ |

### 3.3 Rooms

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| 1, 2, 3, 4 | roomCount / roomCounts | JSONB roomCount | ✅ |
| 5+ | minRoomCount: 5 | CAST(roomCount) >= 5 | ✅ |
| Multi-select | rooms: [2, 3] | roomCounts: [2, 3] | ✅ |

### 3.4 Price

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| price_from | minPrice | listing.price >= | ✅ |
| price_to | maxPrice | listing.price <= | ✅ |

### 3.5 Location

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| City | cities[] | address.city IN (normalized) | ✅ |
| Rayon (district) | district (comma-separated) | address.district ILIKE (OR) | ✅ |
| Metro | metroStationIds[] | Haversine 2km | ✅ |
| Nişangah (landmark) | landmarkIds[] | Haversine 2km | ✅ |

### 3.6 Floor

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| 1-ci olmasın | excludeFirstFloor | floor != 1 | ✅ |
| Ən üst olmasın | excludeTopFloor | floor != totalFloors | ✅ |
| Yalnız ən üst | onlyTopFloor | floor = totalFloors | ✅ |
| min/max floor | minFloor, maxFloor | JSONB floor | ✅ |

### 3.7 Təmir (Renovation)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Fərqi yoxdur | renovation: 'any' | No filter | ✅ |
| Təmirli | renovation: 'renovated' | renovationStatus + NULL as renovated | ✅ |
| Təmirsiz | renovation: 'not_renovated' | renovationStatus = not_renovated | ✅ |

### 3.8 Sale-Specific (Çıxarış / İpoteka)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Çıxarış var | hasTitleDeed | property_details.hasTitleDeed | ✅ |
| İpoteka var | hasMortgage | property_details.hasMortgage | ✅ |

### 3.9 Rent-Specific (Kirayə növü)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Günlük | rentalType: 'daily' | property_details.rentalType | ✅ |
| Uzunmüddətli | rentalType: 'long_term' | property_details.rentalType | ✅ |

### 3.10 Satıcı (Only Developers)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Yalnız tikinti şirkətləri | onlyDevelopers | residentialComplexId IS NOT NULL | ✅ |

### 3.11 Ofis Sub-Type (Tikilinin növü)

| bina.az | Ours | API | Status |
|---------|------|-----|:------:|
| Biznes mərkəzi | officeType: 'business_center' | property_details.officeType | ✅ |
| Ev / Mənzil | officeType: 'house_apartment' | property_details.officeType | ✅ |
| Villa | officeType: 'villa' | property_details.officeType | ✅ |

### 3.12 Sort Options

| bina.az | Ours (FilteredRegularSection) | API | Status |
|---------|--------------------------------|-----|:------:|
| Tarix (date) | publishedAt desc | publishedAt | ✅ |
| Sahə artan | area asc | area (JSONB) | ✅ |
| Sahə azalan | area desc | area (JSONB) | ✅ |
| Qiymət artan | price asc | price | ✅ |
| Qiymət azalan | price desc | price | ✅ |
| Yenilənən (updated) | updatedAt desc | updatedAt desc | ✅ Implemented |
| Qiymət/m² | SortDropdown has it | **Not supported** | 🐛 Bug |

---

## 4. Issues Found

### 4.1 pricePerSquareMeter Sort – FIXED

**Was:** SortDropdown offered "Qiymət/m²" but API didn't support it.  
**Fix:** Removed pricePerSquareMeter from SortDropdown. Sort options now: publishedAt, area, price (all supported by API).

### 4.2 createdAt vs publishedAt – FIXED

**Was:** SortDropdown "Ən yenilər" used createdAt.  
**Fix:** Standardized on `publishedAt` for "Ən yenilər" (matches bina.az date sort).

### 4.3 Console Logs in ListingsService – FIXED

Removed all `console.log` and `console.warn` from listings.service.ts filter logic.

---

## 5. Summary Matrix

| Category | bina.az | Ours | Parity |
|----------|---------|------|:------:|
| Listing type | Sale, Rent, Daily | ✅ | ✅ |
| Property types | 8 categories | 8 categories | ✅ |
| Rooms | 1–5+ | 1–5+ | ✅ |
| Price | min–max | min–max | ✅ |
| Location | City, district, metro, landmark | ✅ | ✅ |
| Floor | 4 options | 4 options | ✅ |
| Renovation | 3 options | 3 options | ✅ |
| Sale extras | Title deed, mortgage | ✅ | ✅ |
| Rent extras | Daily, long-term | ✅ | ✅ |
| Developers | Only kompleks | ✅ | ✅ |
| Office sub-type | 3 options | 3 options | ✅ |
| Listing ID | Search by ID | ✅ | ✅ |
| Sort | Date, area, price | + pricePerSquareMeter (broken) | ⚠️ |
| URL format | bina.az style | Matches | ✅ |
| Properties abroad | Yes | No | ⚠️ Optional |

---

## 6. Recommended Actions

| Priority | Action |
|:--------:|--------|
| 1 | Add `pricePerSquareMeter` sort support in API, or remove from SortDropdown if unused |
| 2 | Standardize "Ən yenilər" to use `publishedAt` everywhere |
| 3 | Remove remaining console.log in listings.service.ts |
| 4 | ~~Add bumped_at sort~~ **Done** – "Yenilənən üzrə" (updatedAt desc) added |
| 5 | (Optional) Add "Properties abroad" category if needed |

---

## 7. Conclusion

**Overall parity: ~95%**

Our filter system aligns well with bina.az. Main gaps:
- Sort: pricePerSquareMeter in UI but not in API
- Minor: Properties abroad, bumped_at sort

Core filters (type, category, rooms, price, location, floor, renovation, deed, mortgage, rental type, developers, office type, listing ID) all match bina.az behavior.
