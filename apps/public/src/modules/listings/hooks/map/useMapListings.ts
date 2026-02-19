import { useState, useEffect, useRef, useCallback } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { getListings } from '@/shared/libs/api';
import { buildApiFilters } from '../../utils/buildApiFilters';
import { FilterState } from '../../types';
import { MapBounds } from './useMapBounds';

/**
 * Fetches listings within bounding box + existing filters.
 * Uses request ID counter to discard stale responses.
 */
export function useMapListings(
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  debouncedBounds: MapBounds | null
) {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const requestIdRef = useRef(0);

  const fetchListings = useCallback(async () => {
    if (!debouncedBounds) return;

    const currentRequestId = ++requestIdRef.current;
    setLoading(true);

    try {
      // Build filters with bounds, override page and limit for map
      const filterWithBounds: FilterState = {
        ...filter,
        swLat: debouncedBounds.swLat,
        swLng: debouncedBounds.swLng,
        neLat: debouncedBounds.neLat,
        neLng: debouncedBounds.neLng,
      };

      const apiFilters = buildApiFilters(filterWithBounds, listingTypeFilter, 1);
      // Override limit for map view (show more pins)
      apiFilters.limit = 100;

      const result = await getListings(apiFilters);

      // Discard stale response
      if (currentRequestId !== requestIdRef.current) return;

      setListings(result.data);
      setTotalCount(result.total);
    } catch (err) {
      if (currentRequestId !== requestIdRef.current) return;
      console.error('[useMapListings] Error fetching:', err);
    } finally {
      if (currentRequestId === requestIdRef.current) {
        setLoading(false);
      }
    }
  }, [filter, listingTypeFilter, debouncedBounds]);

  useEffect(() => {
    fetchListings();
  }, [fetchListings]);

  return { listings, loading, totalCount };
}
