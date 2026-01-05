# Refactoring Example: HomeView

## Before (Current - 485 lines)

```typescript
// views/HomeView.tsx - TOO MUCH RESPONSIBILITY
export default function HomeView() {
  // 15+ useState hooks
  // Complex useEffect chains
  // Business logic mixed with UI
  // Hard to test
  // Hard to maintain
}
```

## After (Recommended - ~80 lines)

### 1. Extract Filter Logic Hook

```typescript
// hooks/home/useHomeFilters.ts
export function useHomeFilters() {
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTERS);
  const [listingTypeFilter, setListingTypeFilter] = useState<'sale' | 'rent' | null>('sale');
  
  const hasFilters = useMemo(() => filterService.hasActiveFilters(filter), [filter]);
  
  const updateFilter = useCallback((updater: (prev: FilterState) => FilterState) => {
    setFilter(prev => {
      const updated = updater(prev);
      return filterService.sanitizeFilter(updated);
    });
  }, []);
  
  return {
    filter,
    listingTypeFilter,
    hasFilters,
    setFilter: updateFilter,
    setListingTypeFilter,
  };
}
```

### 2. Extract UI State Hook

```typescript
// hooks/home/useHomeUI.ts
export function useHomeUI() {
  const [showFilters, setShowFilters] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [showListingType, setShowListingType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  
  // Close all modals
  const closeAllModals = useCallback(() => {
    setShowFilters(false);
    setShowLocation(false);
    setShowCityModal(false);
    setShowRooms(false);
    setShowPrice(false);
    setShowListingType(false);
    setShowCategory(false);
  }, []);
  
  return {
    modals: {
      filters: { isOpen: showFilters, open: () => setShowFilters(true), close: () => setShowFilters(false) },
      location: { isOpen: showLocation, open: () => setShowLocation(true), close: () => setShowLocation(false) },
      city: { isOpen: showCityModal, open: () => setShowCityModal(true), close: () => setShowCityModal(false) },
    },
    dropdowns: {
      rooms: { isOpen: showRooms, toggle: () => setShowRooms(prev => !prev), close: () => setShowRooms(false) },
      price: { isOpen: showPrice, toggle: () => setShowPrice(prev => !prev), close: () => setShowPrice(false) },
      listingType: { isOpen: showListingType, toggle: () => setShowListingType(prev => !prev), close: () => setShowListingType(false) },
      category: { isOpen: showCategory, toggle: () => setShowCategory(prev => !prev), close: () => setShowCategory(false) },
    },
    closeAllModals,
  };
}
```

### 3. Extract Listings Logic Hook

```typescript
// hooks/home/useHomeListings.ts
export function useHomeListings(filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null, hasFilters: boolean) {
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
  } = useListings(filter, listingTypeFilter, hasFilters);
  
  const handleLoadMore = useCallback(() => {
    const nextPage = currentPage + 1;
    if (nextPage <= totalPages && !loadingMore) {
      loadListings(nextPage, true);
    }
  }, [currentPage, totalPages, loadingMore, loadListings]);
  
  // Client-side filtering
  const filteredListings = useMemo(() => {
    return listingService.applyClientFilters(listings, filter);
  }, [listings, filter]);
  
  return {
    listings: filteredListings,
    error,
    loading,
    loadingMore,
    hasMore,
    currentPage,
    totalPages,
    totalCount,
    handleLoadMore,
  };
}
```

### 4. Extract Complex Effects Hook

```typescript
// hooks/home/useHomeEffects.ts
export function useHomeEffects(
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  loadListings: (page: number, append: boolean) => Promise<void>,
  urlParsed: boolean
) {
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const previousFilterRef = useRef<string | null>(null);
  
  // Initial load effect
  useEffect(() => {
    if (!urlParsed) return;
    // Initial load logic here
  }, [urlParsed, loadListings]);
  
  // Debounced filter change effect
  useEffect(() => {
    if (!urlParsed) return;
    
    const currentFilterString = JSON.stringify(filter);
    if (previousFilterRef.current === currentFilterString) return;
    
    previousFilterRef.current = currentFilterString;
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      loadListings(1, false);
    }, 500);
    
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filter, loadListings, urlParsed]);
}
```

### 5. Extract Filter Bar Component

