# Listing Filtering & Ordering System (bina.az Style)

## Overview

This document describes how the bina.az-style listing filtering, ordering, and promotion system works in the codebase.

> **📖 For detailed explanation of Elanlar section logic, see:** [`ELANLAR_SECTION_LOGIC.md`](./ELANLAR_SECTION_LOGIC.md)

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
- **ONE "VIP Elanlar" section** that shows VIP + Premium MIXED together (~8 items, preview)
- **"Elanlar" section** shows ALL listings MIXED together (VIP, Premium, Highlight, Regular):
  - Total count display
  - Sort options (Date, Area, Price)
  - **NO promotion priority ordering** - all types mixed together
  - Ordered by user-selected sort only (default: most recent published first)
  - VIP and Premium listings show their icons (crown, diamond)
  - Highlight listings show icon (bina.az doesn't, but our platform does - fine)

---

## 4. Listing Ordering in VIP and Elanlar Sections

### bina.az Behavior

**VIP Elanlar Section (8 listings):**
- Shows: VIP + Premium listings MIXED together (~8 items, preview section)
- **Ordering**: NOT by promotion priority (VIP first, Premium second)
- **Ordering**: By `publishedAt DESC` (most recently published first)
- **Randomization**: Listings ROTATE on each page reload (different 8 listings shown)
- **Logic**: Fetches pool of 15+ VIP and 15+ Premium listings, randomly selects 8
- **Purpose**: Fair exposure - all VIP/Premium listings get shown over time
- **Stability**: Changes on every page reload (randomized selection)

**Elanlar Section:**
- Shows: **ALL listings MIXED together** (VIP, Premium, Highlight, Regular)
- **NO promotion priority ordering** - all types are mixed together
- **Excludes listings already shown in VIP Elanlar section** (prevents duplicates)
- VIP and Premium listings appear with their icons (crown, diamond)
- Highlight listings appear (bina.az doesn't show Highlight icon, but our platform does - this is fine)
- Regular listings appear without icons
- **How duplicates are prevented**: VIP Elanlar section shares its listing IDs via React Context, Elanlar section excludes those IDs using `excludeListingIds` filter

### Ordering in VIP Elanlar Section (bina.az style)
- **Ordering**: By `publishedAt DESC` (most recently published first)
- **NOT by promotion priority**: VIP and Premium are MIXED together, not VIP-first
- **Randomization**: Fetches pool of 15+ VIP and 15+ Premium, randomly selects 8
- **Behavior**: Different 8 listings shown on each page reload (rotation for fair exposure)
- **Stability**: Changes on every page reload

### Ordering in Elanlar Section (bina.az style)
**NO promotion priority** - all types mixed together, ordered by:
1. **User-Selected Sort** (applied to ALL listings regardless of promotion type)
   - Tarix üzrə (default): `publishedAt DESC` - Most recently published first
   - Artan sahə üzrə: `area ASC`
   - Azalan sahə üzrə: `area DESC`
   - Artan qiymət üzrə: `price ASC`
   - Azalan qiymət üzrə: `price DESC`

**Result**: Most recently published/promoted listings appear first, regardless of whether they're VIP, Premium, Highlight, or Regular.
**Stability**: Does NOT change on page reload (stable ordering, unlike VIP section)

### How Duplicates Are Prevented (bina.az Algorithm)

**Problem**: VIP Elanlar section shows ~8 VIP + Premium listings. Elanlar section shows ALL listings. Without exclusion, listings would appear in both sections.

**Solution**:
1. **VIP Elanlar Section**: Fetches and displays first ~8 VIP + Premium listings
2. **Share IDs**: VIP section stores its listing IDs in React Context (`VIPSectionContext`)
3. **Elanlar Section**: Receives those IDs and excludes them using `excludeListingIds` filter
4. **Result**: No duplicates - listings appear in only ONE section

**Implementation**:
- `VIPSectionProvider` wraps `HomeView` to provide context
- `FilteredVIPSection` calls `setVipSectionListingIds()` with its listing IDs
- `FilteredRegularSection` reads `vipSectionListingIds` and passes to API as `excludeListingIds`
- Backend filters: `WHERE listing.id NOT IN (:...excludeIds)`

**Which Promoted Listings Appear in Elanlar Section?**
- **VIP + Premium**: Only those NOT shown in VIP Elanlar section (remaining ones after first ~8)
- **Highlight**: ALL Highlight listings (not shown in VIP Elanlar section)
- **Regular**: ALL Regular listings

### SQL Query Example
```sql
-- Elanlar section: NO promotion priority, mix all types together
-- Exclude listings already shown in VIP Elanlar section
WHERE listing.id NOT IN ('id1', 'id2', ..., 'id8')  -- IDs from VIP section

ORDER BY
  listing.publishedAt DESC    -- Most recent first (or user-selected sort)
  -- No promotion_priority ordering - all types mixed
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
| Exclude VIP+Premium | `excludeVIPAndPremium` | Exclude VIP + Premium (for Elanlar section, keeps Highlight + Regular) |
| Skip Promotion Priority | `skipPromotionPriority` | Mix all types together, order by sort field only (bina.az Elanlar section) |
| Exclude Listing IDs | `excludeListingIds` | Exclude specific listing IDs (prevents duplicates with VIP Elanlar section) |
| Only Recently Promoted | `onlyRecentlyPromoted` | Only show promoted listings that were recently promoted (last 30 days) |
| Recently Promoted Days | `recentlyPromotedDays` | Days threshold for "recently promoted" filter (default: 30) |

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
| `apps/public/src/modules/listings/contexts/VIPSectionContext.tsx` | Context to share VIP section listing IDs (prevents duplicates) |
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
