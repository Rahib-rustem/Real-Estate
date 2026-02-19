# View: Packages & Balance

## Routes

| Route | Page | Description |
|-------|------|-------------|
| `/packages` | `app/packages/page.tsx` | Browse available packages |
| `/promotions` | `app/promotions/page.tsx` | Browse promotion options |

## Packages Page

Shows available packages organized by entity type (Agency, Complex, Individual Agent).

For each package:
- Name, tier badge (Basic/Silver/Gold/Platinum)
- Price (with duration scaling)
- Service balance included
- Listing quota included
- Promotion discount percentage
- Features list
- Purchase button

## Components

| Component | File | Purpose |
|-----------|------|---------|
| PromotionPurchaseModal | `modules/packages/components/PromotionPurchaseModal.tsx` | Promote listing |
| TopUpModal | `modules/packages/components/TopUpModal.tsx` | Top up personal balance |
| PromotionModal | `shared/components/modals/PromotionModal.tsx` | Shared promotion modal |

## Hooks

| Hook | File | Purpose |
|------|------|---------|
| usePackages | `modules/packages/hooks/` | Fetch available packages |
| useMyPackages | `modules/packages/hooks/` | Fetch user's packages |
| useBalance | `modules/packages/hooks/` | Fetch personal/service balance |

## Status: COMPLETE

- Package browsing page ✅
- Package purchase flow ✅
- Top-up modal ✅
- Promotion purchase modal ✅
- Balance display ✅
