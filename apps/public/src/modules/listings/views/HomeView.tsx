'use client';

import { useEffect, useState, useRef, Suspense, lazy } from 'react';
import { usePathname } from 'next/navigation';
import { getDistrictsByCity, getTownshipsByCity } from '@/shared/libs/api';
import { useUrlSync, useLocations } from '../hooks';
import { useHomeFilters, useHomeUI, useHomeListings, useHomeEffects } from '../hooks/home';
import { FilterBar, ListingGridContainer, FilterModalsContainer } from '../components/home';
import { ResidentialComplexes, VIPListings, PremiumListings, AgencyListings } from '@/modules/homepage/components';

// Lazy load heavy components for better initial load performance
const FilteredVIPSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredVIPSection })));
const FilteredPremiumSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredPremiumSection })));

export default function HomeView() {
  const pathname = usePathname();
  
  // Refs for effects
  const isInitialFilterSetRef = useRef(false);
  const isModalClosingRef = useRef(false);
  
  // Custom hooks - each handles one concern
  const filterState = useHomeFilters();
  const uiState = useHomeUI();
  const listingsState = useHomeListings(filterState.filter, filterState.listingTypeFilter, filterState.hasFilters);
  
  // URL sync hook
  const { urlParsed, updateUrl, setIsClosingModal } = useUrlSync(
    filterState.filter,
    filterState.setFilter,
    filterState.listingTypeFilter,
    filterState.setListingTypeFilter,
    isInitialFilterSetRef,
    uiState.showFilters // Pass showFilters state to prevent URL updates when modal is open
  );
  
  // Location hook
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
  } = useLocations(filterState.filter, filterState.setFilter, urlParsed, pathname);
  
  // Location state (synced from useLocations hook)
  const [districts, setDistricts] = useState<any[]>([]);
  const [townships, setTownships] = useState<any[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>('');
  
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
      />

      {/* Homepage Sections */}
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
