# View: Listings

## Routes

| Route | Page | Description |
|-------|------|-------------|
| `/listings/:id` | `app/listings/[id]/page.tsx` | Listing detail |
| `/create` | `app/create/page.tsx` | Create new listing |
| `/items/vipped` | `app/items/vipped/page.tsx` | VIP-only listings page |
| `/[location]/[...slug]` | Dynamic | SEO-friendly listing URLs |

## Listing Detail Page

**Route:** `/listings/:id`

Shows:
- Image gallery (swiper/carousel)
- Price, title, description
- Property details (rooms, area, floor, etc.)
- Address, map (Google Maps)
- Owner info (agent/agency/individual)
- Promotion badge (VIP/Premium/Highlight)
- Contact button (phone reveal)
- Similar listings
- Favorite button

## Create Listing Page

**Route:** `/create`

Multi-step form:
1. Property category selection
2. Listing type (sale/rent)
3. Address (city, district, address line, map pin)
4. Property details (rooms, area, floor, etc.)
5. Price
6. Description
7. Photos upload
8. Preview and submit

**Components:** `modules/listings/views/`, `modules/listings/components/`

## Listing Cards

| Card Type | Component | Usage |
|-----------|-----------|-------|
| Standard | `ListingCard.tsx` | Homepage, search results |
| Compact | `MapListingCard.tsx` | Map sidebar |
| VIP | ListingCard with badge | VIP section |

## VIP-Only Page

**Route:** `/items/vipped`

- Shows only VIP + Premium listings
- Same filters as main page
- Ordered by promotion tier then sort

## Status: COMPLETE

- Listing detail page ✅
- Create listing form ✅
- Listing cards (standard + compact) ✅
- VIP-only page ✅
- Image gallery ✅
- Map on detail page ✅
