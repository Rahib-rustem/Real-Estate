# SEO & Non-Blocking Content Audit

**Date:** February 2025  
**Scope:** `apps/public` Next.js application  
**Goal:** Professional SEO best practices + non-blocking content loading without breaking business logic

---

## Executive Summary

| Area | Status | Priority |
|------|--------|----------|
| **SEO - Technical** | Good foundation, gaps exist | Medium |
| **SEO - Content** | Structured data present, homepage issue | High |
| **Non-blocking - Critical pages** | Listing detail OK, Complex/Agency block | High |
| **Non-blocking - Layout** | Font & shell OK | Low |

---

## 1. SEO Audit

### 1.1 What's Already Good

- **Root metadata** (`layout.tsx`): Title template, description, keywords, Open Graph, Twitter Card
- **Robots** (`robots.ts`): Sitemap reference, sensible disallow for private routes
- **Sitemap** (`sitemap.ts`): Listings, agencies, complexes, CMS pages, static pages
- **Structured data**: WebSite, Organization, Listing (Product), Agency (RealEstateAgent), Breadcrumb, ResidentialComplex, ContactPage
- **Per-page metadata**: Listings, agencies, complexes, CMS, create, contact, etc. use `generateMetadata`
- **Canonical URLs**: Set on listing, agency, complex, create pages
- **Image optimization**: Next.js Image with AVIF/WebP, remote patterns
- **Preconnect**: API and fonts in layout head

### 1.2 SEO Gaps & Recommendations

#### High Priority

| Issue | Location | Recommendation |
|-------|----------|----------------|
| **Homepage structured data on client** | `app/page.tsx` is `'use client'` | Move JSON-LD to server: create `app/page.tsx` as server component that renders structured data + `<HomeView />` as client child. Crawlers may not execute JS for JSON-LD. |
| **Complex page: client-only content** | `complexes/[id]/page.tsx` | Content loads in `useEffect` → empty for crawlers. Convert to server component that fetches and passes initial data, or use React Server Components with streaming. |
| **Agency page: client fetches again** | `AgencyView` uses `useAgency` | Server already fetches agency for metadata. Pass `agency` + `listings` as props from server page to avoid duplicate fetch and improve SEO (pre-render content). |
| **Listing page: force-dynamic** | `listings/[id]/page.tsx` | `dynamic = 'force-dynamic'` + `revalidate = 0` prevents caching. Consider `revalidate = 60` (1 min) for published listings to improve TTFB; keep dynamic for view count via API. |

#### Medium Priority

| Issue | Location | Recommendation |
|-------|----------|----------------|
| **Sitemap size** | 10,000 listings in one sitemap | Google recommends max 50,000 URLs. Use sitemap index: `sitemap.xml` → `sitemap-listings.xml`, `sitemap-agencies.xml`, etc. |
| **hreflang / alternates** | `alternates.languages` points to `/az`, `/en`, `/ru` | Verify routes exist. If not using locale routes, remove or fix. Add `hreflang` link tags for proper i18n SEO. |
| **Missing `loading.tsx`** | Some routes | Add `loading.tsx` for: `about`, `contact`, `create`, `packages`, `faq`, `privacy`, `terms`, `login`, `register`, `items/vipped` to avoid layout shift. |
| **FAQ schema** | FAQ page | Add `generateFAQSchema` and render JSON-LD on FAQ page if you have Q&A content. |
| **Article schema** | CMS pages | Add `Article` or `WebPage` schema for CMS pages in `[...slug]`. |

#### Low Priority

| Issue | Location | Recommendation |
|-------|----------|----------------|
| **OG image** | `og-image.png` | Ensure file exists in `public/`. Add `og-image.png` (1200×630) if missing. |
| **Yandex verification** | `NEXT_PUBLIC_YANDEX_VERIFICATION` | Set in production for Azerbaijan/Russia market. |

---

## 2. Non-Blocking Content Audit

### 2.1 Current Behavior

