import { Suspense, lazy } from 'react';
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
}: FilterModalsContainerProps) {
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
            onModalClose={() => {
              // Set flag to prevent API calls when modal closes
              isModalClosingRef.current = true;
              // Set flag to use replaceState instead of push (to avoid navigation/reload)
              setIsClosingModal(true);
              // Reset flags after URL update completes (2 seconds should be enough)
              setTimeout(() => {
                isModalClosingRef.current = false;
                setIsClosingModal(false);
              }, 2000);
            }}
          />
        </Suspense>
      )}
    </>
  );
}

