import { notFound } from 'next/navigation';
import { getAgencyListings } from '@/lib/api';
import { ListingCard } from '@/components/ListingCard';
import { ListingResponse } from '@apartments/shared';

async function getAgency(agencyId: string) {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:9002'}/api/agencies/${agencyId}`, {
      cache: 'no-store',
    });
    if (!response.ok) return null;
    return response.json();
  } catch {
    return null;
  }
}

export default async function AgencyPage({
  params,
}: {
  params: { agencyId: string };
}) {
  const agency = await getAgency(params.agencyId);

  if (!agency) {
    notFound();
  }

  let listings: ListingResponse[] = [];
  try {
    const response = await getAgencyListings(params.agencyId);
    listings = response.data || [];
  } catch (err) {
    console.error('Error loading agency listings:', err);
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Agency Header */}
        <div className="bg-white rounded-lg shadow-sm overflow-hidden mb-6">
          {agency.bannerUrl && (
            <div className="h-48 bg-gray-200">
              <img src={agency.bannerUrl} alt={agency.name} className="w-full h-full object-cover" />
            </div>
          )}
          <div className="p-6">
            <div className="flex items-start gap-4">
              {agency.logoUrl && (
                <img src={agency.logoUrl} alt={agency.name} className="w-20 h-20 rounded-lg object-cover" />
              )}
              <div className="flex-1">
                <h1 className="text-2xl font-bold text-gray-900 mb-2">{agency.name}</h1>
                {agency.description && (
                  <p className="text-gray-700 mb-4">{agency.description}</p>
                )}
                <div className="space-y-2">
                  {agency.address && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                      </svg>
                      <span>{agency.address}</span>
                    </div>
                  )}
                  {agency.workingHours && (
                    <div className="flex items-center gap-2 text-sm text-gray-600">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span>{agency.workingHours}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Listings */}
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Elanlar ({listings.length})
          </h2>
          {listings.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm p-12 text-center">
              <p className="text-gray-600">Bu agentlikdən hələ elan yoxdur.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

