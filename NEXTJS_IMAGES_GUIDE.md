# Next.js Image Management Guide

## How Images Work in Your App

### 1. Image URLs from API
Your listing response includes media URLs in this format:
```json
{
  "media": [
    {
      "id": "7dd61ac6-d14e-43ea-8f55-97ccfdfd6e9c",
      "url": "http://localhost:9002/api/media/7dd61ac6-d14e-43ea-8f55-97ccfdfd6e9c",
      "thumbUrl": "http://localhost:9002/api/media/7dd61ac6-d14e-43ea-8f55-97ccfdfd6e9c/thumb"
    }
  ]
}
```

### 2. Next.js Configuration
Your `next.config.js` allows images from the API:
```javascript
images: {
  remotePatterns: [
    {
      protocol: 'http',
      hostname: 'localhost',
      port: '9002',
      pathname: '/api/media/**',
    },
  ],
}
```

### 3. Using Images in Components

#### ListingCard Component
```tsx
<Image
  src={primaryMedia.thumbUrl || primaryMedia.url}
  alt={listing.title}
  fill
  className="object-cover"
  sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 25vw"
/>
```

#### ListingDetail Component
```tsx
<Image
  src={primaryMedia.url}
  alt={listing.title}
  fill
  priority  // Loads faster for main image
/>
```

## Features

✅ **Automatic Optimization**: Next.js automatically optimizes images
✅ **Lazy Loading**: Images load as you scroll
✅ **Responsive**: Different sizes for different screens
✅ **Placeholder**: Shows placeholder if image fails to load

## That's It!

Your images should display automatically. No additional configuration needed!
