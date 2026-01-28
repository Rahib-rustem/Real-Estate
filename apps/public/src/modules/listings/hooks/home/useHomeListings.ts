import { useMemo, useCallback } from 'react';
import { useListings } from '../useListings';
import { applyClientFilters } from '../../services/filterService';
import type { FilterState } from '../../types';

/**
 * Listings API and pagination hook
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function useHomeListings(
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  hasFilters: boolean
) {
  const {
    listings,
    error,
    loading,
    loadingMore,
    hasMore,
    currentPage,
    totalPages,
    totalCount,
    loadListings,
    listingsLoadedRef,
    isInitialFilterSetRef: listingsInitialFilterRef,
  } = useListings(filter, listingTypeFilter, hasFilters, false);
  
  // Client-side filtering for refinement
  // EXACT SAME LOGIC as in HomeView
  const filteredListings = useMemo(() => {
    return applyClientFilters(listings, filter);
  }, [listings, filter]);
  
  const handleLoadMore = useCallback(() => {
    const nextPage = currentPage + 1;
    if (nextPage <= totalPages && !loadingMore) {
      loadListings(nextPage, true);
    }
  }, [currentPage, totalPages, loadingMore, loadListings]);
  
  return {
    listings: filteredListings,
    error,
    loading,
    loadingMore,
    hasMore,
    currentPage,
    totalPages,
    totalCount,
    loadListings,
    handleLoadMore,
    listingsLoadedRef,
    listingsInitialFilterRef,
  };
}

