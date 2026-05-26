import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/listings';
import {
  generateListingSchema,
  generateBreadcrumbSchema,
} from '@/shared/utils/structured-data';
import { JsonLd } from '@/shared/components/ui/JsonLd';
import { ListingDetailNotFound } from './ListingDetailNotFound';

interface ListingDetailContentProps {
  id: string;
}

/**
 * Async component that fetches listing and renders content.
 * Used inside Suspense for streaming - shell renders first, content streams in.
 */
export async function ListingDetailContent({ id }: ListingDetailContentProps) {
  let listing;

  try {
    listing = await getListing(id);
  } catch {
    return (
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingDetailNotFound />
        </div>
      </div>
    );
  }

  if (!listing?.id) {
    return (
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingDetailNotFound />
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
      <JsonLd data={listingSchema} />
      <JsonLd data={breadcrumbSchema} />
      <div className="p-8">
        <div className="max-w-6xl mx-auto">
          <ListingDetail listing={listing} />
        </div>
      </div>
    </>
  );
}
