import { notFound } from 'next/navigation';
import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/ListingDetail';
import { ListingResponse } from '@apartments/shared';

export default async function ListingPage({
  params,
}: {
  params: { id: string };
}) {
  let listing: ListingResponse | null = null;

  try {
    listing = await getListing(params.id);
  } catch (err) {
    console.error(err);
    notFound();
  }

  if (!listing) {
    notFound();
  }

  return (
    <div className="p-8">
      <div className="max-w-6xl mx-auto">
        <ListingDetail listing={listing} />
      </div>
    </div>
  );
}

export async function generateMetadata({
  params,
}: {
  params: { id: string };
}) {
  try {
    const listing = await getListing(params.id);
    return {
      title: `${listing.title} - Apartments`,
      description: listing.description.substring(0, 160),
      openGraph: {
        title: listing.title,
        description: listing.description.substring(0, 160),
        images: listing.media
          ?.filter((m) => m.isPrimary)
          .map((m) => m.url) || [],
      },
    };
  } catch {
    return {
      title: 'Listing Not Found - Apartments',
    };
  }
}

