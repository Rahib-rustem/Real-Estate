# SEO & PERFORMANCE OPTIMIZATION GUIDE
## Advanced SEO, SSR/CSR, and Performance Best Practices

**Last Updated:** 2025-12-25

---

## CURRENT STATUS

### ✅ Already Implemented

Based on existing code:

1. **Next.js 15** - App Router with SSR/CSR
2. **Dynamic sitemap.ts** - SEO sitemap generation
3. **robots.ts** - Search engine directives
4. **Structured data** - JSON-LD schema
5. **Tailwind CSS** - Responsive design

**Files:**
- `apps/public/src/app/sitemap.ts` ✅
- `apps/public/src/app/robots.ts` ✅
- `apps/public/src/shared/utils/structured-data.ts` ✅

---

## ADVANCED SEO OPTIMIZATIONS

### 1. Meta Tags & Open Graph

**Add to `apps/public/src/app/layout.tsx`:**

```typescript
import type { Metadata } from 'next';

export const metadata: Metadata = {
  metadataBase: new URL('https://yourdomain.az'),
  title: {
    default: 'Daşınmaz Əmlak - Mənzil, Ev, Torpaq | YourSite.az',
    template: '%s | YourSite.az',
  },
  description: 'Azərbaycanda mənzil, ev, torpaq alqı-satqısı. 10,000+ elan.',
  keywords: ['mənzil', 'ev', 'torpaq', 'daşınmaz əmlak', 'Bakı', 'Azərbaycan'],
  authors: [{ name: 'YourSite' }],
  openGraph: {
    type: 'website',
    locale: 'az_AZ',
    url: 'https://yourdomain.az',
    siteName: 'YourSite.az',
    images: ['/og-image.jpg'],
  },
  twitter: {
    card: 'summary_large_image',
    site: '@yoursite',
  },
  robots: {
    index: true,
    follow: true,
  },
};
```

### 2. Dynamic Meta for Listing Pages

**Update `apps/public/src/app/listings/[id]/page.tsx`:**

```typescript
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const listing = await fetch(`API_URL/listings/${params.id}`).then(r => r.json());

  return {
    title: listing.title,
    description: listing.description?.substring(0, 160),
    openGraph: {
      title: listing.title,
      description: listing.description,
      images: [listing.images[0]?.url],
      type: 'article',
    },
    twitter: {
      card: 'summary_large_image',
      title: listing.title,
      description: listing.description,
      images: [listing.images[0]?.url],
    },
  };
}
```

---

## SSR + CSR OPTIMIZATION

### Current Architecture

```
Page Component (SSR)
    ↓
Fetch data server-side
    ↓
Render HTML with data
    ↓
Send to client
    ↓
Client-side interactivity (CSR)
```

### Performance Improvements

**1. Streaming SSR:**

```typescript
// apps/public/src/app/page.tsx
import { Suspense } from 'react';

export default function Page() {
  return (
    <>
      {/* Immediate render */}
      <Header />

      {/* Streaming - shows loading state */}
      <Suspense fallback={<LoadingSkeleton />}>
        <ListingsGrid />
      </Suspense>
    </>
  );
}
```

**2. Partial Pre-Rendering (PPR):**

```typescript
// next.config.js
module.exports = {
  experimental: {
    ppr: true, // Partial Pre-Rendering
  },
};
```

**3. Image Optimization:**

```typescript
import Image from 'next/image';

<Image
  src={listing.image}
  alt={listing.title}
  width={800}
  height={600}
  loading="lazy"
  placeholder="blur"
  blurDataURL="data:image/..."
/>
```

---

## RESPONSIVE DESIGN

### Tailwind Breakpoints

```css
/* Already configured in tailwind.config.js */
sm: 640px   /* Mobile landscape */
md: 768px   /* Tablet */
lg: 1024px  /* Desktop */
xl: 1280px  /* Large desktop */
2xl: 1536px /* Extra large */
```

### Example Responsive Component:

```tsx
<div className="
  grid
  grid-cols-1       /* Mobile: 1 column */
  sm:grid-cols-2    /* Tablet: 2 columns */
  lg:grid-cols-3    /* Desktop: 3 columns */
  xl:grid-cols-4    /* Large: 4 columns */
  gap-4
">
  {listings.map(listing => <ListingCard />)}
</div>
```

---

## PERFORMANCE METRICS

### Target Scores

- **Lighthouse Performance:** 90+
- **First Contentful Paint (FCP):** < 1.5s
- **Largest Contentful Paint (LCP):** < 2.5s
- **Time to Interactive (TTI):** < 3.5s
- **Cumulative Layout Shift (CLS):** < 0.1

### Optimization Checklist

- [ ] Code splitting (Next.js automatic)
- [ ] Image optimization (next/image)
- [ ] Font optimization (next/font)
- [ ] Minification (Next.js automatic)
- [ ] Compression (gzip/brotli)
- [ ] Caching headers
- [ ] CDN for static assets
- [ ] Database query optimization
- [ ] API response caching (Redis)

---

## QUICK WINS

### 1. Add Google Analytics

```typescript
// apps/public/src/app/layout.tsx
import Script from 'next/script';

export default function RootLayout({ children }: Props) {
  return (
    <html>
      <body>
        {children}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-XXXXXXXXXX');
          `}
        </Script>
      </body>
    </html>
  );
}
```

### 2. Add Structured Data to All Pages

Already implemented in `structured-data.ts` - just use it:

```typescript
import { generateListingSchema } from '@/shared/utils/structured-data';

export default function ListingPage({ listing }: Props) {
  const schema = generateListingSchema(listing);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
      />
      {/* Rest of page */}
    </>
  );
}
```

### 3. Optimize Fonts

```typescript
// apps/public/src/app/layout.tsx
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin', 'cyrillic'], // For Azerbaijani
  display: 'swap',
  variable: '--font-inter',
});

export default function RootLayout({ children }: Props) {
  return (
    <html lang="az" className={inter.variable}>
      <body className="font-sans">{children}</body>
    </html>
  );
}
```

---

## FINAL CHECKLIST

### SEO
- [ ] Unique title/description for each page
- [ ] Open Graph tags
- [ ] Structured data (JSON-LD)
- [ ] Sitemap.xml
- [ ] Robots.txt
- [ ] Canonical URLs
- [ ] Alt text for all images
- [ ] Semantic HTML (h1, h2, etc.)

### Performance
- [ ] Images optimized (WebP, lazy loading)
- [ ] Fonts optimized (next/font)
- [ ] Code splitting enabled
- [ ] Gzip/Brotli compression
- [ ] CDN configured
- [ ] Database indexes
- [ ] API caching (Redis)

### Responsive Design
- [ ] Mobile-first approach
- [ ] Tested on all breakpoints
- [ ] Touch-friendly UI
- [ ] Fast mobile performance

**You're ready to launch! 🚀**
