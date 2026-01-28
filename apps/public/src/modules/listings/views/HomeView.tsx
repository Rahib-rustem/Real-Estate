'use client';

import { useEffect, useState, useRef, Suspense, lazy } from 'react';
import { usePathname } from 'next/navigation';
import { PropertyCategory } from '@apartments/shared';
import { getDistrictsByCity, getTownshipsByCity } from '@/shared/libs/api';
import { useUrlSync, useLocations } from '../hooks';
import { useHomeFilters, useHomeUI, useHomeListings, useHomeEffects } from '../hooks/home';
import { FilterBar, ListingGridContainer, FilterModalsContainer } from '../components/home';
import { ResidentialComplexes, VIPListings, PremiumListings, AgencyListings } from '@/modules/homepage/components';
import { FilterChips } from '../components';
import { SortDropdown } from '../components/FilterDropdowns';
import { QuickCategoryButtons } from '../components/QuickCategoryButtons';

// Lazy load heavy components for better initial load performance
const FilteredVIPSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredVIPSection })));
const FilteredPremiumSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredPremiumSection })));
const FilteredRegularSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredRegularSection })));

export default function HomeView() {
  const pathname = usePathname();
  
  // Refs for effects
  const isInitialFilterSetRef = useRef(false);
  const isModalClosingRef = useRef(false);
  
  // Custom hooks - each handles one concern
  const filterState = useHomeFilters();
  const uiState = useHomeUI();
  const listingsState = useHomeListings(filterState.filter, filterState.listingTypeFilter, filterState.hasFilters);
  
  // Location hook (load first to get metro/landmarks for URL sync)
  const {
    districts: locationDistricts,
    setDistricts: setLocationDistricts,
    townships: locationTownships,
    setTownships: setLocationTownships,
    cities,
    selectedCities,
    setSelectedCities,
    bakuCityId: locationBakuCityId,
    metroStations,
    landmarks,
  } = useLocations(filterState.filter, filterState.setFilter, false, pathname);
  
  // URL sync hook (needs metro/landmarks for pathname building/parsing)
  const { urlParsed, updateUrl, setIsClosingModal } = useUrlSync(
    filterState.filter,
    filterState.setFilter,
    filterState.listingTypeFilter,
    filterState.setListingTypeFilter,
    isInitialFilterSetRef,
    uiState.showFilters, // Pass showFilters state to prevent URL updates when modal is open
    metroStations,
    landmarks
  );
  
  // Location state (synced from useLocations hook)
  const [districts, setDistricts] = useState<any[]>([]);
  const [townships, setTownships] = useState<any[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>('');
  const [showSort, setShowSort] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  
  // Sync location state from useLocations hook
  useEffect(() => {
    setDistricts(locationDistricts);
    setTownships(locationTownships);
    setBakuCityId(locationBakuCityId);
  }, [locationDistricts, locationTownships, locationBakuCityId]);
  
  // Complex effects orchestration
  useHomeEffects(
    filterState.filter,
    filterState.listingTypeFilter,
    listingsState.loadListings,
    urlParsed,
    listingsState.listingsLoadedRef,
    isModalClosingRef
  );
  
  // Event handlers
  const handleLocationClick = async () => {
    const hasCity = filterState.filter.cities && filterState.filter.cities.length > 0;
    
    if (hasCity) {
      const selectedCityName = filterState.filter.cities[0];
      const selectedCityObj = cities.find((c) => c.name === selectedCityName);
      
      if (selectedCityObj) {
        try {
          const cityDistricts = await getDistrictsByCity(selectedCityObj.id);
          const cityTownships = await getTownshipsByCity(selectedCityObj.id);
          
          if (cityDistricts.length > 0 || cityTownships.length > 0) {
            setBakuCityId(selectedCityObj.id);
            setDistricts(cityDistricts);
            setTownships(cityTownships);
            uiState.setShowLocation(true);
            uiState.setLocationTab('rayon');
            uiState.setSelectedLocations(filterState.filter.district ? filterState.filter.district.split(', ') : []);
          }
        } catch (err) {
          console.error('Failed to check city locations:', err);
        }
      }
    }
  };
  
  return (
    <div className="bg-warm min-h-full">
      <FilterBar
        filter={filterState.filter}
        listingTypeFilter={filterState.listingTypeFilter}
        setFilter={filterState.setFilter}
        setListingTypeFilter={filterState.setListingTypeFilter}
        showListingType={uiState.showListingType}
        setShowListingType={uiState.setShowListingType}
        showCategory={uiState.showCategory}
        setShowCategory={uiState.setShowCategory}
        showRooms={uiState.showRooms}
        setShowRooms={uiState.setShowRooms}
        showPrice={uiState.showPrice}
        setShowPrice={uiState.setShowPrice}
        updateUrl={updateUrl}
        onLocationClick={handleLocationClick}
        onFiltersClick={() => uiState.setShowFilters(true)}
        filterCount={(() => {
          if (!filterState.hasFilters) return 0;
          let count = 0;
          const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
          if (filterState.filter.cities && filterState.filter.cities.length > 0 && 
              filterState.filter.cities.some(c => !uuidPattern.test(c))) count++;
          if (filterState.filter.district) count++;
          if (filterState.filter.minPrice !== undefined || filterState.filter.maxPrice !== undefined) count++;
          if (filterState.filter.rooms && filterState.filter.rooms.length > 0) count++;
        
          // Count any specific category selection (not null/default "Mənzil")
          if (filterState.filter.propertyCategory !== null && filterState.filter.propertyCategory !== undefined) count++;
          if (filterState.filter.commercialType) count++;
          if (filterState.filter.hasTitleDeed) count++;
          if (filterState.filter.hasMortgage) count++;
          if (filterState.filter.renovation && filterState.filter.renovation !== 'any') count++;
          if (filterState.filter.onlyDevelopers) count++;
          return count;
        })()}
      />

      {/* Quick Category Buttons */}
      <QuickCategoryButtons
        currentCategory={filterState.filter.propertyCategory}
        currentBuildingType={filterState.filter.buildingType}
        currentCommercialType={filterState.filter.commercialType}
        currentCity={filterState.filter.cities && filterState.filter.cities.length > 0 ? filterState.filter.cities[0] : undefined}
      />

      {/* Filter Chips */}
      <FilterChips
        filter={filterState.filter}
        setFilter={filterState.setFilter}
        selectedCities={selectedCities}
        setSelectedCities={setSelectedCities}
        showLocation={uiState.showLocation}
        setShowLocation={uiState.setShowLocation}
        setSelectedLocations={uiState.setSelectedLocations}
        listingsLoadedRef={listingsState.listingsLoadedRef}
        loadListings={listingsState.loadListings}
        updateUrl={updateUrl}
        listingTypeFilter={filterState.listingTypeFilter}
        metroStations={metroStations}
        landmarks={landmarks}
      />

      {/* Homepage Sections - Show only on home page (/) when no filters are active */}
      {pathname === '/' && !filterState.hasFilters && (
        <>
          <ResidentialComplexes />
          <AgencyListings />
          <VIPListings />
          <PremiumListings />
        </>
      )}

      {/* Filtered Sections - Show when filters are active (category, price, etc.) */}
      {filterState.hasFilters && (
        <>
          <Suspense fallback={null}>
            <FilteredVIPSection 
              filter={filterState.filter} 
              listingTypeFilter={filterState.listingTypeFilter} 
            />
          </Suspense>
          <Suspense fallback={null}>
            <FilteredPremiumSection 
              filter={filterState.filter} 
              listingTypeFilter={filterState.listingTypeFilter} 
            />
          </Suspense>
          <Suspense fallback={null}>
            <FilteredRegularSection 
              filter={filterState.filter} 
              listingTypeFilter={filterState.listingTypeFilter} 
            />
          </Suspense>
        </>
      )}

      {/* Results Count, Sort, and View Toggle */}
      <div className="bg-white border-b border-gray-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`flex items-center gap-2 px-4 py-2 rounded-xl ${
                listingsState.totalCount > 0 
                  ? 'bg-primary-50 text-primary-900' 
                  : 'bg-gray-100 text-gray-600'
              }`}>
                <svg className={`w-5 h-5 ${listingsState.totalCount > 0 ? 'text-primary-700' : 'text-gray-500'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />
                </svg>
                <span className="text-sm font-bold">
                  {listingsState.totalCount > 0 ? (
                    <span className="text-primary-900">{listingsState.totalCount.toLocaleString('az-AZ')} <span className="font-normal text-primary-700">elan tapıldı</span></span>
                  ) : (
                    <span className="text-gray-600">Elan tapılmadı</span>
                  )}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {/* View Toggle */}
              <div className="flex items-center gap-1 bg-gray-100 rounded-xl p-1 border border-gray-200">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2.5 rounded-lg transition-all duration-200 ${
                    viewMode === 'grid'
                      ? 'bg-white text-primary-900 shadow-md scale-105'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  aria-label="Grid view"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                  </svg>
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2.5 rounded-lg transition-all duration-200 ${
                    viewMode === 'list'
                      ? 'bg-white text-primary-900 shadow-md scale-105'
                      : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                  }`}
                  aria-label="List view"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
                  </svg>
                </button>
              </div>
              <SortDropdown
                filter={filterState.filter}
                setFilter={filterState.setFilter}
                showSort={showSort}
                setShowSort={setShowSort}
                setShowListingType={uiState.setShowListingType}
                setShowCategory={uiState.setShowCategory}
                setShowRooms={uiState.setShowRooms}
                setShowPrice={uiState.setShowPrice}
                updateUrl={updateUrl}
                listingTypeFilter={filterState.listingTypeFilter}
              />
            </div>
          </div>
        </div>
      </div>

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
        viewMode={viewMode}
      />
      
      <FilterModalsContainer
        filter={filterState.filter}
        setFilter={filterState.setFilter}
        listingTypeFilter={filterState.listingTypeFilter}
        setListingTypeFilter={filterState.setListingTypeFilter}
        showLocation={uiState.showLocation}
        setShowLocation={uiState.setShowLocation}
        showCityModal={uiState.showCityModal}
        setShowCityModal={uiState.setShowCityModal}
        showFilters={uiState.showFilters}
        setShowFilters={uiState.setShowFilters}
        locationTab={uiState.locationTab}
        setLocationTab={uiState.setLocationTab}
        selectedLocations={uiState.selectedLocations}
        setSelectedLocations={uiState.setSelectedLocations}
        districts={districts}
        setDistricts={setDistricts}
        townships={townships}
        setTownships={setTownships}
        bakuCityId={bakuCityId}
        setBakuCityId={setBakuCityId}
        cities={cities}
        selectedCities={selectedCities}
        setSelectedCities={setSelectedCities}
        metroStations={metroStations}
        landmarks={landmarks}
        isModalClosingRef={isModalClosingRef}
        setIsClosingModal={setIsClosingModal}
        updateUrl={updateUrl}
        loadListings={listingsState.loadListings}
        totalCount={listingsState.totalCount}
        loading={listingsState.loading}
      />
    </div>
  );
}
