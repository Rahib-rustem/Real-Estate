# View: Agencies & Complexes

> Complete reference for agency pages, residential complex pages, user profiles, and business application.

**Source:** `apps/public/src/app/agencies/`, `apps/public/src/app/complexes/`, `apps/public/src/app/profile/`, `modules/agencies/`

---

## Table of Contents

1. [Routes Overview](#1-routes-overview)
2. [Agencies List Page](#2-agencies-list-page)
3. [Agency Detail Page](#3-agency-detail-page)
4. [Complexes List Page](#4-complexes-list-page)
5. [Complex Detail Page](#5-complex-detail-page)
6. [Owner/Agent Profile Page](#6-owneragent-profile-page)
7. [API Integration](#7-api-integration)

---

## 1. Routes Overview

| Route | Page | Type | Description |
|-------|------|------|-------------|
| `/agencies` | `app/agencies/page.tsx` | Client | All agencies list |
| `/agencies/[agencyId]` | `app/agencies/[agencyId]/page.tsx` | Server → Client | Agency detail with listings |
| `/complexes` | `app/complexes/page.tsx` | Client | All complexes with search/sort |
| `/complexes/[id]` | `app/complexes/[id]/page.tsx` | Client | Complex detail with plans, listings, map |
| `/profile/[ownerId]` | `app/profile/[ownerId]/page.tsx` | Server → Client | Public owner/agent profile |

---

## 2. Agencies List Page

**Route:** `/agencies`

### State
```typescript
agencies: TopAgency[]
loading: boolean
```

### API Call
- `getAllAgencies()` — fetches all active agencies

### UI Layout
- Grid: 1 column (mobile) → 2 columns (sm) → 3 columns (lg)
- Loading: 8 skeleton cards with pulse animation

### Agency Card

| Element | Content |
|---------|---------|
| Logo | Agency logo or gradient circle with building icon |
| Name | Agency name |
| Listing count | Total published listings |
| Description | Truncated agency description |
| Button | "View Agency" → `/agencies/{agencyId}` |

### Empty State
"Hec bir agentlik tapilmadi"

---

## 3. Agency Detail Page

**Route:** `/agencies/[agencyId]`

### Hook: `useAgency`

```typescript
Returns: {
  agency: any;
  listings: ListingResponse[];
  loading: boolean;
  error: boolean;
  errorMessage: string;
}
```

**API Calls:**
1. `getAgency(agencyId)` — agency data
2. `getAgencyListings(agencyId)` — listings (error caught gracefully)

### Page Sections

#### 1. Preview Banner (inactive agencies)
Yellow banner: "Onizleme rejimi - Bu sehife hele derc olunmayib ve yalniz size gorunur"

#### 2. Banner Section
- Full-width banner image (h: 256/320/384px responsive)
- Logo overlay (top-right) with agency name
- Services text overlay (bottom-right):
  - "Menzillerin ve evlerin satisi / icaresi"
  - "Yatirim / investisiya / huquq uzre meslehetlesme ve musayiet"
  - "Gelirli dasinmaz emlak"
  - "0% komissiya alicilar ucun"

#### 3. Agency Information Card

**Left Panel:**
- Logo (80x80) or initials fallback
- Agency name + "dasinmaz emlak agentliyi"
- View count: "7073 baxis"
- Description
- Working hours (clock icon)
- Listing count button

**Right Panel (w-64):**
- Green "Nomreni goster" button (toggles phone display)
- Address with location icon

#### 4. Property Type Filters

| Filter | Label (AZ) |
|--------|-----------|
| All | Butun bolmeler |
| Rent | Kiraye |
| Sale | Satis |
| New Construction | Yeni tikilililer |
| Houses | Heyet evleri/Bag evleri |

Active: green background (bg-green-600)

#### 5. Listings Sections
- Separated by listing type (Sale/Rent)
- Each section: header with count + "Butun X teklafe baxmaq" button
- 4-column responsive grid of `ListingCard`

### Empty State
"Bu agentlikden hele elan yoxdur."

---

## 4. Complexes List Page

**Route:** `/complexes`

### State
```typescript
complexes: ResidentialComplex[]
filteredComplexes: ResidentialComplex[]
loading: boolean
searchQuery: string
sortBy: 'pricePerM2' | 'totalPrice' | 'date'
```

### Search & Filter

**Search:** Filters by nameAz, name, developerName, address, city

**Sort Options:**
| Button | Label (AZ) | Logic |
|--------|-----------|-------|
| Price/m² | 1 m² qiymeti | Average of priceRangeMin/Max |
| Total Price | Umumi qiymet | priceRangeMin |
| Date | Tarix | createdAt DESC |

### UI Layout
- Search bar with icon
- Filter toggle group + sort dropdown + "Xeritede baxmaq" button
- Grid: 2/3/4 columns (responsive)
- Loading: 8 skeleton cards (h-96)

### Complex Card

| Element | Content |
|---------|---------|
| Image | Cover image (aspect 460/345) or gradient fallback |
| Price | "XXXm-den" or "Qiymet mueyyen edilmeyib" |
| Name | nameAz or name |
| Developer | Developer name with building icon |
| Location | City, district, address with pin icon |
| Year | Completion year with key icon |

### Empty State
"Hec bir yasayis kompleksi tapilmadi"

---

## 5. Complex Detail Page

**Route:** `/complexes/[id]`

### State
```typescript
complex: ResidentialComplex | null
listings: ListingResponse[]
loading: boolean
selectedImageIndex: number
mapView: 'map' | 'satellite'
planFilter: 'all' | '1' | '2' | '3' | '4' | '5' | '6'
listingFilter: 'all' | '1' | '2' | '3' | '4' | '5' | '6'
showFullDescription: boolean
showPhone: boolean
planPage: number
listingPage: number
selectedPlan: PlanItem | null
listingSort: 'date' | 'area_asc' | 'price_asc' | 'price_desc'
```

### Page Sections

#### 1. Preview Banner
Yellow warning banner (if status !== 'active')

#### 2. Breadcrumb
"Yasayis kompleksleri" → Complex name

#### 3. Image Gallery

**Left (2/3):** Main image (500px) with arrows, location overlay, action buttons
**Right (1/3):** 2 thumbnails (240px each), "Butun sekiller" overlay

#### 4. Plans Summary
Horizontal list: "X otaqlilar XXXm-den" per room type

#### 5. Two-Column Layout

**Left Column (2/3):**

| Card | Header Color | Content |
|------|-------------|---------|
| Project Overview | Indigo-purple gradient | Developer, stats (korpus/mertebe/menzil), financing info |
| Parameters | Emerald-teal gradient | 2-col grid: completion year, buildings, apartments, elevators, floors, apts/floor |
| General Info | Amber-orange gradient | Toggle: 300 chars preview → full description (developer + complex + location) |
| Location Map | Cyan-blue gradient | Google Maps iframe (h-96), map/satellite toggle |

**Right Column (1/3, sticky):**

Contact box: logo, name, area range, price, completion year, working hours, address, "Nomreni goster" button (masked format: `*XX••`)

#### 6. Plans Table Section
- Blue-indigo gradient header
- Room type filters with min price per type
- Table: Plan image, Area, Price (+ price/m²), Repair type, Bathrooms, Balcony
- Row click → Plan details modal
- Pagination (6/page)

#### 7. Listings Section
- Header with count badge + sort dropdown
- Room type filters (from actual listings)
- 4-column grid of `ListingCard`
- Pagination (6/page)

#### 8. Plan Details Modal
Full-screen overlay with:
- Floor plan image + thumbnail
- Room count + area
- Price + price/m²
- Repair type, bathrooms, balcony
- "Nomreni goster" button

### Helper Functions

| Function | Purpose |
|----------|---------|
| `formatPrice(price)` | No decimals: "123 456" |
| `formatPriceWithDecimal(price)` | 2 decimals |
| `getRepairTypeText(listing?, plan?)` | Returns: Qara suvaq, Ag suvaq, Tam temirli, Temirli |
| `maskPhoneNumber(phone)` | Returns: "*XX••" |

---

## 6. Owner/Agent Profile Page

**Route:** `/profile/[ownerId]` — Server Component → Client Component

### Server-Side Data Fetching

```
1. Fetch listings for ownerId (status: PUBLISHED)
2. Get owner from first listing
3. Determine user type:
   - Check owner.userType === 'agent'
   - Check if ANY listing has ownerType === 'agent' (primary indicator)
4. Determine display name:
   - Agent: agencyName or mobile number
   - Owner: contactName or mobile number
```

### Profile Component

**Component:** `shared/components/profiles/OwnerProfile.tsx`

### Sections

#### 1. Banner (Agent only)
Full-width image (h-64/80) with gradient overlay

#### 2. Profile Info Card

**Left:**
- Photo/logo (32x32 rounded) or gradient initials circle
- Display name (3xl)
- Subtitle: "Dasinmaz emlak agentliyi" or "Mulkiyyetci"
- Listing count badge

**Right:**
- Description (agent: agency description)
- Working hours (agent only)
- Address (agent only, clickable → Google Maps)

#### 3. Category Filters
- "Butun bolmeler (X)" with total count
- Individual categories (only if count > 0)
- "Kiraye (X)" / "Satis (X)" buttons
- Active: blue background (bg-primary-600)

#### 4. Listings Grid
- 4-column responsive grid
- Uses `ListingCard` component
- Empty: "Bu {agentliye|mulkiyyetciye} aid hec bir elan tapilmadi."

### Loading State
Skeleton: banner placeholder + avatar + text bars + 8 listing card placeholders

---

## 7. API Integration

### Agency APIs

| Function | Description |
|----------|-------------|
| `getAllAgencies()` | List all active agencies |
| `getAgency(id)` | Agency detail |
| `getAgencyListings(id)` | Agency's published listings |

### Complex APIs

| Function | Description |
|----------|-------------|
| `getResidentialComplexes()` | List all complexes |
| `getResidentialComplex(id)` | Complex detail |
| `getResidentialComplexListings(id)` | Complex's published listings |
| `getFeaturedResidentialComplexes()` | Featured complexes (homepage) |

### Profile APIs

| Function | Description |
|----------|-------------|
| `getListings({ ownerId, status: 'published' })` | Owner's published listings |

---

**Last Updated:** February 2026
