import { useState, useCallback, useRef } from 'react';
import { ListingResponse } from '@/lib/apartments-shared';
import { getListings } from '@/shared/libs/api';
import { FilterState } from '../types';
import { buildApiFilters } from '../utils/buildApiFilters';

export const useListings = (
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  hasFilters: boolean,
  excludePromoted?: boolean
) => {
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
  const isLoadingRef = useRef(false); // Track if a request is in progress
  const currentRequestRef = useRef<Promise<any> | null>(null); // Track the current request promise

  // Load listings function - wrapped in useCallback to avoid stale closures
  const loadListings = useCallback(async (page: number, append: boolean = false) => {
    // Prevent duplicate requests - if a request is already in progress and this is not an append, return the existing promise
    if (isLoadingRef.current && !append && currentRequestRef.current) {
      return currentRequestRef.current;
    }
    
    isLoadingRef.current = true;
    
    // Create a new request promise
    const requestPromise = (async () => {
      try {
        if (!append) {
          setLoading(true);
        } else {
          setLoadingMore(true);
        }
        setError(null);


        // Main grid always shows all listings with priority ordering (VIP first, then Premium, Highlight, Regular)
        // The backend sorts by promotion_priority ASC, publishedAt DESC
        // We don't use onlyPromoted for the main grid since VIP/Premium have dedicated sections
        const apiFilters = buildApiFilters(filter, listingTypeFilter, page, excludePromoted, false);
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
        isLoadingRef.current = false;
        currentRequestRef.current = null;
      }
    })();
    
    // Store the current request promise
    currentRequestRef.current = requestPromise;
    
    return requestPromise;
  }, [filter, listingTypeFilter, excludePromoted]);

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

