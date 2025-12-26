import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/listings';
import { ListingResponse } from '@apartments/shared';
import {
  generateListingSchema,
  generateListingMetaDescription,
  generateListingTitle,
  generateBreadcrumbSchema,
  generateFAQSchema,
} from '@/shared/utils/structured-data';

// Use ISR instead of force-dynamic for better performance
// Revalidate every 5 minutes to balance freshness with performance
export const revalidate = 300;

export default async function ListingPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  let listing: ListingResponse | null = null;

  try {
    listing = await getListing(id);
  } catch (err) {
    console.error(err);
    notFound();
  }

  if (!listing) {
    notFound();
  }

  // Generate structured data schemas
  const listingSchema = generateListingSchema(listing);

  // Generate breadcrumb schema
  const breadcrumbItems = [
    { name: 'Ana səhifə', url: '/' },
    { name: 'Elanlar', url: '/' },
    { name: listing.title, url: `/listings/${listing.id}` },
  ];
  const breadcrumbSchema = generateBreadcrumbSchema(breadcrumbItems);

  // Generate FAQ schema for listing properties
  const faqs = [
    ...(listing.hasMortgage !== undefined
      ? [
          {
            question: 'Bu mənzildə ipoteka mümkündürmü?',
            answer: listing.hasMortgage
              ? 'Bəli, bu mənzil ipoteka ilə alına bilər.'
              : 'Xeyr, bu mənzil ipoteka ilə alına bilməz.',
          },
        ]
      : []),
    ...(listing.hasTitleDeed !== undefined
      ? [
          {
            question: 'Çıxarış varmı?',
            answer: listing.hasTitleDeed ? 'Bəli, çıxarış var.' : 'Xeyr, çıxarış yoxdur.',
          },
        ]
      : []),
    {
      question: 'Mənzil hansı rayondadır?',
      answer: `Bu mənzil ${listing.district?.name || listing.city?.name || 'Bakı'} rayonundadır.`,
    },
  ];
  const faqSchema = faqs.length > 0 ? generateFAQSchema(faqs) : null;

  return (
    <div className="p-8">
      {/* Structured Data - JSON-LD */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(listingSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      {faqSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
        />
      )}

      <div className="max-w-6xl mx-auto">
        <ListingDetail listing={listing} />
      </div>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

  // Use skipViewCount to prevent incrementing view count for metadata generation
  try {
    const listing = await getListing(id, true); // Skip view count increment
    const locale = 'az'; // TODO: Get from context/headers

    const title = generateListingTitle(listing, locale);
    const description = generateListingMetaDescription(listing, locale);
    const canonicalUrl = `${baseUrl}/listings/${listing.id}`;

    // Get primary image or first image
    const primaryImage = listing.media?.find((m) => m.isPrimary) || listing.media?.[0];
    const images = primaryImage ? [primaryImage.url] : [];

    return {
      title,
      description,

      // Canonical URL
      alternates: {
        canonical: canonicalUrl,
        // Multi-language alternates
        languages: {
          'az': `${baseUrl}/az/listings/${listing.id}`,
          'en': `${baseUrl}/en/listings/${listing.id}`,
          'ru': `${baseUrl}/ru/listings/${listing.id}`,
        },
      },

      // Open Graph
      openGraph: {
        title: listing.title,
        description,
        url: canonicalUrl,
        siteName: 'Apartments.az',
        images: images.map(url => ({
          url,
          width: 1200,
          height: 630,
          alt: listing.title,
        })),
        locale: 'az_AZ',
        type: 'website',
      },

      // Twitter Card
      twitter: {
        card: 'summary_large_image',
        title: listing.title,
        description,
        images,
        creator: '@apartments_az', // Update with your Twitter handle
      },

      // Additional keywords for SEO
      keywords: [
        listing.propertyCategory === 'apartment' ? 'mənzil' :
        listing.propertyCategory === 'house' ? 'ev' :
        listing.propertyCategory === 'land' ? 'torpaq' : 'əmlak',
        listing.listingType === 'sale' ? 'satılır' : 'kirayə',
        listing.city?.name,
        listing.district?.name,
        `${listing.roomCount} otaq`,
        `${listing.area} m²`,
        'Bakı',
        'Azerbaijan',
        'real estate',
      ].filter(Boolean),

      // Robots
      robots: {
        index: listing.status === 'published',
        follow: listing.status === 'published',
        googleBot: {
          index: listing.status === 'published',
          follow: listing.status === 'published',
        },
      },
    };
  } catch {
    return {
      title: 'Listing Not Found - Apartments',
      description: 'The listing you are looking for could not be found.',
      robots: {
        index: false,
        follow: false,
      },
    };
  }
}

