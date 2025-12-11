'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { getAgency, getAgencyListings } from '@/lib/api';
import { ListingResponse } from '@apartments/shared';
import { AgencyPageClient } from './AgencyPageClient';

export default function AgencyPage() {
  const params = useParams();
  const router = useRouter();
  const agencyId = params.agencyId as string;
  const [agency, setAgency] = useState<any>(null);
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    if (!agencyId) {
      setError(true);
      setErrorMessage('Agentlik ID tapılmadı');
      setLoading(false);
      return;
    }

    async function loadAgencyData() {
      try {
        setLoading(true);
        setError(false);
        setErrorMessage('');

        // Fetch agency data using the API lib function
        console.log('[AgencyPage] Fetching agency:', agencyId);
        
        const agencyData = await getAgency(agencyId);
        
        console.log('[AgencyPage] Agency data received:', agencyData?.name);
        
        if (!agencyData) {
          setError(true);
          setErrorMessage('Agentlik məlumatı tapılmadı');
          setLoading(false);
          return;
        }
        
        setAgency(agencyData);

        // Fetch agency listings
        try {
          const listingsResponse = await getAgencyListings(agencyId);
          setListings(listingsResponse.data || []);
        } catch (listingsErr) {
          console.error('Error loading listings:', listingsErr);
          // Don't fail the whole page if listings fail
          setListings([]);
        }
      } catch (err: any) {
        console.error('Error loading agency data:', err);
        setError(true);
        setErrorMessage(err.response?.data?.message || err.message || 'Agentlik yüklənərkən xəta baş verdi');
      } finally {
        setLoading(false);
      }
    }

    loadAgencyData();
  }, [agencyId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Yüklənir...</div>
      </div>
    );
  }

  if (error || !agency) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Səhifə tapılmadı</h1>
          <p className="text-gray-600 mb-4">{errorMessage || 'Agentlik tapılmadı'}</p>
          {agencyId && (
            <p className="text-sm text-gray-500 mb-4">ID: {agencyId}</p>
          )}
          <button
            onClick={() => router.push('/')}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Ana səhifəyə qayıt
          </button>
        </div>
      </div>
    );
  }

  return <AgencyPageClient agency={agency} initialListings={listings} />;
}
