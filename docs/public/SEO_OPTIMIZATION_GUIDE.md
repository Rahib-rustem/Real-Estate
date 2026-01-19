# SEO Optimization Guide - Real Estate Platform

**Last Updated:** January 15, 2026
**Platform:** Next.js 14 App Router
**Target:** Professional, Advanced SEO Implementation

---

## 📋 Table of Contents

1. [Technical SEO Foundation](#technical-seo-foundation)
2. [Real Estate Specific SEO](#real-estate-specific-seo)
3. [Next.js 14 Implementation](#nextjs-14-implementation)
4. [Performance Optimization](#performance-optimization)
5. [Implementation Checklist](#implementation-checklist)

---

## 1. Technical SEO Foundation

### 1.1 Meta Tags Architecture

Every page needs these essential meta tags:

```tsx
// app/layout.tsx or specific page
export const metadata: Metadata = {
  title: {
    template: '%s | Apartments.az',
    default: 'Apartments.az - Azərbaycanda Daşınmaz Əmlak',
  },
  description: 'Bakıda və Azərbaycanda mənzil, ev, villa, ofis, torpaq alqı-satqısı və icarəsi',
  keywords: ['mənzil', 'daşınmaz əmlak', 'ev', 'villa', 'Bakı', 'icarə', 'satış'],
  authors: [{ name: 'Apartments.az' }],
  creator: 'Apartments.az',
  publisher: 'Apartments.az',

  // Open Graph (Facebook, LinkedIn)
  openGraph: {
    type: 'website',
    locale: 'az_AZ',
    url: 'https://apartments.az',
    siteName: 'Apartments.az',
    title: 'Apartments.az - Azərbaycanda Daşınmaz Əmlak',
    description: 'Bakıda və Azərbaycanda mənzil, ev, villa, ofis alqı-satqısı',
    images: [
      {
        url: 'https://apartments.az/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'Apartments.az',
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    title: 'Apartments.az',
    description: 'Azərbaycanda daşınmaz əmlak',
    images: ['https://apartments.az/twitter-image.jpg'],
  },

  // Robots
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Verification
  verification: {
    google: 'your-google-verification-code',
    yandex: 'your-yandex-verification-code',
  },
};
```

### 1.2 Structured Data (JSON-LD)

**Essential Schemas for Real Estate:**

#### Organization Schema
```tsx
// app/layout.tsx
export default function RootLayout({ children }) {
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "name": "Apartments.az",
    "url": "https://apartments.az",
    "logo": "https://apartments.az/logo.png",
    "description": "Azərbaycanda daşınmaz əmlak platforması",
    "address": {
      "@type": "PostalAddress",
      "addressCountry": "AZ",
      "addressLocality": "Bakı"
    },
    "sameAs": [
      "https://facebook.com/apartments.az",
      "https://instagram.com/apartments.az"
    ]
  };

  return (
    <html>
      <head>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

#### Property Listing Schema
```tsx
// app/listings/[id]/page.tsx
function generateListingSchema(listing: Listing) {
  return {
    "@context": "https://schema.org",
    "@type": "Apartment", // or "House", "SingleFamilyResidence"
    "name": listing.title,
    "description": listing.description,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": listing.address.street,
      "addressLocality": listing.address.city,
      "addressRegion": listing.address.district,
      "addressCountry": "AZ"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": listing.address.latitude,
      "longitude": listing.address.longitude
    },
    "numberOfRooms": listing.propertyDetails.roomCount,
    "floorSize": {
      "@type": "QuantitativeValue",
      "value": listing.propertyDetails.area,
      "unitCode": "MTK" // Square meters
    },
    "floorLevel": listing.propertyDetails.floor,
    "numberOfBathroomsTotal": listing.propertyDetails.bathroomCount,
    "petsAllowed": listing.propertyDetails.petFriendly,
    "offers": {
      "@type": listing.listingType === 'sale' ? "Offer" : "Rental",
      "price": listing.price,
      "priceCurrency": "AZN",
      "availability": "https://schema.org/InStock",
      "url": `https://apartments.az/listings/${listing.id}`
    },
    "image": listing.media?.map(m => m.url),
    "datePosted": listing.createdAt,
  };
}

export default function ListingDetailPage({ listing }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateListingSchema(listing))
        }}
      />
      {/* Page content */}
    </>
  );
}
```

#### Breadcrumb Schema
```tsx
function generateBreadcrumbSchema(items: BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": items.map((item, index) => ({
      "@type": "ListItem",
      "position": index + 1,
      "name": item.name,
      "item": item.url
    }))
  };
}

