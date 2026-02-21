import { getResidentialComplex, getResidentialComplexListings } from '@/shared/libs/api';
import { ComplexDetailClient } from './ComplexDetailClient';

/**
 * Complex detail page - Server component for SEO and non-blocking.
 * Fetches complex + listings on server, passes to client for instant render.
 * Layout handles metadata and structured data.
 */
export default async function ComplexDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let complex = null;
  let listings: any[] = [];

  try {
    const [complexData, listingsResponse] = await Promise.all([
      getResidentialComplex(id),
      getResidentialComplexListings(id),
    ]);
    complex = complexData;
    listings = listingsResponse?.data || [];
  } catch {
    // Pass null - client will show error/loading fallback
  }

  return <ComplexDetailClient initialComplex={complex} initialListings={listings} />;
}