```typescript
// components/home/FilterBar/FilterBar.tsx
interface FilterBarProps {
  filter: FilterState;
  listingTypeFilter: 'sale' | 'rent' | null;
  onFilterChange: (updater: (prev: FilterState) => FilterState) => void;
  onListingTypeChange: (type: 'sale' | 'rent' | null) => void;
  onLocationClick: () => void;
  onFiltersClick: () => void;
  dropdowns: ReturnType<typeof useHomeUI>['dropdowns'];
}

export function FilterBar({
  filter,
  listingTypeFilter,
  onFilterChange,
  onListingTypeChange,
  onLocationClick,
  onFiltersClick,
  dropdowns,
}: FilterBarProps) {
  return (
    <div className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-wrap gap-2 items-center">
          <ListingTypeDropdown
            filter={filter}
            setFilter={onFilterChange}
            listingTypeFilter={listingTypeFilter}
            setListingTypeFilter={onListingTypeChange}
            {...dropdowns.listingType}
          />
          <CategoryDropdown
            filter={filter}
            setFilter={onFilterChange}
            listingTypeFilter={listingTypeFilter}
            {...dropdowns.category}
          />
          <RoomsDropdown
            filter={filter}
            setFilter={onFilterChange}
            listingTypeFilter={listingTypeFilter}
            {...dropdowns.rooms}
          />
          <PriceDropdown
            filter={filter}
            setFilter={onFilterChange}
            {...dropdowns.price}
          />
          <LocationButton
            filter={filter}
            onClick={onLocationClick}
          />
          <FiltersButton onClick={onFiltersClick} />
          <SearchButton />
        </div>
      </div>
    </div>
  );
}
```

### 6. Refactored HomeView (Container)

```typescript
// views/HomeView.tsx - CLEAN & FOCUSED (~80 lines)
'use client';

import { Suspense, lazy } from 'react';
import { usePathname } from 'next/navigation';
import { useHomeFilters } from '../hooks/home/useHomeFilters';
import { useHomeUI } from '../hooks/home/useHomeUI';
import { useHomeListings } from '../hooks/home/useHomeListings';
import { useHomeEffects } from '../hooks/home/useHomeEffects';
import { useUrlSync } from '../hooks/useUrlSync';
import { useLocations } from '../hooks/useLocations';
import { FilterBar } from '../components/home/FilterBar';
import { ListingGridContainer } from '../components/home/ListingGridContainer';
import { FilterModalsContainer } from '../components/home/FilterModalsContainer';
import { ResidentialComplexes, VIPListings, PremiumListings, AgencyListings } from '@/modules/homepage/components';

const FilteredVIPSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredVIPSection })));
const FilteredPremiumSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredPremiumSection })));

export default function HomeView() {
  const pathname = usePathname();
  
  // Custom hooks - each handles one concern
  const filterState = useHomeFilters();
  const uiState = useHomeUI();
  const listingsState = useHomeListings(filterState.filter, filterState.listingTypeFilter, filterState.hasFilters);
  const { urlParsed, updateUrl } = useUrlSync(
    filterState.filter,
    filterState.setFilter,
    filterState.listingTypeFilter,
    filterState.setListingTypeFilter,
    uiState.modals.filters.isOpen
  );
  const locationState = useLocations(filterState.filter, filterState.setFilter, urlParsed, pathname);
  
  // Complex effects orchestration
  useHomeEffects(
    filterState.filter,
    filterState.listingTypeFilter,
    listingsState.loadListings,
    urlParsed
  );
  
  // Event handlers
  const handleLocationClick = useCallback(() => {
    // Location click logic
  }, [locationState, filterState.filter]);
  
  return (
    <div className="bg-warm min-h-full">
      <FilterBar
        filter={filterState.filter}
        listingTypeFilter={filterState.listingTypeFilter}
        onFilterChange={filterState.setFilter}
        onListingTypeChange={filterState.setListingTypeFilter}
        onLocationClick={handleLocationClick}
        onFiltersClick={uiState.modals.filters.open}
        dropdowns={uiState.dropdowns}
      />
      
      <ResidentialComplexes />
      <VIPListings />
      <PremiumListings />
      <AgencyListings />
      
      <ListingGridContainer
        listings={listingsState.listings}
        loading={listingsState.loading}
        loadingMore={listingsState.loadingMore}
        error={listingsState.error}
        hasMore={listingsState.hasMore}
        currentPage={listingsState.currentPage}
        totalPages={listingsState.totalPages}
        totalCount={listingsState.totalCount}
        onLoadMore={listingsState.handleLoadMore}
      />
      
      <FilterModalsContainer
        filter={filterState.filter}
        setFilter={filterState.setFilter}
        listingTypeFilter={filterState.listingTypeFilter}
        setListingTypeFilter={filterState.setListingTypeFilter}
        modals={uiState.modals}
        locationState={locationState}
      />
    </div>
  );
}
```

## Key Improvements

1. **Single Responsibility**: Each hook/component has one job
2. **Testability**: Business logic separated from UI
3. **Reusability**: Hooks can be used in other views
4. **Maintainability**: Easy to find and fix bugs
5. **Readability**: Clear data flow and dependencies
6. **Performance**: Better memoization opportunities

## Testing Example

```typescript
// hooks/home/__tests__/useHomeFilters.test.ts
describe('useHomeFilters', () => {
  it('should detect active filters', () => {
    const { result } = renderHook(() => useHomeFilters());
    
    act(() => {
      result.current.setFilter(prev => ({ ...prev, minPrice: 1000 }));
    });
    
    expect(result.current.hasFilters).toBe(true);
  });
});
```