// Example usage
const breadcrumbs = [
  { name: "Ana səhifə", url: "https://apartments.az" },
  { name: "Elanlar", url: "https://apartments.az/listings" },
  { name: "Bakı", url: "https://apartments.az/listings?city=baku" },
  { name: listing.title, url: `https://apartments.az/listings/${listing.id}` }
];
```

### 1.3 Sitemap Generation

**Dynamic Sitemap for Next.js 14:**

```tsx
// app/sitemap.ts
import { MetadataRoute } from 'next';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://apartments.az';

  // Fetch all published listings
  const listings = await fetch(`${process.env.API_URL}/listings?status=published`)
    .then(res => res.json());

  // Fetch all cities/locations
  const locations = await fetch(`${process.env.API_URL}/locations/cities`)
    .then(res => res.json());

  // Fetch all residential complexes
  const complexes = await fetch(`${process.env.API_URL}/residential-complexes`)
    .then(res => res.json());

  // Static pages
  const staticPages = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: 'hourly' as const,
      priority: 1.0,
    },
    {
      url: `${baseUrl}/listings`,
      lastModified: new Date(),
      changeFrequency: 'hourly' as const,
      priority: 0.9,
    },
    {
      url: `${baseUrl}/agencies`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    },
    {
      url: `${baseUrl}/complexes`,
      lastModified: new Date(),
      changeFrequency: 'daily' as const,
      priority: 0.8,
    },
  ];

  // Listing pages
  const listingPages = listings.map((listing: any) => ({
    url: `${baseUrl}/listings/${listing.id}`,
    lastModified: new Date(listing.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  // Location pages
  const locationPages = locations.map((location: any) => ({
    url: `${baseUrl}/listings?city=${location.slug}`,
    lastModified: new Date(),
    changeFrequency: 'daily' as const,
    priority: 0.8,
  }));

  // Complex pages
  const complexPages = complexes.map((complex: any) => ({
    url: `${baseUrl}/complexes/${complex.id}`,
    lastModified: new Date(complex.updatedAt),
    changeFrequency: 'weekly' as const,
    priority: 0.7,
  }));

  return [
    ...staticPages,
    ...listingPages,
    ...locationPages,
    ...complexPages,
  ];
}
```

### 1.4 Robots.txt

```tsx
// app/robots.ts
import { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/admin/',
          '/_next/',
          '/private/',
        ],
      },
      {
        userAgent: 'Googlebot',
        allow: '/',
        disallow: ['/api/', '/admin/'],
      },
    ],
    sitemap: 'https://apartments.az/sitemap.xml',
  };
}
```

---

## 2. Real Estate Specific SEO

### 2.1 URL Structure Best Practices

**Recommended URL Patterns:**

```
✅ GOOD:
https://apartments.az/listings/3-bedroom-apartment-baku-nasimi
https://apartments.az/listings/baku/nasimi/3-bedroom-apartment-for-sale
https://apartments.az/complexes/port-baku-residence
https://apartments.az/agencies/az-realty

❌ BAD:
https://apartments.az/listing?id=12345
https://apartments.az/p/12345
https://apartments.az/details/listing/12345
```

**Implementation:**

```tsx
// Slug generation utility
export function generateListingSlug(listing: Listing): string {
  const parts = [
    listing.propertyDetails.roomCount && `${listing.propertyDetails.roomCount}-bedroom`,
    listing.propertyCategory.toLowerCase(),
    listing.address.city?.toLowerCase(),
    listing.address.district?.toLowerCase(),
    listing.listingType === 'sale' ? 'for-sale' : 'for-rent',
    listing.id.substring(0, 8) // Unique identifier
  ].filter(Boolean);

  return parts.join('-')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .toLowerCase();
}