| Page | Data loading | Blocking? | Notes |
|------|--------------|-----------|-------|
| **Home** | Client (HomeView) | No | Dynamic import + Suspense + lazy sections. Good. |
| **Listing detail** | Server (`getListing`) | Yes | Waits for API before render. Has `loading.tsx`. |
| **Agency** | Server (metadata) + Client (useAgency) | Partial | Server fetches for metadata; client fetches again. Skeleton shown. |
| **Complex** | Layout (metadata) + Client (useEffect) | Yes | Layout blocks; page fetches again. Double fetch. |
| **Complex list** | Client | No | Likely client fetch; verify. |
| **Create** | Dynamic import | No | Good. |
| **Cabinet / Dashboard** | Client | No | Auth-gated; skeleton until ready. |
| **Vipped** | Client | No | Suspense + skeleton. |

### 2.2 Non-Blocking Recommendations

#### Critical (Improve LCP & FCP)

1. **Listing detail**
   - Keep server fetch for SEO.
   - Use streaming: wrap main content in `<Suspense>` with `loading.tsx` as fallback so shell (header, footer) renders immediately.
   - Ensure `loading.tsx` matches layout to avoid CLS.

2. **Complex detail**
   - **Option A (preferred):** Convert to server component. Fetch `getResidentialComplex` + `getResidentialComplexListings` on server, pass as props. Remove client fetch. Single source of truth, better SEO.
   - **Option B:** Keep client fetch but pass initial data from layout (layout already fetches). Avoid duplicate request.

3. **Agency**
   - Server page already fetches agency. Pass `agency` and `listings` to `AgencyView` as props.
   - Update `AgencyView` to accept `initialAgency` and `initialListings`; use client fetch only for refresh/pagination.
   - Eliminates loading flash and duplicate API call.

#### Medium (Progressive enhancement)

4. **Font loading**
   - `Inter` uses `display: 'swap'` — good.
   - Consider `font-display: optional` for faster FCP if brand allows brief fallback font.

5. **Header / Footer**
   - Keep synchronous for above-the-fold. Optionally lazy-load footer (below fold) with `dynamic(..., { ssr: false })` if it’s heavy — low impact.

6. **Images**
   - Use `priority` for LCP image (e.g. first listing image).
   - Add `loading="lazy"` for below-fold images (Next/Image does this by default).
   - Ensure `sizes` is set correctly for responsive images.

#### Low

7. **Third-party scripts**
   - Defer analytics, chat, etc. Load after `window.onload` or use `next/script` with `strategy="lazyOnload"`.

---

## 3. Implementation Checklist

### Phase 1: Quick wins (no breaking changes)

- [x] Add `loading.tsx` for routes that lack it (about, contact, create, packages, faq, privacy, terms, login, register, items/vipped)
- [ ] Ensure `public/og-image.png` exists (1200×630)
- [x] Fix homepage: move structured data to server (split server wrapper + client HomeView)
- [x] Add `priority` to LCP image on listing detail

### Phase 2: SEO & data flow

- [x] Agency: Pass server-fetched `agency` + `listings` to `AgencyView` as props
- [x] Complex: Refactor to server component or pass layout data to page to avoid double fetch
- [ ] Listing: Evaluate `revalidate = 60` for published listings (keep view count logic) — *Skipped: view count increments in getListing; caching would undercount. Kept dynamic.*
- [ ] Sitemap: Split into index + sub-sitemaps if URL count grows

### Phase 3: Streaming & performance

- [ ] Listing detail: Use streaming with Suspense for non-blocking shell
- [ ] Add `hreflang` if locale routes are used
- [ ] Add FAQ/Article schema where applicable

---

## 4. File Reference

| File | Purpose |
|------|---------|
| `app/layout.tsx` | Root metadata, font, preconnect |
| `app/page.tsx` | Home — currently client; structured data here |
| `app/listings/[id]/page.tsx` | Listing detail — server, blocking |
| `app/agencies/[agencyId]/page.tsx` | Agency — server fetches, client refetches |
| `app/complexes/[id]/layout.tsx` | Complex layout — server fetch |
| `app/complexes/[id]/page.tsx` | Complex page — client fetch (duplicate) |
| `app/sitemap.ts` | Sitemap generation |
| `app/robots.ts` | Robots rules |
| `shared/utils/structured-data.ts` | JSON-LD helpers |

---

## 5. Testing

- **SEO:** Google Search Console, Rich Results Test, PageSpeed Insights
- **Non-blocking:** Chrome DevTools Performance (LCP, FCP, TBT), Lighthouse
- **Structured data:** [Google Rich Results Test](https://search.google.com/test/rich-results)
- **Crawlers:** Verify JSON-LD in view-source (not only in DOM after JS)
