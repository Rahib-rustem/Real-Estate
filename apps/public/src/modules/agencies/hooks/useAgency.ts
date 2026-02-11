'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { getAgency, getAgencyListings } from '@/shared/libs/api';
import { ListingResponse } from '@/lib/apartments-shared';

export function useAgency() {
  const params = useParams();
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

        const agencyData = await getAgency(agencyId);

        if (!agencyData) {
          setError(true);
          setErrorMessage('Agentlik məlumatı tapılmadı');
          setLoading(false);
          return;
        }

        setAgency(agencyData);

        try {
          const listingsResponse = await getAgencyListings(agencyId);
          setListings(listingsResponse.data || []);
        } catch (listingsErr) {
          console.error('Error loading listings:', listingsErr);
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

  return {
    agency,
    listings,
    loading,
    error,
    errorMessage,
    agencyId,
  };
}

