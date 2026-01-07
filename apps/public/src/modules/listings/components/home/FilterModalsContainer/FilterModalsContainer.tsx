import { Suspense, lazy, useRef, useEffect } from 'react';
import { getDistrictsByCity, getTownshipsByCity, getTownshipsByDistrict } from '@/shared/libs/api';
import type { FilterState } from '../../../types';

// Lazy load heavy modal and filter components for better initial load performance
const LocationModal = lazy(() => import('../../index').then(mod => ({ default: mod.LocationModal })));
const CityModal = lazy(() => import('../../index').then(mod => ({ default: mod.CityModal })));
const AdvancedFilters = lazy(() => import('../../index').then(mod => ({ default: mod.AdvancedFilters })));

interface FilterModalsContainerProps {
  filter: FilterState;
  setFilter: (updater: (prev: FilterState) => FilterState) => void;
  listingTypeFilter: 'sale' | 'rent' | null;
  setListingTypeFilter: (value: 'sale' | 'rent' | null) => void;
  showLocation: boolean;
  setShowLocation: (value: boolean) => void;
  showCityModal: boolean;
  setShowCityModal: (value: boolean) => void;
  showFilters: boolean;
  setShowFilters: (value: boolean) => void;
  locationTab: 'rayon' | 'metro' | 'nisangah';
  setLocationTab: (value: 'rayon' | 'metro' | 'nisangah') => void;
  selectedLocations: string[];
  setSelectedLocations: (value: string[]) => void;
  districts: any[];
  setDistricts: (value: any[]) => void;
  townships: any[];
  setTownships: (value: any[]) => void;
  bakuCityId: string;
  setBakuCityId: (value: string) => void;
  cities: any[];
  selectedCities: any[];
  setSelectedCities: (value: any[]) => void;
  metroStations: any[];
  landmarks: any[];
  isModalClosingRef: React.MutableRefObject<boolean>;
  setIsClosingModal: (value: boolean) => void;
  updateUrl: (newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null, skipNavigation?: boolean) => void;
  loadListings: (page: number, append: boolean) => Promise<void>;
  totalCount?: number;
  loading?: boolean;
}

export function FilterModalsContainer({
  filter,
  setFilter,
  listingTypeFilter,
  setListingTypeFilter,
  showLocation,
  setShowLocation,
  showCityModal,
  setShowCityModal,
  showFilters,
  setShowFilters,
  locationTab,
  setLocationTab,
  selectedLocations,
  setSelectedLocations,
  districts,
  setDistricts,
  townships,
  setTownships,
  bakuCityId,
  setBakuCityId,
  cities,
  selectedCities,
  setSelectedCities,
  metroStations,
  landmarks,
  isModalClosingRef,
  setIsClosingModal,
  updateUrl,
  loadListings,
  totalCount,
  loading,
}: FilterModalsContainerProps) {
  // Use ref to store latest filter state to avoid stale closures
  const filterRef = useRef(filter);
  const listingTypeFilterRef = useRef(listingTypeFilter);
  
  // Keep refs in sync with props
  useEffect(() => {
    filterRef.current = filter;
  }, [filter]);
  
  useEffect(() => {
    listingTypeFilterRef.current = listingTypeFilter;
  }, [listingTypeFilter]);
  
  return (
    <>
      {/* Lazy-loaded modals with Suspense for better performance */}
      {showLocation && (
        <Suspense fallback={null}>
          <LocationModal
            showLocation={showLocation}
            setShowLocation={setShowLocation}
            filter={filter}
            setFilter={setFilter}
            selectedLocations={selectedLocations}
            setSelectedLocations={setSelectedLocations}
            districts={districts}
            townships={townships}
            metroStations={metroStations}
            landmarks={landmarks}
            cities={cities}
            selectedCities={selectedCities}
            setSelectedCities={setSelectedCities}
            setShowCityModal={setShowCityModal}
            setBakuCityId={setBakuCityId}
            setDistricts={setDistricts}
            setTownships={setTownships}
            getDistrictsByCity={getDistrictsByCity}
            getTownshipsByCity={getTownshipsByCity}
            getTownshipsByDistrict={getTownshipsByDistrict}
          />
        </Suspense>
      )}
      
      {showCityModal && (
        <Suspense fallback={null}>
          <CityModal
            showCityModal={showCityModal}
            setShowCityModal={setShowCityModal}
            filter={filter}
            setFilter={setFilter}
            cities={cities}
            selectedCities={selectedCities}
            setSelectedCities={setSelectedCities}
            setShowLocation={setShowLocation}
            setLocationTab={setLocationTab}
            setSelectedLocations={setSelectedLocations}
            setBakuCityId={setBakuCityId}
            setDistricts={setDistricts}
            setTownships={setTownships}
          />
        </Suspense>
      )}
      
      {showFilters && (
        <Suspense fallback={null}>
          <AdvancedFilters
            showFilters={showFilters}
            setShowFilters={setShowFilters}
            filter={filter}
            setFilter={setFilter}
            listingTypeFilter={listingTypeFilter}
            setListingTypeFilter={setListingTypeFilter}
            cities={cities}
            selectedCities={selectedCities}
            setSelectedCities={setSelectedCities}
            setShowCityModal={setShowCityModal}
            setShowLocation={setShowLocation}
            setLocationTab={setLocationTab}
            setSelectedLocations={setSelectedLocations}
            setBakuCityId={setBakuCityId}
            setDistricts={setDistricts}
            setTownships={setTownships}
            updateUrl={updateUrl}
            totalCount={totalCount}
            loadListings={loadListings}
            loading={loading}
            onModalClose={() => {
              // Use refs to get the latest filter state (avoids stale closures)
              const latestFilter = filterRef.current;
              const latestListingTypeFilter = listingTypeFilterRef.current;
              
              // Update URL first with replaceState (to avoid navigation/reload)
              setIsClosingModal(true);
              updateUrl(latestFilter, latestListingTypeFilter, true);
              
              // Set flag to prevent duplicate API calls
              isModalClosingRef.current = true;
              
              // After URL is updated, trigger API call and reset flags
              setTimeout(() => {
                // Reset flags
                isModalClosingRef.current = false;
                setIsClosingModal(false);
                
                // Trigger API call to fetch filtered data
                loadListings(1, false).catch((err) => {
                  console.error('Failed to load listings after filter:', err);
                });
              }, 100);
            }}
          />
        </Suspense>
      )}
    </>
  );
}

