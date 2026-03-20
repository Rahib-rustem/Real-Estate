import { useEffect, useRef } from 'react';
import type { FilterState } from '../../types';

/**
 * Complex useEffect orchestration hook
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function useHomeEffects(
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  loadListings: (page: number, append: boolean) => Promise<void>,
  urlParsed: boolean,
  listingsLoadedRef: React.MutableRefObject<boolean>,
  isModalClosingRef: React.MutableRefObject<boolean>
) {
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousFilterRef = useRef<string | null>(null);
  const loadListingsRef = useRef(loadListings);
  const initialLoadTriggeredRef = useRef(false);
  const initialLoadRequestIdRef = useRef<string | null>(null);
  const isInitialLoadInProgressRef = useRef(false);
  const initialFilterRef = useRef<FilterState | null>(null);
  
  // Keep loadListings ref in sync
  useEffect(() => {
    loadListingsRef.current = loadListings;
  }, [loadListings]);
  
  // Store initial filter in ref to avoid dependency issues
  useEffect(() => {
    if (!initialFilterRef.current) {
      initialFilterRef.current = filter;
    }
  }, [filter]);
  
  // Initial load - wait for URL to be parsed first
  // EXACT SAME LOGIC as in HomeView
  useEffect(() => {
    if (!urlParsed) return;
    if (listingsLoadedRef.current) return;
    if (initialLoadTriggeredRef.current) return;
    if (isInitialLoadInProgressRef.current) return;
    
    isInitialLoadInProgressRef.current = true;
    initialLoadTriggeredRef.current = true;
    listingsLoadedRef.current = true;
    
    const requestId = `initial-${Date.now()}-${Math.random()}`;
    initialLoadRequestIdRef.current = requestId;
    
    const currentFilter = initialFilterRef.current || filter;
    previousFilterRef.current = JSON.stringify({ filter: currentFilter, listingTypeFilter });
    
    loadListingsRef.current(1, false)
      .then(() => {
        if (initialLoadRequestIdRef.current === requestId) {
          initialLoadRequestIdRef.current = null;
        }
        isInitialLoadInProgressRef.current = false;
      })
      .catch(() => {
        isInitialLoadInProgressRef.current = false;
      });
  }, [urlParsed, filter, listingTypeFilter, listingsLoadedRef, loadListingsRef]);
  
  // Debounced API call when filters change (after initial load)
  // Include listingTypeFilter so Kirayə/Alış switch triggers reload
  useEffect(() => {
    if (!listingsLoadedRef.current || !urlParsed) return;
    if (!initialLoadTriggeredRef.current) return;
    if (initialLoadRequestIdRef.current !== null) return;
    if (isModalClosingRef.current) {
      return;
    }
    
    const currentStateString = JSON.stringify({ filter, listingTypeFilter });
    if (previousFilterRef.current === currentStateString) {
      return;
    }
    
    previousFilterRef.current = currentStateString;
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      if (!isModalClosingRef.current && initialLoadRequestIdRef.current === null) {
        loadListingsRef.current(1, false);
      }
    }, 500);
    
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filter, listingTypeFilter, loadListings, urlParsed, listingsLoadedRef, isModalClosingRef]);
}

