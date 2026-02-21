# View: Listings

> Complete reference for listing detail, create/edit form, VIP page, and listing cards.

**Source:** `apps/public/src/app/listings/`, `apps/public/src/app/create/`, `apps/public/src/app/items/vipped/`, `modules/listings/`

---

## Table of Contents

1. [Routes Overview](#1-routes-overview)
2. [Listing Detail Page](#2-listing-detail-page)
3. [Listing Creation — Multi-Step Form](#3-listing-creation--multi-step-form)
4. [Form Sections (Step 4)](#4-form-sections-step-4)
5. [Media Upload](#5-media-upload)
6. [OTP Authentication During Creation](#6-otp-authentication-during-creation)
7. [Validation Schema](#7-validation-schema)
8. [VIP Listings Page](#8-vip-listings-page)
9. [Listing Card Component](#9-listing-card-component)
10. [SEO & Structured Data](#10-seo--structured-data)

---

## 1. Routes Overview

| Route | Page | Type | Description |
|-------|------|------|-------------|
| `/listings/[id]` | `app/listings/[id]/page.tsx` | Server | Listing detail with SSR + SEO |
| `/create` | `app/create/page.tsx` | Client | Multi-step listing creation form |
| `/items/vipped` | `app/items/vipped/page.tsx` | Server+Client | VIP + Premium listings page |

---

## 2. Listing Detail Page

**Route:** `/listings/[id]` — Server Component with `force-dynamic` (increments view count)

### Data Flow

```
Server: getListing(id) → generates metadata + structured data → renders ListingDetail
Client: ListingDetail handles gallery, phone reveal, promotion, map
```

### SEO Metadata

- **Title:** `generateListingTitle(listing)` — includes category, rooms, location
- **Description:** `generateListingMetaDescription(listing)` — price, area, key details
- **Keywords:** Property category, listing type, location, rooms
- **Open Graph:** Primary image, price, location
- **Twitter Cards:** Up to 4 images
- **JSON-LD:** RealEstateListing schema + Breadcrumb schema

### Client State

```typescript
currentImageIndex: number      // Gallery navigation
showPhone: boolean             // Toggle phone visibility
ownerListingCount: number      // Owner's total listings
agencyListingCount: number     // Agency's total listings
promotionModalType: string     // Which promotion modal to show
showMapModal: boolean          // Map modal visibility
```

### Page Sections

#### 1. Image Gallery
- Main image with prev/next arrows
- Thumbnail grid (max 9, "+N more" indicator)
- Primary image detection
- Fallback for no images

#### 2. Price Card (Sidebar)
- Large price with ₼ symbol
- Price per m² (sale listings)
- Rental period indicator (daily/monthly)
- Status badges: Cixaris, Ipoteka, Temirli
- "IPOTEKA ILE AL" button (sale only)

#### 3. Owner/Agent Info (3 variations)

| Variation | Shows |
|-----------|-------|
| **Owner** | Name, avatar, "Nomreni goster" button, profile link if >1 listing |
| **Agent (with agency)** | Agent info + agency card (logo, name, description, address, hours) |
| **Agent (no agency)** | Agent info only, profile link if >1 listing |
| **Complex listing** | Complex logo, name, "Yasayis kompleksine kec" link |

#### 4. Property Details Table

| Field | Shown For |
|-------|-----------|
| Category (Menzil, Yeni tikili, etc.) | All |
| Land area (sot) | Houses, land |
| Floor / Total floors | Apartments |
| Title deed (Cixaris) | All |
| Area (m²) | All |
| Room count | Apartments, houses |
| Mortgage (Ipoteka) | Sale listings |
| Renovation status | All except land |

#### 5. Description Section
- `listing.description` or `propertyDetails.additionalInfo`
- Whitespace preserved

#### 6. Location Section
- Full address (street)
- City and district
- "Xeritede bax" button → MapModal (if coordinates) or Google Maps search
- Location tag chips

#### 7. Promotion Section (Sidebar — owner only)
3 promotion buttons:
- Ireli cek (HIGHLIGHT) — 3₼-den
- VIP Elan (FEATURED) — 5₼-den
- Premium Elan (TOP_PLACEMENT) — 7₼-den

Opens `<PromotionModal>` on click.

#### 8. Stats Bar
- View count (locale formatted)
- Last updated date

### Error States
- **Not found:** `<ListingNotFound />` — "Elan movcud deyil" + link to listings
- **Loading:** Skeleton with title, image, sidebar, detail placeholders

---

## 3. Listing Creation — Multi-Step Form

**Route:** `/create` — Client Component

### Step Flow

```
Step 1: Listing Type Selection
    │ Sale or Rent
    ▼
Step 2: Category Selection
    │ 7 categories (Yeni tikili, Kohne tikili, etc.)
    ▼
Step 3: Owner Type Selection
    │ Owner or Agent (skipped for residential complex)
    ▼
Step 4: Full Form
    │ All property details, images, video, price, contact
    ▼
Submit → OTP modal (if not logged in) → Create listing → Upload media → Redirect
```

### Hook: `useCreateListing` (985 lines)

**State:**
```typescript
currentStep: 1 | 2 | 3 | 4
loading, error, fieldErrors
loggedIn, currentUser
showOtpModal, mobileNumber, otp, receivedOtp
listingType: ListingType | null
selectedCategory: PropertyCategory | null
ownerType: OwnerType
rentalType: RentalType
formData: CreateListingFormData
isResidentialComplexCreation: boolean
residentialComplexId: string | null
```

### Form Type Detection

| Flag | Category | Effect |
|------|----------|--------|
| `isSimplifiedForm` | Garage | Min 1 image, area only |
| `isLandForm` | Torpaq | Land area in sot, no rooms/floor |
| `isHouseForm` | Heyet evi | Land area + area, no floor |
| `isOfficeForm` | Ofis | Min 3 images, office type selector |
| `isObjectForm` | Obyekt | Min 3 images, no room count |

### Submission Flow

```
1. Validate form (Zod schema)
2. If not logged in → open OTP modal
3. If logged in → completeListingCreation()
   a. createListing(payload) → returns listing with ID
   b. For each image:
      - generateUploadUrl(listingId, IMAGE, mimeType)
      - uploadFileToS3(uploadUrl, file)
      - completeMediaUpload({ listingId, mediaId, isPrimary })
   c. If video:
      - uploadVideoWithTus(listingId, videoFile, progressCallback, videoEdits)
   d. getCurrentUserFromApi() → refresh user data
   e. Navigate to /cabinet
```

### Post-Creation Status Handling

| Status | Toast | Action |
|--------|-------|--------|
| `published/approved` | Success | Redirect to cabinet |
| `rejected` | Error with reason | Redirect to cabinet |
| `pending` | Info: "Yoxlanisda" | Redirect to cabinet |

---

## 4. Form Sections (Step 4)

### Location Section
- City dropdown (required)
- District dropdown (if city has districts, required)
- Township dropdown (if district has townships, required)
- Address field (GooglePlacesAutocomplete)
- Google Map toggle (pin location)

### Property Details Section

**Varies by type:**

| Type | Fields |
|------|--------|
| Apartment (default) | Room count, Area, Floor, Total floors, Renovation |
| Office | Office type selector, Room count, Area, Renovation |
| Simplified (Garage) | Area only |
| Land | Land area (sot) only |
| House | Room count (optional), Area, Land area (sot), Renovation |
| Object | Area, Renovation |

### Images Section
- Drag & drop upload
- Min images: 1 (simplified), 3 (office/object), 4 (default)
- Max images: 30
- Max size: 10MB per image
- Allowed: jpeg, jpg, png, webp
- Reorder and primary selection

### Video Section (Optional, 1165 lines)

| Feature | Options |
|---------|---------|
| Upload | TUS resumable upload |
| Trim | Start/end time |
| Effects | Cinematic, warm, cool, B&W, vintage, vibrant, soft |
| Adjustments | Brightness, contrast, saturation |
| Text overlay | Position, style |
| Audio | Mute original, add music |
| Transform | Rotate (0/90/180/270), flip, speed (0.25x-4x) |
| Crop | Aspect ratio (16:9, 9:16, 4:3, 1:1, original) |

### Price Section
- Additional info textarea (3000 chars)
- Rental period toggle (Uzunmuddatli / Gunluk) — rent only
- Price input with ₼ symbol (min 100 AZN)
- Sale checkboxes: Cixaris var, Ipoteka var

### Contact Section
- Owner/Agent type selector
- Name, Email, Phone fields
- Auto-filled from user profile (readonly if populated)
- Agency name (readonly, shown for agents with agency)

---

## 5. Media Upload

### Image Upload (S3 Direct)

```
1. generateUploadUrl(listingId, 'IMAGE', 'image/jpeg')
   → Returns { id: mediaId, uploadUrl: presignedS3Url }

2. uploadFileToS3(presignedUrl, file)
   → Direct PUT to S3

3. completeMediaUpload({ listingId, mediaId, isPrimary: index === 0 })
   → Marks upload complete, sets primary
```

### Video Upload (TUS Resumable)

```
uploadVideoWithTus(listingId, videoFile, onProgress, onError, videoEditsPayload)
    → TUS protocol for large file resumable upload
    → Server-side video processing with edits
    → Returns { mediaId }
```

Partial failure handling: if listing created but media upload fails, shows warning toast but listing still exists.

---

## 6. OTP Authentication During Creation

If the user is not logged in when submitting:

```
1. OTP modal opens
2. Auto-sends OTP to phone number
3. Dev mode: shows OTP code in green banner
4. User enters 6-digit code → auto-submits when complete
5. verifyOtp() → creates account + returns JWT
6. completeListingCreation() → creates listing with new token
7. Redirect to /cabinet
```

### OTP Modal Features
- 2-minute resend cooldown timer
- Clear OTP on error
- Auto-focus on input
- Cancel button closes modal

---

## 7. Validation Schema

**File:** `modules/listings/validation/createListingSchema.ts`

Uses Zod with dynamic requirements:

### Always Required
- `listingType` (SALE/RENT)
- `price` (min 100 AZN)
- `address.city`, `address.street`
- `contactName`, `contactEmail`, `contactPhone`

### Conditional Requirements

| Type | Required Fields |
|------|----------------|
| Apartment | roomCount, area, floor, totalFloors |
| Office | roomCount, area |
| Object | area |
| Garage | area |
| House | area, landAreaSot |
| Land | landAreaSot |
| Rent | rentalType |

### Image Requirements

| Type | Minimum Images |
|------|:--------------:|
| Simplified (garage) | 1 |
| Office / Object | 3 |
| Default (apartment, house) | 4 |

### Phone Validation
- Format: `+994(50/51/55/70/77/99)XXX-XX-XX`
- Skipped if prefilled from system

---

## 8. VIP Listings Page

**Route:** `/items/vipped`

### Features
- Shows only VIP (`TOP_PLACEMENT`) + Premium (`FEATURED`) listings
- Sort dropdown (date, area, price asc/desc)
- Pagination with "Daha cox" button
- Gradient title "VIP Elanlar" (from-vip-start to-vip-end)

### bina.az URL Compatibility

Supports legacy URL params for cross-platform linking:

| Param | Maps To |
|-------|---------|
| `city_id=1` | `cities: ['Baki']` |
| `category_id=2` | `propertyCategory: NEW_CONSTRUCTION` |
| `leased=true` | `listingType: 'rent'` |
| `leased=false` | `listingType: 'sale'` |

Also supports native params: `cities`, `propertyCategory`, `listingType`, `minPrice`, `maxPrice`.

### Empty State
"VIP ve Premium elan tapilmadi." + link to homepage.

---

## 9. Listing Card Component

**File:** `shared/components/listings/ListingCard.tsx`

### UI Elements

| Element | Detail |
|---------|--------|
| Image | Primary media, aspect 3:2 (mobile) / 4:3 (desktop), placeholder fallback |
| Favorite button | Top-left heart icon, toggles state |
| Promotion badge | Top-right: Crown (Premium), Diamond (VIP), Star (Highlight) |
| Source badge | "Kompleks" (green) or "Agentlik" (blue) |
| Price | Bold with rental period |
| Address | City, district |
| Features | Room count, area, floor |
| Timestamp | "Baki, bugun 11:40" |
| Rejection reason | Red banner (if rejected) |

### Impression & Click Tracking

```typescript
// Intersection Observer — when card 50% visible
if (listing.activePromotion) {
  recordPromotionImpression(listing.activePromotion.id);
}

// On card click
if (listing.activePromotion) {
  recordPromotionClick(listing.activePromotion.id);
}
```

### Card Variants

| Variant | Component | Usage |
|---------|-----------|-------|
| Standard | `ListingCard.tsx` | Homepage, search, cabinet |
| Compact | `MapListingCard.tsx` | Map sidebar (horizontal layout, 120x90 image) |

---

## 10. SEO & Structured Data

### Listing Detail Page

| Schema | Content |
|--------|---------|
| RealEstateListing | Price, location, images, description, property type |
| BreadcrumbList | Home → Listings → City → Listing title |

### VIP Page

| Meta | Content |
|------|---------|
| Title | "VIP Elanlar \| Apartments.az" |
| Description | "VIP ve Premium elanlar - yalniz viped elanlar." |

### URL Structure (SEO-friendly)

```
/listings/{uuid}                              → Detail page
/baki/alqi-satqi/menziller/yeni-tikili       → Category page
/items/vipped                                  → VIP page
```

---

**Last Updated:** February 2026
