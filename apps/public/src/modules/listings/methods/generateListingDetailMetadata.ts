import { getListing } from '@/shared/libs/api';
import type { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';
import {
  generateListingMetaDescription,
  generateListingTitle,
} from '@/shared/utils/structured-data';

const baseUrl = publicSiteBaseUrl();

export async function generateListingDetailMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  try {
    const listing = await getListing(id, true);

    const title = generateListingTitle(listing);
    const description = generateListingMetaDescription(listing);
    const primaryImage = listing.media?.find((m) => m.isPrimary)?.url || listing.media?.[0]?.url;
    const images = listing.media?.map((m) => m.url) || [];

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
        images: primaryImage
          ? [
              {
                url: primaryImage,
                width: 1200,
                height: 630,
                alt: `${listing.title} - ${locationString} - ${priceString}`,
              },
            ]
          : [],
        locale: 'az_AZ',
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: images.slice(0, 4),
      },
    };
  } catch {
    return {
      title: 'Elan Tapılmadı - Apartments.az',
      description: 'Axtardığınız elan tapılmadı. Digər elanlara baxın.',
    };
  }
}
