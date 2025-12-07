import { notFound } from 'next/navigation';
import { getListings } from '@/lib/api';
import { ListingResponse } from '@apartments/shared';
import { AgencyProfile } from '@/components/AgencyProfile';

async function getAgencyListings(ownerId: string): Promise<{ listings: ListingResponse[]; owner: any }> {
  try {
    // Fetch all listings and filter by ownerId
    const response = await getListings({ page: 1, limit: 1000 });
    const agencyListings = response.data.filter((l) => l.ownerId === ownerId);
    
    if (agencyListings.length === 0) {
      return { listings: [], owner: null };
    }

    // Get owner info from first listing
    const owner = agencyListings[0].owner;
    
    return { listings: agencyListings, owner };
  } catch (err) {
    console.error('Error fetching agency listings:', err);
    return { listings: [], owner: null };
  }
}

export default async function AgencyPage({
  params,
}: {
  params: { ownerId: string };
}) {
  const { listings, owner } = await getAgencyListings(params.ownerId);

  if (!owner || owner.userType !== 'agent') {
    notFound();
  }

  return <AgencyProfile owner={owner} listings={listings} />;
}

