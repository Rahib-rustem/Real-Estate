'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import {
  getResidentialComplex,
  getResidentialComplexListings,
  type ResidentialComplex,
} from '@/shared/libs/api';
import type { ListingResponse } from '@/lib/apartments-shared';

export interface UseComplexDetailDataOptions {
  initialComplex?: ResidentialComplex | null;
  initialListings?: ListingResponse[];
}

export function useComplexDetailData({
  initialComplex,
  initialListings = [],
}: UseComplexDetailDataOptions = {}) {
  const params = useParams();
  const id = params.id as string;

  const [complex, setComplex] = useState<ResidentialComplex | null>(initialComplex ?? null);
  const [listings, setListings] = useState<ListingResponse[]>(initialListings);
  const [loading, setLoading] = useState(!initialComplex);

  useEffect(() => {
    if (initialComplex) return;

    async function load() {
      try {
        setLoading(true);
        const [complexData, listingsData] = await Promise.all([
          getResidentialComplex(id),
          getResidentialComplexListings(id),
        ]);
        setComplex(complexData);
        setListings(listingsData.data);
      } catch (error) {
        console.error('Failed to load complex data:', error);
      } finally {
        setLoading(false);
      }
    }

    if (id) load();
  }, [id, initialComplex]);

  return { complex, listings, loading };
}
