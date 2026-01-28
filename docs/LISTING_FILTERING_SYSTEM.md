# Listing Filtering & Ordering System (bina.az Style)

## Overview

This document describes how the bina.az-style listing filtering, ordering, and promotion system works in the codebase.

---

## 1. Promotion Hierarchy (3 Tiers)

| Tier | Type | DB Value | Priority | Price | Duration |
|------|------|----------|----------|-------|----------|
| **VIP** | TOP_PLACEMENT | `top_placement` | 1 (highest) | 10 AZN | 7 days |
| **Premium** | FEATURED | `featured` | 2 | 5 AZN | 7 days |
| **Highlight** | HIGHLIGHT | `highlight` | 3 | 3 AZN | 7 days |
| **Regular** | None | - | 4 (lowest) | Free | - |

---

## 2. Homepage Structure (bina.az Style)

### When NO Filters Applied (Homepage)

```
┌─────────────────────────────────────────────────┐
│  ResidentialComplexes                           │
├─────────────────────────────────────────────────┤
│  AgencyListings                                 │
├─────────────────────────────────────────────────┤
│  VIP Elanlar                                    │  ← VIP + Premium MIXED together
│  (Shows both TOP_PLACEMENT and FEATURED)        │
│  → "Daha çox" link                              │
└─────────────────────────────────────────────────┘
```

### When Filters ARE Applied (e.g., Torpaq category)

```
┌─────────────────────────────────────────────────┐
│  VIP Elanlar                                    │  ← VIP + Premium MIXED together
│  (Matches current filters)                      │
│  → "Daha çox" link                              │
├─────────────────────────────────────────────────┤
│  Elanlar (3450)                                 │  ← ALL listings with sort options
│  ┌─────────────────────────────────────────┐    │
│  │ Sort: [Tarix üzrə ▼]                    │    │
│  │  • Tarix üzrə (By date)                 │    │
│  │  • Artan sahə üzrə (Area ascending)     │    │
│  │  • Azalan sahə üzrə (Area descending)   │    │
│  │  • Artan qiymət üzrə (Price ascending)  │    │
│  │  • Azalan qiymət üzrə (Price descending)│    │
│  └─────────────────────────────────────────┘    │
│                                                 │
│  Contains: VIP, Premium, Highlight, Regular     │
│  Ordering: Promotion priority → Sort selection  │
└─────────────────────────────────────────────────┘
```

---

## 3. Key Difference from Previous Implementation

### Before (WRONG)
- Separate VIPListings and PremiumListings sections
- Separate FilteredVIPSection and FilteredPremiumSection

### After (CORRECT - bina.az style)
- **ONE "VIP Elanlar" section** that shows VIP + Premium MIXED together
- **"Elanlar" section** shows ALL listings (VIP, Premium, Highlight, Regular) with:
  - Total count display
  - Sort options (Date, Area, Price)
  - Proper priority ordering

---

## 4. Listing Ordering in "Elanlar" Section

### Order Priority
1. **Promotion Priority** (always applied first)
   - VIP (TOP_PLACEMENT) = 1
   - Premium (FEATURED) = 2
   - Highlight = 3
   - Regular = 4

2. **User-Selected Sort** (applied within each priority tier)
   - Tarix üzrə: `publishedAt DESC`
   - Artan sahə üzrə: `area ASC`
   - Azalan sahə üzrə: `area DESC`
   - Artan qiymət üzrə: `price ASC`
   - Azalan qiymət üzrə: `price DESC`

### SQL Query Example
```sql
ORDER BY
  promotion_priority ASC,     -- VIP first (1), then Premium (2), etc.
  listing.publishedAt DESC    -- Then by selected sort field
```

---

## 5. Component Structure

### Homepage Components (`/modules/homepage/components/`)

| Component | Purpose |
|-----------|---------|
| `VIPListings.tsx` | Shows VIP + Premium MIXED (bina.az "VIP Elanlar" section) |
| `ResidentialComplexes.tsx` | Shows residential complexes |
| `AgencyListings.tsx` | Shows agency listings |

### Filtered Components (`/modules/listings/components/`)

| Component | Purpose |
|-----------|---------|
| `FilteredVIPSection.tsx` | VIP + Premium mixed with filters applied |
| `FilteredRegularSection.tsx` | "Elanlar" section - ALL listings with sort options |

---

## 6. API Endpoints

| Endpoint | Purpose |
|----------|---------|
| `GET /listings` | Main listing search with filters and sorting |
| `GET /listings/vip` | VIP listings only (TOP_PLACEMENT) |
| `GET /listings/premium` | Premium listings only (FEATURED) |
| `GET /listings/featured` | All promoted listings combined |

