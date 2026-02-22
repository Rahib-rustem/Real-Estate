import { useEffect, useState, useRef, useCallback } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { PropertyCategory } from '@/lib/apartments-shared';
import { FilterState } from '../types';
import { buildPathname, parsePathname } from '../utils/pathname';

export const useUrlSync = (
  filter: FilterState,
  setFilter: (updater: (prev: FilterState) => FilterState) => void,
  listingTypeFilter: 'sale' | 'rent' | null,
  setListingTypeFilter: (value: 'sale' | 'rent' | null) => void,
  isInitialFilterSetRef: React.MutableRefObject<boolean>,
  isFilterModalOpen?: boolean,
  metroStations?: Array<{ id: string; name: string }>,
  landmarks?: Array<{ id: string; name: string }>,
  viewMode?: 'list' | 'map',
  setViewMode?: (mode: 'list' | 'map') => void
) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [urlParsed, setUrlParsed] = useState(false);
  const isUpdatingFromFilterRef = useRef(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Sync viewMode from URL. Use window.location.search to avoid race with replaceState (Next.js searchParams may lag)
  useEffect(() => {
    if (!setViewMode) return;
    const view = typeof window !== 'undefined' 
      ? new URLSearchParams(window.location.search).get('view')
      : (searchParams?.get('view') ?? null);
    setViewMode(view === 'map' ? 'map' : 'list');
  }, [searchParams?.toString(), setViewMode]);

  // Sync ?view=map to URL when viewMode changes
  useEffect(() => {
    if (typeof window === 'undefined' || !viewMode) return;
    const url = new URL(window.location.href);
    if (viewMode === 'map') {
      url.searchParams.set('view', 'map');
    } else {
      url.searchParams.delete('view');
    }
    if (url.href !== window.location.href) {
      window.history.replaceState(window.history.state, '', url.href);
    }
  }, [viewMode]);

  // Parse URL on mount and when pathname changes
  useEffect(() => {
    // Skip if we're updating from a filter change (to prevent infinite loop)
    if (isUpdatingFromFilterRef.current) {
      isUpdatingFromFilterRef.current = false;
      return;
    }

    // Skip URL parsing if filter modal is open (filters are being managed in the modal)
    if (isFilterModalOpen) {
      return;
    }

    if (pathname === '/') {
      // Root path - use default filters (Mənzil = null, shows both old and new)
      setListingTypeFilter('sale');
      setFilter(prev => ({
        ...prev,
        listingType: 'sale',
        propertyCategory: null, // null = Mənzil (shows both old and new apartments)
        buildingType: null,
        rooms: undefined,
      }));
      isInitialFilterSetRef.current = true;
      setUrlParsed(true);
      return;
    }

    // Parse dynamic pathname like /baki/alqi-satqi/menziller/yeni-tikili/2-otaqli or /baki/ehmedli/alqi-satqi/menziller
    // Check if pathname has at least 3 parts (city/listingType/category) or 4 parts if metro/landmark slug is present
    const pathParts = pathname.split('/').filter(Boolean);
    if (pathname && pathname !== '/' && pathParts.length >= 3) {
      try {
        // Get query params from searchParams (Next.js hook) or window.location.search as fallback
        const search = searchParams ? `?${searchParams.toString()}` : (typeof window !== 'undefined' ? window.location.search : '');
        const parsed = parsePathname(pathname, search, metroStations, landmarks);
        if (parsed.listingTypeFilter !== undefined) {
          setListingTypeFilter(parsed.listingTypeFilter);
        }
        // Clean cities array - remove any UUIDs that might have been added
        const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
        const cleanedParsed = { ...parsed };
        if (cleanedParsed.cities) {
          cleanedParsed.cities = cleanedParsed.cities.filter((city: string) => !uuidPattern.test(city));
          // Validate parsed city name - if empty or invalid, keep existing cities
          if (cleanedParsed.cities.length === 0 || !cleanedParsed.cities[0]) {
            delete cleanedParsed.cities;
          }
        }
        setFilter(prev => {
          // Also clean existing cities array
          const cleanPrevCities = (prev.cities || []).filter((c) => !uuidPattern.test(c));
          // Use parsed cities if valid, otherwise keep existing
          const finalCities = cleanedParsed.cities && cleanedParsed.cities.length > 0 
            ? cleanedParsed.cities 
            : cleanPrevCities;
          return { ...prev, ...cleanedParsed, cities: finalCities };
        });
        isInitialFilterSetRef.current = true;
        setUrlParsed(true);
      } catch (error) {
        console.error('[useUrlSync] Error parsing pathname:', error);
        // On error, keep existing filter state and mark as parsed to prevent infinite loops
        isInitialFilterSetRef.current = true;
        setUrlParsed(true);
      }
    }
  }, [pathname, searchParams, setFilter, setListingTypeFilter, isInitialFilterSetRef, metroStations, landmarks]);

  // Function to update URL immediately when filters change
  const updateUrl = useCallback((newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null, skipNavigation = false) => {
    const { pathname: newPathname, query } = buildPathname(newFilter, newListingTypeFilter, metroStations, landmarks);
    let newPath = query ? `${newPathname}${query}` : newPathname;
    // Preserve view=map when in map mode
    if (viewMode === 'map') {
      const sep = newPath.includes('?') ? '&' : '?';
      newPath = `${newPath}${sep}view=map`;
    }
    const currentPath = pathname + (typeof window !== 'undefined' ? window.location.search : '');

    // Only update URL if pathname actually changed
    if (newPath !== currentPath) {
      console.log('[URL Update] Changing route from', currentPath, 'to', newPath);
      // Set flag to prevent infinite loop when pathname changes
      isUpdatingFromFilterRef.current = true;
      
      if (skipNavigation) {
        // Use replaceState to update URL without triggering navigation/reload
        if (typeof window !== 'undefined') {
          window.history.replaceState({ ...window.history.state, as: newPath, url: newPath }, '', newPath);
        }
      } else {
        // Use Next.js router.push() to update the URL immediately
        router.push(newPath);
      }
    }
  }, [router, pathname, metroStations, landmarks, viewMode]);

  // Track if we're just closing the modal (to use replaceState instead of push)
  const isClosingModalRef = useRef(false);
  
  // Update URL when filters change (debounced for search input, immediate for dropdowns)
  // Skip URL updates if filter modal is open
  useEffect(() => {
    // Don't update URL if filter modal is open
    if (isFilterModalOpen) {
      return;
    }

    // Only debounce if it's a search input change (not dropdown selection)
    // For dropdown changes, we update immediately via updateUrl() called from handlers
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Debounce URL update by 300ms for search input
    debounceTimeoutRef.current = setTimeout(() => {
      // Use replaceState if we're just closing the modal (to avoid navigation/reload)
      updateUrl(filter, listingTypeFilter, isClosingModalRef.current);
      // Reset flag after URL update
      if (isClosingModalRef.current) {
        setTimeout(() => {
          isClosingModalRef.current = false;
        }, 100);
      }
    }, 300);

    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filter.search, updateUrl, filter, listingTypeFilter, isFilterModalOpen]);
  
  return {
    urlParsed,
    updateUrl,
    isUpdatingFromFilterRef,
    setIsClosingModal: (value: boolean) => {
      isClosingModalRef.current = value;
    },
  };
};

