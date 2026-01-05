import { useState, useMemo } from 'react';
import { DEFAULT_FILTERS } from '../../constants';
import { hasActiveFilters } from '../../services/filterService';
import type { FilterState } from '../../types';

/**
 * Filter state management hook
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function useHomeFilters() {
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTERS);
  const [listingTypeFilter, setListingTypeFilter] = useState<'sale' | 'rent' | null>('sale');
  
  // Check if filters are applied (beyond defaults)
  // EXACT SAME LOGIC as in HomeView
  const hasFilters = useMemo((): boolean => {
    return hasActiveFilters(filter);
  }, [filter]);
  
  return {
    filter,
    setFilter,
    listingTypeFilter,
    setListingTypeFilter,
    hasFilters,
  };
}

