# View: Cabinet (User Dashboard)

## Route: `/cabinet` (`apps/public/src/app/cabinet/page.tsx`)

## Overview

User dashboard with tabs for managing listings, packages, promotions, balance, and agency.

**Key files:** `modules/cabinet/views/`, `modules/cabinet/components/`, `modules/cabinet/hooks/`

## Tabs

| Tab | Description | Key Features |
|-----|-------------|-------------|
| **Menim Elanlarim** | My listings | List with status badges, promote/edit/delete actions |
| **Paketlerim** | My packages | Active/expired packages, auto-renewal toggle |
| **Balans** | Personal balance | Balance display, top-up button, transaction history |
| **Agentlik** | Agency management | Agency profile, members, join requests (if agent) |
| **Profil** | User profile | Name, email, phone, avatar |

## My Listings Tab

- Shows all user's listings with status badges (Published, Pending, Expired, etc.)
- Actions per listing:
  - **Promosiya et** — Open promotion modal
  - **Redakte et** — Edit listing
  - **Sil** — Delete listing
- Promotion icons shown on promoted listings (crown/diamond/highlight)

## Promotion Modal

**Component:** `modules/packages/components/PromotionPurchaseModal.tsx`

Flow:
1. Select promotion type (VIP/Premium/Highlight)
2. Shows price (with package discount if applicable)
3. Select payment method (service balance / personal balance / bank card)
4. Click "Promosiya et"
5. If balance sufficient → immediate activation
6. If external → redirect to payment gateway

## Balance Tab

- Shows personal account balance
- Top-up button → `TopUpModal.tsx`
- Transaction history list
- Service balance display (if agency/complex user)

## Packages Tab

- Shows active and expired packages
- Package details: tier, duration, service balance, listing quota
- Auto-renewal toggle
- Purchase new package button

## Status: COMPLETE

- My listings with actions ✅
- Promotion purchase modal ✅
- Balance display + top-up ✅
- Transaction history ✅
- Package management ✅
- Profile editing ✅
