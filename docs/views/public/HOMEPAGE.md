# View: Homepage

## Route: `/` (`apps/public/src/app/page.tsx`)

## Overview

Main landing page with listing sections, filters, and map search toggle.

**Key files:** `modules/homepage/components/`, `modules/listings/views/HomeView.tsx`

## Sections (No Filters Applied)

| # | Section | Component | Data Source |
|---|---------|-----------|-------------|
| 1 | Residential Complexes | `ResidentialComplexes.tsx` | `/api/residential-complexes` |
| 2 | Agency Listings | `AgencyListings.tsx` | `/api/agencies` |
| 3 | VIP Elanlar | `VIPListings.tsx` | `/api/listings/vip` + `/api/listings/premium` |

## Sections (Filters Applied)

| # | Section | Component | Data Source |
|---|---------|-----------|-------------|
| 1 | VIP Elanlar | `FilteredVIPSection.tsx` | VIP + Premium filtered |
| 2 | Elanlar (count) | `FilteredRegularSection.tsx` | All listings with sort |

## VIP Elanlar Section

- Shows VIP + Premium **mixed together** (~8 items)
- **Randomized** on each page reload (fair exposure)
- Fetches pool of 15+ each, randomly selects 8
- IDs shared via `VIPSectionContext` to prevent duplicates in Elanlar

## Elanlar Section

- Shows ALL listings (VIP, Premium, Highlight, Regular) mixed
- **No promotion priority** — ordered by user sort selection
- Excludes VIP section listings via `excludeListingIds`
- Only recently promoted (30-day window) for promoted listings
- Regular listings: no time restriction

## Filter Bar

**Component:** `FilterBar.tsx`

| Filter | UI |
|--------|----|
| Property Category | Tabs (Hamisi, Menzil, Ev/Villa, Torpaq, Kommersiya, Yeni Tikili) |
| Listing Type | Toggle (Satish, Kiraye) |
| Cities | Dropdown |
| Price Range | Min/Max inputs |
| Room Count | Buttons (1-5+) |
| Area Range | Min/Max inputs |
| More Filters | Expandable panel |
| Map Toggle | "Xeritede" / "Siyahi" button |
| Search | "Axtar" button |

## Map Search View

**Toggle:** "Xeritede" button in FilterBar

| Feature | Implementation |
|---------|---------------|
| Desktop layout | Split-view: sidebar (380px) + Google Map (flex-1) |
| Mobile layout | Full-screen map + bottom sheet (collapsed/peek/expanded) |
| Markers | Custom price labels (OverlayView), colors: dark default, red highlighted |
| Clustering | Grid-based in pixel space (gridSize=60), no external library |
| Bounds | Debounced (500ms) `idle` event → API with `swLat/swLng/neLat/neLng` |
| Interaction | Click marker → info window + scroll sidebar; hover card → highlight marker |
| URL sync | `?view=map` parameter |
| Limit | 100 listings per viewport |

**Files:** `modules/listings/components/map/MapSearchView.tsx`, `MapSearchMap.tsx`, `MapSearchSidebar.tsx`, `MapListingCard.tsx`, `MapSearchMobileSheet.tsx`

## URL Sync

All filters synced to URL via `useUrlSync` hook:
- `?view=map` — map mode
- `?propertyCategory=apartments` — category filter
- `?listingType=sale` — sale/rent
- `?cities=Baki` — city
- etc.

## Status: COMPLETE

- Homepage sections ✅
- VIP + Premium mixed section ✅
- Elanlar section with sort ✅
- Full filter bar ✅
- Map search view ✅
- Mobile bottom sheet ✅
- URL sync ✅
- VIP section duplicate prevention ✅
