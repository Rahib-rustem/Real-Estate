import { useState, useCallback, useRef } from 'react';
import { ListingResponse } from '@apartments/shared';
import { getListings } from '@/shared/libs/api';
import { FilterState } from '../types';
import { buildApiFilters } from '../utils/buildApiFilters';

export const useListings = (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null) => {
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const listingsLoadedRef = useRef(false);
  const isInitialFilterSetRef = useRef(false);

  // Load listings function - wrapped in useCallback to avoid stale closures
  const loadListings = useCallback(async (page: number, append: boolean = false) => {
    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      const apiFilters = buildApiFilters(filter, listingTypeFilter, page);
      const response = await getListings(apiFilters);

      if (append) {
        setListings(prev => [...prev, ...(response.data || [])]);
      } else {
        setListings(response.data || []);
        setCurrentPage(1);
      }

      setTotalPages(response.totalPages || 1);
      setTotalCount(response.total || 0);
      setHasMore(page < (response.totalPages || 1));
      setCurrentPage(page);

      // After initial load completes, allow filter changes to trigger new loads
      if (isInitialFilterSetRef.current) {
        isInitialFilterSetRef.current = false;
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load listings');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filter, listingTypeFilter]);

  return {
    listings,
    setListings,
    error,
    setError,
    loading,
    setLoading,
    loadingMore,
    setLoadingMore,
    hasMore,
    setHasMore,
    currentPage,
    setCurrentPage,
    totalPages,
    setTotalPages,
    totalCount,
    setTotalCount,
    loadListings,
    listingsLoadedRef,
    isInitialFilterSetRef,
  };
};

