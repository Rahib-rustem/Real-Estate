# Architecture Recommendations for Listings Module

## Current Issues

### HomeView.tsx (485 lines) - Too Many Responsibilities
1. **State Management Overload**: 15+ useState hooks managing different concerns
2. **Complex useEffect Chains**: Multiple refs to prevent duplicate API calls
3. **Mixed Concerns**: Filter logic, location logic, API calls, and UI all in one component
4. **Hard to Test**: Business logic tightly coupled with presentation
5. **Performance**: Complex dependency arrays causing unnecessary re-renders

### CreateListingView.tsx (275 lines) - Better but Can Improve
1. **Good**: Well-separated hooks and components
2. **Could Improve**: View still orchestrates too much logic
3. **Missing**: Container/Presenter pattern separation

## Recommended Architecture

### 1. **State Management Pattern**

#### Option A: Context API (Recommended for this scale)
```typescript
// contexts/FilterContext.tsx
export const FilterProvider = ({ children }) => {
  // Centralized filter state
  // URL sync logic
  // Filter validation
}

// contexts/UIStateContext.tsx  
export const UIStateProvider = ({ children }) => {
  // Modal states
  // Dropdown states
  // Loading states
}
```

#### Option B: Zustand (For larger scale)
```typescript
// stores/useFilterStore.ts
export const useFilterStore = create((set) => ({
  filter: DEFAULT_FILTERS,
  updateFilter: (updater) => set((state) => ({ filter: updater(state.filter) })),
  // ... other filter actions
}))
```

### 2. **Component Hierarchy**

```
HomeView (Container - 50-80 lines)
├── FilterBar (Presentational)
│   ├── FilterDropdowns
│   └── FilterActions
├── HomepageSections (Presentational)
│   ├── ResidentialComplexes
│   ├── VIPListings
│   └── PremiumListings
├── ListingGridContainer (Container)
│   └── ListingGrid (Presentational)
└── FilterModals (Container)
    ├── LocationModal
    ├── CityModal
    └── AdvancedFilters
```

### 3. **Custom Hooks Organization**

```
hooks/
├── home/
│   ├── useHomeFilters.ts        // Filter state + validation
│   ├── useHomeListings.ts        // API calls + pagination
│   ├── useHomeUI.ts              // UI state (modals, dropdowns)
│   └── useHomeEffects.ts         // Complex useEffect logic
├── create/
│   └── (existing structure)
└── shared/
    ├── useListings.ts
    └── useLocations.ts
```

### 4. **Business Logic Extraction**

```typescript
// services/filterService.ts
export const filterService = {
  hasActiveFilters: (filter: FilterState): boolean => { ... },
  validateFilter: (filter: FilterState): ValidationResult => { ... },
  sanitizeFilter: (filter: FilterState): FilterState => { ... },
}

// services/listingService.ts
export const listingService = {
  shouldExcludePromoted: (hasFilters: boolean): boolean => { ... },
  buildQueryParams: (filter: FilterState): string => { ... },
}
```

### 5. **Container/Presenter Pattern**

```typescript
// views/HomeView.tsx (Container - ~50 lines)
export default function HomeView() {
  const filterState = useFilterContext();
  const listingsState = useHomeListings();
  const uiState = useHomeUI();
  
  return (
    <HomeViewPresenter
      filterState={filterState}
      listingsState={listingsState}
      uiState={uiState}
    />
  );
}

// components/home/HomeViewPresenter.tsx (Presentational)
export function HomeViewPresenter({ filterState, listingsState, uiState }) {
  // Pure presentation logic
  // No business logic
  // Easy to test
}
```

## Recommended File Structure

```
modules/listings/
├── views/
│   ├── HomeView.tsx                    # Container (50-80 lines)
│   └── CreateListingView.tsx           # Container (50-80 lines)
│
├── components/
│   ├── home/                           # Home-specific components
│   │   ├── FilterBar/
│   │   │   ├── FilterBar.tsx
│   │   │   ├── FilterBarActions.tsx
│   │   │   └── index.ts
│   │   ├── ListingGridContainer/
│   │   │   ├── ListingGridContainer.tsx
│   │   │   └── index.ts
│   │   └── FilterModals/
│   │       ├── FilterModalsContainer.tsx
│   │       └── index.ts
│   ├── create/                         # Create-specific (existing)
│   └── shared/                         # Shared components
│
├── hooks/
│   ├── home/
│   │   ├── useHomeFilters.ts           # Filter state management
│   │   ├── useHomeListings.ts          # Listings API + pagination
│   │   ├── useHomeUI.ts                # UI state (modals, dropdowns)
│   │   └── useHomeEffects.ts           # Complex useEffect orchestration
│   ├── create/                         # (existing)
│   └── shared/                         # (existing)
│
├── contexts/                           # NEW: State management
│   ├── FilterContext.tsx
│   ├── UIStateContext.tsx
│   └── index.ts
│
├── services/                           # NEW: Business logic
│   ├── filterService.ts
│   ├── listingService.ts
│   └── index.ts
│
├── types.ts
├── constants/
└── utils/
```

## Implementation Priority

### Phase 1: Extract Business Logic (High Priority)
1. Create `services/filterService.ts` - Extract filter validation/checks
2. Create `hooks/home/useHomeFilters.ts` - Consolidate filter state
3. Create `hooks/home/useHomeUI.ts` - Consolidate UI state

### Phase 2: Component Breakdown (Medium Priority)
1. Extract `FilterBar` component
2. Extract `ListingGridContainer` component
3. Extract `FilterModalsContainer` component

### Phase 3: State Management (Medium Priority)
1. Create `FilterContext` for shared filter state
2. Create `UIStateContext` for modal/dropdown states
3. Refactor HomeView to use contexts

### Phase 4: Container/Presenter Pattern (Low Priority)
1. Split HomeView into Container + Presenter
2. Split CreateListingView into Container + Presenter

## Benefits

1. **Maintainability**: Each file has a single responsibility
2. **Testability**: Business logic separated from UI
3. **Reusability**: Hooks and services can be reused
4. **Performance**: Better memoization opportunities
5. **Scalability**: Easy to add new features
6. **Developer Experience**: Easier to understand and modify

## Code Quality Metrics

- **View Components**: 50-150 lines (presentation only)
- **Container Components**: 50-100 lines (orchestration only)
- **Custom Hooks**: 100-200 lines (single responsibility)
- **Services**: 50-150 lines (pure functions)
- **Components**: 50-200 lines (single responsibility)

