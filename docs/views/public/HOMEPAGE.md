# View: Homepage

> Complete reference for the public homepage — sections, filter system, map search, URL routing, and responsive design.

**Source:** `apps/public/src/app/page.tsx`, `modules/listings/views/HomeView.tsx`, `modules/listings/components/home/`, `modules/homepage/components/`

---

## Table of Contents

1. [Architecture](#1-architecture)
2. [Page Entry Point](#2-page-entry-point)
3. [HomeView Orchestrator](#3-homeview-orchestrator)
4. [Homepage Sections (No Filters)](#4-homepage-sections-no-filters)
5. [Filtered Sections (Filters Applied)](#5-filtered-sections-filters-applied)
6. [Filter Bar](#6-filter-bar)
7. [Advanced Filters Modal](#7-advanced-filters-modal)
8. [Location Selection](#8-location-selection)
9. [Filter Chips](#9-filter-chips)
10. [Quick Category Buttons](#10-quick-category-buttons)
11. [Map Search View](#11-map-search-view)
12. [URL Sync & SEO-Friendly Routing](#12-url-sync--seo-friendly-routing)
13. [Custom Hooks](#13-custom-hooks)
14. [Filter State & Types](#14-filter-state--types)
15. [Responsive Design](#15-responsive-design)
16. [Performance Optimizations](#16-performance-optimizations)
17. [User Flows](#17-user-flows)

---

## 1. Architecture

```
app/page.tsx (Server Component)
    │
    ├── SEO: WebSite + Organization JSON-LD schemas
    ├── Dynamic import: HomeView (SSR enabled)
    └── Suspense fallback: HomePageSkeleton
            │
            ▼
HomeView.tsx (Client Component — Central Hub)
    │
    ├── useHomeFilters()       → Filter state management
    ├── useHomeUI()            → Modal/dropdown/view state
    ├── useHomeListings()      → Data fetching + pagination
    ├── useHomeEffects()       → Effect orchestration
    ├── useUrlSync()           → URL ↔ filter sync
    └── useLocations()         → Cities, districts, metro, landmarks
            │
            ▼
    ┌───────────────────────────────────────────┐
    │  No Filters Applied (pathname === '/')     │
    │  ├── ResidentialComplexes                  │
    │  ├── AgencyListings                        │
    │  └── PremiumListings (FEATURED only)       │
    ├───────────────────────────────────────────┤
    │  Filters Applied (hasFilters === true)      │
    │  ├── FilteredVIPSection (VIP+Premium, 8)   │
    │  └── FilteredRegularSection (all, sorted)  │
    └───────────────────────────────────────────┘
```

---

## 2. Page Entry Point

**File:** `apps/public/src/app/page.tsx`

| Feature | Detail |
|---------|--------|
| Component | `Home` (Server Component) |
| Code splitting | `dynamic(() => import(...HomeView), { ssr: true })` |
| Loading | `HomePageSkeleton` — 3 sections x 4 cards, responsive grid |
| SEO | WebSite schema (search action) + Organization schema (logo, contact, social) |

### Skeleton Layout

```
Mobile:  2 columns
Tablet:  3 columns
Desktop: 4 columns
```

Each skeleton section: animated pulse bars for title + 4 card placeholders.

---

## 3. HomeView Orchestrator

**File:** `modules/listings/views/HomeView.tsx`

The central hub that coordinates all homepage functionality through custom hooks.

### State Architecture

```typescript
// From useHomeFilters()
filter: FilterState                        // All filter values
listingTypeFilter: 'sale' | 'rent' | null  // Listing type toggle
hasFilters: boolean                        // Computed: any non-default filter active

// From useHomeUI()
showFilters: boolean          // Advanced filters modal
showLocation: boolean         // Location modal
showCityModal: boolean        // City selection modal
showRooms: boolean            // Rooms dropdown
showPrice: boolean            // Price dropdown
showListingType: boolean      // Listing type dropdown
showCategory: boolean         // Category dropdown
locationTab: 'rayon' | 'metro' | 'nisangah'
selectedLocations: string[]
viewMode: 'list' | 'map'     // List or map view

// From useHomeListings()
listings: ListingResponse[]
loading: boolean
loadingMore: boolean
error: string | null
currentPage: number
totalPages: number
totalCount: number
hasMore: boolean
```

### Rendering Logic

```
if (viewMode === 'map')
    → <Suspense><MapSearchView /></Suspense>   // Lazy loaded

else if (!hasFilters)
    → <ResidentialComplexes />
    → <AgencyListings />
    → <PremiumListings />

else (hasFilters)
    → <FilteredVIPSection />
    → <FilteredRegularSection />
```

---

## 4. Homepage Sections (No Filters)

### 4.1 Residential Complexes

**Component:** `modules/homepage/components/ResidentialComplexes.tsx`

| Property | Value |
|----------|-------|
| Data source | `getFeaturedResidentialComplexes()` |
| Grid | 2/3/3/4 columns (responsive) |
| Card fields | Cover image, price range ("X₼-dən"), name, developer, city, district, completion year |
| Click action | Navigate to `/complexes/{id}` |
| Image aspect | 3:2 (mobile), 4:3 (desktop) |

### 4.2 Agency Listings

**Component:** `modules/homepage/components/AgencyListings.tsx`

| Property | Value |
|----------|-------|
| Data source | `getAllAgencyListings()` — shuffled |
| Grid | 2/3/3/4 columns (responsive) |
| Count | Responsive: 2 (mobile), 3 (tablet), 4 (desktop) |
| Click action | Navigate to `/agencies` |

### 4.3 Premium Listings

**Component:** `modules/homepage/components/PremiumListings.tsx`

| Property | Value |
|----------|-------|
| Data source | `getPremiumListings(12)` |
| Promotion filter | FEATURED type only |
| Grid | 2/3/3/4 columns (responsive) |
| Max items | 12 listings |

---

## 5. Filtered Sections (Filters Applied)

### 5.1 Filtered VIP Section

**Component:** `modules/listings/components/FilteredVIPSection.tsx`

| Property | Value |
|----------|-------|
| Data source | Mixed VIP (`TOP_PLACEMENT`) + Premium (`FEATURED`) |
| Display count | 8 items |
| Pool size | Fetches 15, randomly selects 8 |
| Ordering | `publishedAt DESC` (NOT by promotion tier) |
| Deduplication | Shares IDs with FilteredRegularSection |
| "More" link | "Daha cox" → `/items/vipped` |

**Randomization:** Fair exposure system — fetches larger pool, shows random subset. Different on each page load.

### 5.2 Filtered Regular Section

**Component:** `modules/listings/components/FilteredRegularSection.tsx`

| Property | Value |
|----------|-------|
| Data source | ALL listings (VIP, Premium, Highlight, Regular) mixed |
| Ordering | User-selected sort (default: `publishedAt DESC`) |
| Exclusion | Excludes IDs shown in VIP section |
| Promotion window | Only recently promoted (last 30 days) |
| Per page | 20 items |

**Sort Options:**

| Label (AZ) | Sort |
|-------------|------|
| Tarix uzre | `publishedAt DESC` (default) |
| Artan sahe uzre | `area ASC` |
| Azalan sahe uzre | `area DESC` |
| Artan qiymet uzre | `price ASC` |
| Azalan qiymet uzre | `price DESC` |

---

## 6. Filter Bar

**Component:** `modules/listings/components/home/FilterBar/FilterBar.tsx`

### Inline Dropdowns

| Dropdown | Options | Multi-select |
|----------|---------|:------------:|
| Listing Type | Alis (Sale) / Kiraye (Rent) | No |
| Category | Yeni tikili, Kohne tikili, Heyet evi, Ofis, Qaraj, Torpaq, Obyekt | No |
| Rooms | 1, 2, 3, 4, 5+ | Yes |
| Price | Min/Max range inputs | No |

### Buttons

| Button | Action |
|--------|--------|
| Location | Opens CityModal or LocationModal |
| "Filtrler" | Opens AdvancedFilters modal (count badge shown) |
| "Xeritede" / "Siyahi" | Toggles viewMode between list/map |
| "Axtar" | Triggers search |

### Styling

- White background, gray border, rounded-xl, shadow-sm
- Primary-900 accent color
- Mobile: stacked flex-wrap
- Desktop: horizontal flex

---

## 7. Advanced Filters Modal

**Component:** `modules/listings/components/AdvancedFilters.tsx`

### Sections

| # | Section (AZ) | Fields | Condition |
|---|-------------|--------|-----------|
| 1 | Yerlesme | City + Districts/Townships/Metro/Landmarks | Always |
| 2 | Alqi-satqi novu | Sale / Rent toggle | Always |
| 3 | Emlakin novu | 7 property category buttons | Always |
| 4 | Ofis novu | Biznes merkezi / Ev-Menzil / Villa | Category = Office |
| 5 | Qiymet | Min/Max + Cixaris/Ipoteka checkboxes | Sale only for checkboxes |
| 6 | Otaq sayi | 1, 2, 3, 4, 5+ circular buttons | Not for land/garage |
| 7 | Temir | Any / Renovated / Not Renovated | Not for land/garage |
| 8 | Kiraye novu | Gunluk / Uzunmuddatli | Rent only |
| 9 | Sahe | Min/Max m² (or sot for land) | Always |
| 10 | Mertebe | Min/Max + Exclude first/top / Only top | Apartments only |
| 11 | Satici | Only developers checkbox | Sale only |
| 12 | Elanin nomresi | Text input (listing ID) | Always |

### Footer

- **Sifirla** — Reset all filters
- **Elanlari goster (X)** — Close modal + apply filters (shows real-time count)

### Dynamic Count

- 300ms debounced API call as filters change
- Shows live result count on "Elanlari goster" button

---

## 8. Location Selection

### City Modal

**Component:** `modules/listings/components/CityModal.tsx`

| Section | Content |
|---------|---------|
| Search | Filter cities by name |
| Populyar | 10 cities in 3-column grid |
| Butun seherler | All cities in 5-column grid |

**Behavior:** Single selection. If city has districts → auto-opens LocationModal. If no districts → closes.

### Location Modal

**Component:** `modules/listings/components/LocationModal.tsx`

| Tab | Content | Available |
|-----|---------|-----------|
| Rayon | Districts + townships (hierarchical checkboxes) | All cities with districts |
| Metro | Metro stations (flat checkboxes) | Baki only |
| Nisangah | Landmarks (flat checkboxes) | Baki only |

**Features:**
- Search filter for locations
- Hierarchical selection (district + all townships)
- Selected chips at top
- 4-column grid layout
- Districts/townships stored by **name**, metro/landmarks by **ID**

---

## 9. Filter Chips

**Component:** `modules/listings/components/FilterChips.tsx`

| Chip Type | Style | Removable |
|-----------|-------|:---------:|
| Category | Primary-900 gradient | Yes |
| City (non-default) | White with border | Yes |
| Rooms | Primary-900 gradient | Yes |
| Price range | Primary-900 gradient | Yes |
| District/Township | Primary-900 gradient | Yes |
| Metro | Blue gradient | Yes |
| Landmark | Green gradient | Yes |
| Title deed | Emerald | Yes |
| Mortgage | Blue | Yes |
| Renovation | Amber | Yes |
| Developers only | Purple | Yes |

Only shows non-default filters (hides Baki city, default category).

---

## 10. Quick Category Buttons

**Component:** `modules/listings/components/QuickCategoryButtons.tsx`

7 visual category buttons with icons:

| Button | Category | Style |
|--------|----------|-------|
| Yeni tikili | `NEW_CONSTRUCTION` | Gradient + scale on active |
| Kohne tikili | `APARTMENTS` | |
| Heyet evi/Bag evi | `HOUSES` | |
| Ofis | `COMMERCIAL` (office) | |
| Qaraj | `COMMERCIAL` (garage) | |
| Torpaq | `LAND` | |
| Obyekt | `COMMERCIAL` (object) | |

Click navigates to category-specific URL.

---

## 11. Map Search View

**Toggle:** "Xeritede" button in FilterBar. Lazy loaded via `React.lazy()`.

### Desktop Layout

```
┌─────────────────────────────────────────────────┐
│  FilterBar (full width)                          │
├──────────────┬──────────────────────────────────┤
│  Sidebar     │  Google Map                       │
│  (380px)     │  (flex-1)                         │
│              │                                    │
│  Scrollable  │  Custom price markers             │
│  listing     │  Grid-based clustering            │
│  cards       │  Info windows                     │
│              │                                    │
│  Count +     │  Debounced bounds tracking        │
│  skeletons   │  (500ms idle event)               │
│              │                                    │
└──────────────┴──────────────────────────────────┘
```

### Mobile Layout

```
┌─────────────────────────┐
│  Google Map (full screen)│
│                          │
│                          │
│                          │
├──────────────────────────┤
│  Bottom Sheet            │
│  ├── Collapsed (60px)    │  ← Drag handle + count
│  ├── Peek (200px)        │  ← Horizontal scroll cards
│  └── Expanded (70vh)     │  ← Full vertical scroll
└──────────────────────────┘
```

### Custom Price Markers

`google.maps.OverlayView` subclass — no external packages.

| State | Style |
|-------|-------|
| Default | Dark bg (#1a1a2e), white text, 12px bold, rounded-md |
| Highlighted | Red bg (#e53e3e), `scale(1.15)`, z-index 1000 |
| Price format | `150K₼` (>=1000) or `500₼` (<1000) |

### Grid-Based Clustering

- `map.getProjection().fromLatLngToPoint()` → pixel-space bucketing (gridSize=60)
- Single listing → price marker
- Multiple listings → cluster circle with count
- Recalculates on zoom change

### Interaction Flow

| Action | Result |
|--------|--------|
| Marker click | Info window opens, sidebar scrolls to card |
| Card hover | Marker turns red + scales up |
| Card click | Info window + map centers on marker |
| Map pan/zoom | Debounced bounds → re-fetch → update markers + sidebar |

### Performance

| Technique | Detail |
|-----------|--------|
| Debounce | 500ms after map `idle` event |
| Significance check | Skip if bounds moved <0.5% of viewport |
| Stale discard | Incrementing request ID, ignore older responses |
| Marker pooling | `Map<string, OverlayView>` — only add/remove delta |
| API limit | 100 items per map request |

---

## 12. URL Sync & SEO-Friendly Routing

**Hook:** `modules/listings/hooks/useUrlSync.ts`

### URL Format (bina.az style)

```
/{city}/{metro-or-landmark?}/{listingType}/{category}/{subcategory?}/{rooms?}
```

### Examples

| URL | Filters |
|-----|---------|
| `/baki/alqi-satqi/menziller/yeni-tikili/2-otaqli` | Baki, sale, new construction, 2 rooms |
| `/gence/kiraye/heyet-evleri` | Ganja, rent, houses |
| `/baki/ehmedli/alqi-satqi/menziller` | Baki, Ahmadli metro, sale, apartments |
| `/baki/alqi-satqi/ofisler?has_repair=true` | Baki, sale, offices, renovated |

### Query Parameters

| Param | Type | Description |
|-------|------|-------------|
| `room_ids[]` | number[] | Room filter (multi-select) |
| `price_from`, `price_to` | number | Price range |
| `floor_first`, `floor_last` | boolean | Exclude first/last floor |
| `has_bill_of_sale` | boolean | Title deed filter |
| `has_mortgage` | boolean | Mortgage filter |
| `only_residences` | boolean | Developers only |
| `has_repair` | boolean | Renovation filter |
| `metro_ids[]` | string[] | Metro station IDs |
| `landmark_ids[]` | string[] | Landmark IDs |
| `view` | `map` | Map view mode |

### Sync Direction

```
URL change → parsePathname() → update FilterState → trigger API call
Filter change → buildPathname() → update URL → no duplicate API call
```

---

## 13. Custom Hooks

| Hook | File | Purpose |
|------|------|---------|
| `useHomeFilters` | `hooks/home/useHomeFilters.ts` | Filter state + `hasActiveFilters()` |
| `useHomeUI` | `hooks/home/useHomeUI.ts` | Modal/dropdown/viewMode state |
| `useHomeListings` | `hooks/home/useHomeListings.ts` | Listings fetch + client-side refinement |
| `useHomeEffects` | `hooks/home/useHomeEffects.ts` | Effect orchestration (debounce, initial load) |
| `useUrlSync` | `hooks/useUrlSync.ts` | URL ↔ filter two-way sync |
| `useLocations` | `hooks/useLocations.ts` | Cities, districts, metro, landmarks |
| `useListings` | `hooks/useListings.ts` | Core fetch logic + pagination |

### useHomeEffects — Effect Orchestration

| Effect | Behavior |
|--------|----------|
| Initial load | Wait for URL parse → load page 1 |
| Filter changes | 500ms debounce → reload |
| Modal closing | Skip API call (URL already updated) |

**Refs used:** `debounceTimeoutRef`, `previousFilterRef`, `loadListingsRef`, `initialLoadTriggeredRef`, `isInitialLoadInProgressRef`

---

## 14. Filter State & Types

**File:** `modules/listings/types.ts`

```typescript
interface FilterState {
  search: string;
  cities: string[];
  listingType: 'sale' | 'rent';
  propertyCategory: PropertyCategory | null;  // null = both
  commercialType?: 'office' | 'garage' | 'object' | null;
  officeType?: 'business_center' | 'house_apartment' | 'villa' | null;
  minPrice?: number;
  maxPrice?: number;
  rooms?: (number | '5+')[];
  sortBy?: 'createdAt' | 'price' | 'area' | 'pricePerSquareMeter';
  sortOrder?: 'asc' | 'desc';
  district?: string;              // Comma-separated names
  metroStationIds?: string[];
  landmarkIds?: string[];
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  renovation?: 'any' | 'renovated' | 'not_renovated';
  rentalType?: 'daily' | 'long_term' | null;
  minArea?: number;
  maxArea?: number;
  minLandAreaSot?: number;
  maxLandAreaSot?: number;
  minFloor?: number;
  maxFloor?: number;
  excludeFirstFloor?: boolean;
  excludeTopFloor?: boolean;
  onlyTopFloor?: boolean;
  onlyDevelopers?: boolean;
  listingId?: string;
  swLat?: number;  // Map bounding box
  swLng?: number;
  neLat?: number;
  neLng?: number;
}
```

### Default Filters

```typescript
{
  listingType: 'sale',
  propertyCategory: null,  // Both old + new construction
  sortBy: 'publishedAt',
  sortOrder: 'desc',
  renovation: 'any',
}
```

### Constants

```typescript
ITEMS_PER_PAGE = 20
ROOM_OPTIONS = [1, 2, 3, 4]  // 5+ handled separately
```

---

## 15. Responsive Design

### Breakpoints (Tailwind)

| Breakpoint | Width | Grid Columns |
|------------|-------|:------------:|
| Default (mobile) | < 640px | 2 |
| `sm` | >= 640px | 2-3 |
| `md` | >= 768px | 3 |
| `lg` | >= 1024px | 4 |
| `xl` | >= 1280px | 4 |

### Component Behavior

| Component | Mobile | Desktop |
|-----------|--------|---------|
| FilterBar | Stacked, flex-wrap | Horizontal flex |
| FilterChips | Flex-wrap, full width | Flex-wrap |
| Modals | Full-width | Max-width centered |
| Cards | Aspect 3:2 | Aspect 4:3 |
| Map view | Full screen + bottom sheet | Split sidebar + map |

---

## 16. Performance Optimizations

| Optimization | Implementation |
|-------------|----------------|
| Code splitting | `React.lazy()` for HomeView and MapSearchView |
| Skeleton loading | Prevents layout shifts during data fetch |
| Filter debounce | 500ms for filter changes, 300ms for search input |
| Pagination | 20 items per page, "Load more" button |
| Request deduplication | `isLoadingRef` prevents parallel identical requests |
| VIP randomization | Random subset from pool ensures fair exposure |
| Client-side filtering | Lightweight refinement via `applyClientFilters()` |
| Conditional rendering | Only load sections needed per state |
| Marker pooling | Map markers add/remove delta only, not recreate all |

---

## 17. User Flows

### Flow 1: Default Homepage

```
1. URL: / → Parse as default filters (sale, null category)
2. Load locations (cities, Baki districts, metro, landmarks)
3. Render: ResidentialComplexes + AgencyListings + PremiumListings
4. No VIP or Regular sections shown
```

### Flow 2: Category Filter

```
1. Click "Yeni tikili" quick button
2. Navigate to /baki/alqi-satqi/menziller/yeni-tikili
3. URL parsed → filter.propertyCategory = NEW_CONSTRUCTION
4. Render: FilteredVIPSection (8 items) + FilteredRegularSection
5. Homepage sections hidden
```

### Flow 3: Advanced Filtering

```
1. Click "Filtrler" → Open modal
2. Select filters → Real-time count updates (300ms debounce)
3. Click "X elani goster" → Close, update URL, fetch
4. Render: VIP + Regular sections with applied filters
```

### Flow 4: Location Selection

```
1. Click location button → City modal or location modal
2. Select city → Auto-load districts → Location modal
3. Select districts/townships → "Axtarisa elave et"
4. Update filter.district and metro/landmark IDs
5. Trigger listings reload
```

### Flow 5: Map View

```
1. Click "Xeritede" → viewMode='map', URL: ?view=map
2. Lazy load MapSearchView
3. Map renders with price markers
4. Pan/zoom → debounced bounds → API with swLat/swLng/neLat/neLng
5. Markers + sidebar update
```

---

**Last Updated:** February 2026
