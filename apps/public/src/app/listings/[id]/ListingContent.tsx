import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/listings';
import {
  generateListingSchema,
  generateBreadcrumbSchema,
} from '@/shared/utils/structured-data';
import { ListingNotFound } from './ListingNotFound';

interface ListingContentProps {
  id: string;
}

/**
 * Async component that fetches listing and renders content.
 * Used inside Suspense for streaming - shell renders first, content streams in.
 */
export async function ListingContent({ id }: ListingContentProps) {
  let listing;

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

  const listingSchema = generateListingSchema(listing);
  const breadcrumbItems = [
    { name: 'Ana səhifə', url: '/' },
    { name: 'Elanlar', url: '/listings' },
    ...(listing.address?.city
      ? [{ name: listing.address.city, url: `/listings?city=${listing.address.city}` }]
      : []),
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
