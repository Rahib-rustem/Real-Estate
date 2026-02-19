# View: Agencies & Complexes

## Routes

| Route | Page | Description |
|-------|------|-------------|
| `/agencies` | `app/agencies/page.tsx` | All agencies list |
| `/agencies/:agencyId` | `app/agencies/[agencyId]/page.tsx` | Agency profile page |
| `/agency/:ownerId` | `app/agency/[ownerId]/page.tsx` | Agency by owner |
| `/complexes` | `app/complexes/page.tsx` | All residential complexes |
| `/complexes/:id` | `app/complexes/[id]/page.tsx` | Complex detail page |
| `/profile/:ownerId` | `app/profile/[ownerId]/page.tsx` | User public profile |
| `/business/apply` | `app/business/apply/page.tsx` | Apply to become agency/complex |

## Agency Profile Page

- Agency info (name, logo, description)
- Agency listings grid
- Contact information
- Agency members list
- Rating/reviews (if implemented)

## Complex Detail Page

- Complex info (name, photos, description)
- Available listings in complex
- Location map
- Amenities
- Contact info

## Business Application Page

**Route:** `/business/apply`

Form fields:
- Service type (Agency / Residential Complex / Individual Agent)
- Company name
- Email
- Description
- Documents (optional)

## Components

| Component | Location | Purpose |
|-----------|----------|---------|
| AgencyCard | `modules/agencies/components/` | Agency card for listings |
| AgencyProfile | `modules/agencies/views/` | Full agency profile |
| ComplexCard | Shared components | Complex card |
| JoinAgencyModal | `modules/agencies/components/` | Request to join agency |

## Join Agency Flow

1. User clicks "Join" on agency page
2. Modal opens with message
3. POST `/api/agencies/:id/join-request`
4. Agency owner gets notification
5. Owner approves/rejects in their cabinet

## Status: COMPLETE

- Agency list page ✅
- Agency profile page ✅
- Complex list page ✅
- Complex detail page ✅
- Business application form ✅
- Join agency flow ✅
- Public profile page ✅
