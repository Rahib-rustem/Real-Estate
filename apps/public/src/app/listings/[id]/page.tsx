import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/listings';
import { ListingResponse } from '@/lib/apartments-shared';
import type { Metadata } from 'next';
import {
  generateListingSchema,
  generateBreadcrumbSchema,
  generateListingMetaDescription,
  generateListingTitle,
} from '@/shared/utils/structured-data';
import { ListingNotFound } from './ListingNotFound';

// Disable caching to ensure view count increments on every visit
export const dynamic = 'force-dynamic';
export const revalidate = 0;

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let listing: ListingResponse | null = null;

  try {
    listing = await getListing(id);
  } catch {
    return (
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingNotFound />
        </div>
      </div>
    );
  }

  if (!listing?.id) {
    return (
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingNotFound />
        </div>
      </div>
    );
  }

  // Generate structured data schemas (only when listing exists)
  const listingSchema = generateListingSchema(listing);
  const breadcrumbItems = [
    { name: 'Ana səhifə', url: '/' },
    { name: 'Elanlar', url: '/listings' },
    ...(listing.address?.city ? [{ name: listing.address.city, url: `/listings?city=${listing.address.city}` }] : []),
    { name: listing.title || 'Elan', url: `/listings/${listing.id}` },
  ];
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbItems);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingDetail listing={listing} />
        </div>
      </div>
    </>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // Use skipViewCount to prevent incrementing view count for metadata generation
  try {
    const listing = await getListing(id, true); // Skip view count increment

    const title = generateListingTitle(listing);
    const description = generateListingMetaDescription(listing);
    const primaryImage = listing.media?.find((m) => m.isPrimary)?.url || listing.media?.[0]?.url;
    const images = listing.media?.map((m) => m.url) || [];

    // Build price string for OG
    const priceString = listing.price ? `${listing.price.toLocaleString()} AZN` : '';
    const locationString = [listing.address?.district, listing.address?.city].filter(Boolean).join(', ');

    return {
      title,
      description,
      keywords: [
        listing.propertyCategory,
        listing.listingType === 'sale' ? 'satılır' : 'kirayə',
        listing.address?.city,
        listing.address?.district,
        listing.propertyDetails?.roomCount ? `${listing.propertyDetails.roomCount} otaqlı` : '',
        'mənzil',
        'ev',
        'əmlak',
      ].filter(Boolean) as string[],
      alternates: {
        canonical: `${baseUrl}/listings/${id}`,
      },
      openGraph: {
        type: 'website',
        title,
        description,
        url: `${baseUrl}/listings/${id}`,
        siteName: 'Apartments.az',
        images: primaryImage ? [{
          url: primaryImage,
          width: 1200,
          height: 630,
          alt: `${listing.title} - ${locationString} - ${priceString}`,
        }] : [],
        locale: 'az_AZ',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: images.slice(0, 4), // Twitter supports up to 4 images
      },
    };
  } catch {
    return {
      title: 'Elan Tapılmadı - Apartments.az',
      description: 'Axtardığınız elan tapılmadı. Digər elanlara baxın.',
    };
  }
}

