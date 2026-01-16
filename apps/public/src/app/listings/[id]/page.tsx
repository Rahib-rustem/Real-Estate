import { notFound } from 'next/navigation';
import { getListing } from '@/shared/libs/api';
import { ListingDetail } from '@/shared/components/listings';
import { ListingResponse } from '@apartments/shared';
import type { Metadata } from 'next';

// Disable caching to ensure view count increments on every visit
export const dynamic = 'force-dynamic';
export const revalidate = 0;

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
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  // Use skipViewCount to prevent incrementing view count for metadata generation
  try {
    const listing = await getListing(id, true); // Skip view count increment
    return {
      title: `${listing.title} - Apartments`,
      description: listing.description?.substring(0, 160) || '',
      openGraph: {
        title: listing.title,
        description: listing.description?.substring(0, 160) || '',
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