### VIP-only page (bina.az /items/vipped style)
| Endpoint | Purpose |
|----------|---------|
| `GET /listings?vippedOnly=true` | Only VIP + Premium mixed (no Highlight, no regular) |
| Frontend route `/items/vipped` | Dedicated page for VIP Elanlar with same ordering |

**Ordering on vipped page:** Same as main listing order: (1) Promotion priority (VIP=1, Premium=2), then (2) user-selected sort (default `publishedAt DESC`). So VIP listings appear first, then Premium, then within each tier by date/price/area. bina.az does not publish whether they use “last promoted” first; our implementation uses promotion tier then published date.

### bina.az-style URL params for `/items/vipped`
| bina.az param | Our mapping | Example |
|---------------|--------------|---------|
| `city_id=1` | `cities=Bakı` | city_id 1 → Bakı |
| `category_id=5` | `propertyCategory` null (Mənzil) | 2=Yeni tikili, 3=Köhnə tikili, 5=Mənzil |
| `leased=false` | `listingType=sale` | leased=true → rent |
| Native | `cities`, `propertyCategory`, `listingType`, `minPrice`, `maxPrice` | Same as main listings |

### Query Parameters for Sorting
```
GET /listings?sortBy=price&sortOrder=asc    # Price ascending
GET /listings?sortBy=area&sortOrder=desc    # Area descending
GET /listings?sortBy=publishedAt&sortOrder=desc  # Date (default)
```

---

## 7. Filter Parameters

| Filter | API Param | Description |
|--------|-----------|-------------|
| Property Category | `propertyCategory` | apartments, houses, land, commercial, new_construction |
| Listing Type | `listingType` | sale, rent |
| Price Range | `minPrice/maxPrice` | Price filter |
| Cities | `cities[]` | Multiple cities support |
| District | `district` | District filter |
| Room Count | `roomCount/roomCounts[]` | Single or multiple |
| Area | `minArea/maxArea` | Square meters |
| Sort | `sortBy/sortOrder` | price, area, publishedAt, updatedAt |
| Promotion Type | `promotionType` | top_placement, featured, highlight |
| Exclude Promoted | `excludePromoted` | Exclude all promoted listings |

---

## 8. Key Files Reference

### Backend
| File | Purpose |
|------|---------|
| `apps/api/src/listings/listings.service.ts` | Main listing service with filtering & sorting |
| `apps/api/src/listings/services/promotion.service.ts` | Promotion management |
| `packages/database/src/entities/listing.entity.ts` | Listing database schema |
| `packages/database/src/entities/promotion.entity.ts` | Promotion schema |

### Frontend
| File | Purpose |
|------|---------|
| `apps/public/src/modules/homepage/components/VIPListings.tsx` | VIP+Premium mixed section |
| `apps/public/src/modules/listings/components/FilteredVIPSection.tsx` | Filtered VIP+Premium section |
| `apps/public/src/modules/listings/components/FilteredRegularSection.tsx` | "Elanlar" section with sorting |
| `apps/public/src/modules/listings/views/HomeView.tsx` | Main homepage view |
| `apps/public/src/modules/listings/utils/buildApiFilters.ts` | Filter builder utility |
| `apps/public/src/app/items/vipped/page.tsx` | VIP-only page (bina.az /items/vipped style) |

### Shared
| File | Purpose |
|------|---------|
| `packages/shared/src/index.ts` | Shared types (ListingFilters, PromotionType, etc.) |

---

## 9. Visual Flow Summary

```
User visits homepage (/)
          │
          ├─── No Filters ──────────────────────────────────┐
          │                                                 │
          │   ┌─────────────────────────────────────────────▼──────┐
          │   │ ResidentialComplexes                               │
          │   │ AgencyListings                                     │
          │   │ VIPListings (VIP + Premium mixed)                  │
          │   └────────────────────────────────────────────────────┘
          │
          └─── With Filters (e.g., Torpaq) ─────────────────┐
                                                            │
              ┌─────────────────────────────────────────────▼──────┐
              │ FilteredVIPSection (VIP + Premium mixed)           │
              │                                                    │
              │ FilteredRegularSection ("Elanlar")                 │
              │   - Total count: (3450)                            │
              │   - Sort dropdown: Tarix, Sahə, Qiymət             │
              │   - ALL listings with priority ordering            │
              │   - VIP → Premium → Highlight → Regular            │
              │   - Within each tier: sorted by user selection     │
              └────────────────────────────────────────────────────┘
```

---

*Last Updated: January 2026*
