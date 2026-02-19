# TODO: Public Frontend

## Completed

| # | Task | Status | Notes |
|---|------|:------:|-------|
| 1 | Homepage with VIP Elanlar + Elanlar sections | DONE | bina.az style |
| 2 | Full filter bar (category, type, price, rooms, area, cities) | DONE | |
| 3 | Map search view (split-view, Google Maps) | DONE | Feb 2026 |
| 4 | Custom price markers + grid clustering | DONE | No external library |
| 5 | Mobile bottom sheet for map | DONE | 3 snap states |
| 6 | Listing detail page | DONE | Gallery, details, map, contact |
| 7 | Create listing multi-step form | DONE | |
| 8 | Cabinet (dashboard) with tabs | DONE | Listings, packages, balance, profile |
| 9 | Promotion purchase modal | DONE | 3 payment methods |
| 10 | Balance top-up modal | DONE | |
| 11 | Agency/complex list + detail pages | DONE | |
| 12 | Login/register with OTP | DONE | |
| 13 | Favorites page | DONE | |
| 14 | Static pages (about, FAQ, terms, privacy, contact) | DONE | |

## TODO

| # | Task | Priority | Location | Description |
|---|------|:--------:|----------|-------------|
| 1 | SEO optimization (meta tags, structured data) | P1 | `app/layout.tsx`, all pages | Add proper Open Graph tags, JSON-LD structured data for listings, sitemap.xml generation |
| 2 | Performance optimization (image lazy loading, code splitting) | P1 | All pages | Audit Core Web Vitals, optimize LCP/CLS/FID |
| 3 | Responsive design audit | P1 | All components | Test all pages on mobile/tablet, fix layout issues |
| 4 | Error states and loading skeletons | P2 | All pages | Add proper loading states, error boundaries, empty states |
| 5 | Listing edit page | P2 | `app/create/page.tsx` | Currently may share create form. Verify edit flow works with pre-populated data |
| 6 | User messaging system | P2 | New module | Chat between listing owner and interested buyer (entity: UserCommunication exists) |
| 7 | Notification center UI | P2 | Header component | Bell icon with dropdown showing recent notifications, unread count |
| 8 | Accessibility (a11y) audit | P3 | All components | ARIA labels, keyboard navigation, screen reader support |