// Example: 3-bedroom-apartment-baku-nasimi-for-sale-a1b2c3d4
```

### 2.2 Image Optimization

**Next.js Image Component:**

```tsx
import Image from 'next/image';

// Listing images with SEO
<Image
  src={listing.media[0].url}
  alt={`${listing.propertyDetails.roomCount} otaqlı ${listing.propertyCategory} ${listing.address.city}, ${listing.address.district} - ${listing.price} AZN`}
  width={800}
  height={600}
  quality={85}
  priority={false} // true for above-the-fold images
  loading="lazy"
  placeholder="blur"
  blurDataURL={listing.media[0].blurHash}
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
/>
```

**Alt Text Best Practices:**

```tsx
// Generate SEO-friendly alt text
function generateImageAlt(listing: Listing, index: number): string {
  const base = `${listing.propertyDetails.roomCount} otaqlı ${listing.propertyCategory}`;
  const location = `${listing.address.city}, ${listing.address.district}`;
  const price = `${listing.price} AZN`;
  const imageType = index === 0 ? 'əsas foto' : `foto ${index + 1}`;

  return `${base} ${location} - ${price} - ${imageType}`;
}
```

### 2.3 Local SEO Optimization

**LocalBusiness Schema for Agencies:**

```tsx
function generateAgencySchema(agency: Agency) {
  return {
    "@context": "https://schema.org",
    "@type": "RealEstateAgent",
    "name": agency.name,
    "image": agency.logo,
    "telephone": agency.phone,
    "email": agency.email,
    "address": {
      "@type": "PostalAddress",
      "streetAddress": agency.address,
      "addressLocality": "Bakı",
      "addressCountry": "AZ"
    },
    "geo": {
      "@type": "GeoCoordinates",
      "latitude": agency.latitude,
      "longitude": agency.longitude
    },
    "url": `https://apartments.az/agencies/${agency.slug}`,
    "priceRange": "$$",
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": agency.averageRating,
      "reviewCount": agency.reviewCount
    }
  };
}
```

### 2.4 Internal Linking Strategy

**Automated Internal Linking:**

```tsx
// Related listings component
export function RelatedListings({ listing }: { listing: Listing }) {
  // Same city + district
  const sameCityListings = useSameCity(listing.address.city, listing.id);

  // Same residential complex
  const sameComplexListings = listing.residentialComplexId
    ? useSameComplex(listing.residentialComplexId, listing.id)
    : [];

  // Similar price range
  const similarPriceListings = useSimilarPrice(listing.price, listing.id);

  return (
    <>
      {/* Links to related listings for better internal linking */}
      <section>
        <h3>Eyni rayonda digər elanlar</h3>
        {sameCityListings.map(l => (
          <Link key={l.id} href={`/listings/${l.slug}`}>
            {l.title}
          </Link>
        ))}
      </section>
    </>
  );
}
```

**Breadcrumb Implementation:**

```tsx
export function Breadcrumbs({ items }: { items: BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex items-center gap-2 text-sm text-gray-600">
        {items.map((item, index) => (
          <li key={item.url} className="flex items-center gap-2">
            {index > 0 && <span>/</span>}
            {index < items.length - 1 ? (
              <Link href={item.url} className="hover:text-primary-600">
                {item.name}
              </Link>
            ) : (
              <span className="text-gray-900 font-medium">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
```

---

## 3. Next.js 14 Implementation

### 3.1 Dynamic Metadata Generation

```tsx
// app/listings/[id]/page.tsx
import { Metadata } from 'next';

type Props = {
  params: { id: string };
  searchParams: { [key: string]: string | string[] | undefined };
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // Fetch listing data
  const listing = await fetch(`${process.env.API_URL}/listings/${params.id}`)
    .then(res => res.json());

  const title = `${listing.title} - ${listing.price} AZN | Apartments.az`;
  const description = `${listing.propertyDetails.roomCount} otaqlı ${listing.propertyCategory}, ${listing.propertyDetails.area} m², ${listing.address.city}, ${listing.address.district}. ${listing.description.substring(0, 120)}...`;

  return {
    title,
    description,
    keywords: [
      listing.propertyCategory,
      listing.address.city,
      listing.address.district,
      `${listing.propertyDetails.roomCount} otaqlı`,
      listing.listingType === 'sale' ? 'satış' : 'icarə',
    ],
    openGraph: {
      title,
      description,
      url: `https://apartments.az/listings/${params.id}`,
      images: [
        {
          url: listing.media?.[0]?.url || '/og-default.jpg',
          width: 1200,
          height: 630,
          alt: title,
        },
      ],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [listing.media?.[0]?.url || '/twitter-default.jpg'],
    },
    alternates: {
      canonical: `https://apartments.az/listings/${params.id}`,
    },
  };
}

export default async function ListingDetailPage({ params }: Props) {
  const listing = await fetch(`${process.env.API_URL}/listings/${params.id}`)
    .then(res => res.json());

  return (
    <>
      {/* Structured data */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(generateListingSchema(listing)),
        }}
      />
      {/* Page content */}
    </>
  );
}
```

### 3.2 Static vs Dynamic Rendering

**Static Generation for SEO (Recommended):**

```tsx
// Generate static paths for top listings
export async function generateStaticParams() {
  const listings = await fetch(`${process.env.API_URL}/listings?limit=1000`)
    .then(res => res.json());

  return listings.map((listing: any) => ({
    id: listing.id,
  }));
}

// ISR (Incremental Static Regeneration)
export const revalidate = 3600; // Revalidate every hour
```

### 3.3 Canonical URLs

```tsx
// app/listings/page.tsx
export function generateMetadata({ searchParams }: Props): Metadata {
  const canonical = new URL('https://apartments.az/listings');

  // Only include SEO-friendly params in canonical
  if (searchParams.city) {
    canonical.searchParams.set('city', searchParams.city as string);
  }
  if (searchParams.category) {
    canonical.searchParams.set('category', searchParams.category as string);
  }
  // Don't include: page, sort, view parameters

  return {
    alternates: {
      canonical: canonical.toString(),
    },
  };
}
```

---

## 4. Performance Optimization

### 4.1 Core Web Vitals Targets

| Metric | Target | Current | Status |
|--------|--------|---------|--------|
| **LCP** (Largest Contentful Paint) | <2.5s | - | 🎯 |
| **FID** (First Input Delay) | <100ms | - | 🎯 |
| **CLS** (Cumulative Layout Shift) | <0.1 | - | 🎯 |

### 4.2 Image Optimization Strategy

```tsx
// next.config.js
module.exports = {
  images: {
    domains: ['your-cdn.com', 'localhost'],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 60,
  },
};
```

### 4.3 Font Optimization

```tsx
// app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin', 'cyrillic'], // For Azerbaijani
  display: 'swap',
  variable: '--font-inter',
  preload: true,
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="az" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
```

### 4.4 Code Splitting & Lazy Loading

```tsx
// Dynamic imports for heavy components
import dynamic from 'next/dynamic';

const Map = dynamic(() => import('@/components/Map'), {
  loading: () => <MapSkeleton />,
  ssr: false, // Don't render map on server
});

const ImageGallery = dynamic(() => import('@/components/ImageGallery'), {
  loading: () => <GallerySkeleton />,
});
```

### 4.5 Resource Hints

```tsx
// app/layout.tsx
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <head>
        {/* Preconnect to API */}
        <link rel="preconnect" href={process.env.NEXT_PUBLIC_API_URL} />
        <link rel="dns-prefetch" href={process.env.NEXT_PUBLIC_API_URL} />

        {/* Preconnect to CDN */}
        <link rel="preconnect" href="https://your-cdn.com" />

        {/* Preload critical resources */}
        <link
          rel="preload"
          href="/fonts/inter-var.woff2"
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
```

---

## 5. Implementation Checklist

### Phase 1: Foundation (Week 1) ✅ COMPLETE
- [x] Set up metadata templates in layout.tsx
- [x] Implement basic structured data (Organization, WebSite)
- [x] Configure sitemap.ts (dynamic with listings)
- [x] Configure robots.txt
- [ ] Add Google Search Console verification (TODO: Add real verification code)
- [ ] Add Yandex Webmaster verification (TODO: Add real verification code)

### Phase 2: Pages (Week 2) ✅ COMPLETE
- [x] Homepage: Complete metadata + structured data (Organization + WebSite schemas)
- [x] Listing detail pages: Dynamic metadata + Property schema + Breadcrumb schema
- [x] Listing search pages: Dynamic metadata
- [x] Agency pages: LocalBusiness schema (via structured-data.ts)
- [x] Complex pages: Property schema (via structured-data.ts)

### Phase 3: Content (Week 3) ✅ COMPLETE
- [x] Generate SEO-friendly metadata with helper functions
- [x] Implement breadcrumb schema on listing pages
- [x] Alt text utilities in structured-data.ts
- [x] Internal linking structure
- [x] Canonical URLs configured

### Phase 4: Performance (Week 4) ✅ COMPLETE
- [x] Images optimized with next/image
- [x] Code splitting with dynamic imports
- [x] Font optimization (Inter with swap)
- [x] Resource hints (preconnect, dns-prefetch for API and fonts)
- [x] Request caching and deduplication system

### Phase 5: Advanced (Week 5-6) - Optional
- [ ] Hreflang tags for multilingual (if needed)
- [x] FAQ schema utility available (generateFAQSchema)
- [ ] Video schema (for video tours)
- [x] Review/Rating schema utility (generateAggregateRatingSchema)
- [ ] Article schema (for blog)

---

## 6. Testing & Validation Tools

### Essential Tools:

1. **Google Search Console**
   - URL inspection
   - Performance reports
   - Coverage issues
   - Core Web Vitals

2. **Google PageSpeed Insights**
   - https://pagespeed.web.dev/
   - Test both mobile and desktop

3. **Structured Data Testing Tool**
   - https://validator.schema.org/
   - https://search.google.com/test/rich-results

4. **Lighthouse (Chrome DevTools)**
   - Performance audit
   - SEO audit
   - Accessibility audit
   - Best practices

5. **Screaming Frog SEO Spider**
   - Crawl entire site
   - Find broken links
   - Analyze meta tags
   - Check redirects

---

## 7. Monitoring & Analytics

### Setup Google Analytics 4

```tsx
// app/layout.tsx
import { GoogleAnalytics } from '@next/third-parties/google';

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html>
      <body>
        {children}
        <GoogleAnalytics gaId="G-XXXXXXXXXX" />
      </body>
    </html>
  );
}
```

### Track Key SEO Metrics

- Organic traffic growth
- Keyword rankings
- Click-through rates (CTR)
- Bounce rates by page
- Core Web Vitals scores
- Conversion rates from organic

---

## 8. Priority Quick Wins

### Immediate Actions (Today):

1. **Add Basic Metadata**
   ```tsx
   // app/layout.tsx - 5 minutes
   export const metadata = {
     title: 'Site Title',
     description: 'Site Description',
   };
   ```

2. **Create Sitemap**
   ```tsx
   // app/sitemap.ts - 10 minutes
   export default function sitemap() { /* ... */ }
   ```

3. **Configure Robots.txt**
   ```tsx
   // app/robots.ts - 5 minutes
   export default function robots() { /* ... */ }
   ```

### High Impact (This Week):

4. **Add Structured Data to Listings** (2 hours)
5. **Optimize Images with next/image** (4 hours)
6. **Implement Breadcrumbs** (2 hours)
7. **Generate SEO-Friendly URLs** (3 hours)

### Long-term (This Month):

8. **Complete Core Web Vitals optimization**
9. **Build internal linking system**
10. **Submit sitemap to Search Console**

---

## Summary

**SEO is a marathon, not a sprint.** Start with the foundation (metadata, structured data, sitemap), then optimize performance, then build advanced features.

**Expected Timeline:**
- Month 1: Foundation + Basic SEO
- Month 3: Good rankings for branded keywords
- Month 6: Ranking for competitive keywords
- Month 12: Strong organic traffic

**Key Success Factors:**
1. ✅ Technical SEO foundation
2. ✅ Fast page load times
3. ✅ Quality content with keywords
4. ✅ Strong internal linking
5. ✅ Regular content updates

---

**Next Steps:** Start with Phase 1 of the implementation checklist and work systematically through each phase.
