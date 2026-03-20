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
  // Kirayə (rent) is a filter - when selected, show filtered sections (rent + category)
  // Mənzil (null) = both Yeni tikili and Köhnə tikili; Yeni/Köhnə = specific sub-category
  const hasFilters = useMemo((): boolean => {
    return hasActiveFilters(filter) || listingTypeFilter === 'rent';
  }, [filter, listingTypeFilter]);
  
  return {
    filter,
    setFilter,
    listingTypeFilter,
    setListingTypeFilter,
    hasFilters,
  };
}

