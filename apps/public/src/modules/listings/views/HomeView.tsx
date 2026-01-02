'use client';

import { useEffect, useState, useRef, useMemo, Suspense, lazy } from 'react';
import { usePathname } from 'next/navigation';
import { PropertyCategory } from '@apartments/shared';
import { getDistrictsByCity, getTownshipsByCity, getTownshipsByDistrict } from '@/shared/libs/api';
import { useListings, useUrlSync, useLocations } from '../hooks';
import { DEFAULT_FILTERS } from '../constants';
import { FilterState } from '../types';
import {
  ListingTypeDropdown,
  CategoryDropdown,
  RoomsDropdown,
  PriceDropdown,
  ListingGrid,
} from '../components';
import { ResidentialComplexes, VIPListings, PremiumListings, AgencyListings } from '@/modules/homepage/components';

// Lazy load heavy modal and filter components for better initial load performance
const LocationModal = lazy(() => import('../components').then(mod => ({ default: mod.LocationModal })));
const CityModal = lazy(() => import('../components').then(mod => ({ default: mod.CityModal })));
const AdvancedFilters = lazy(() => import('../components').then(mod => ({ default: mod.AdvancedFilters })));
const FilteredVIPSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredVIPSection })));
const FilteredPremiumSection = lazy(() => import('../components').then(mod => ({ default: mod.FilteredPremiumSection })));

export default function HomeView() {
  const pathname = usePathname();
  
  // Filter state
  const [filter, setFilter] = useState<FilterState>(DEFAULT_FILTERS);
  const [listingTypeFilter, setListingTypeFilter] = useState<'sale' | 'rent' | null>('sale');
  
  // UI state
  const [showFilters, setShowFilters] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [showListingType, setShowListingType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  const [locationTab, setLocationTab] = useState<'rayon' | 'metro' | 'nisangah'>('rayon');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  
  // Location state
  const [districts, setDistricts] = useState<any[]>([]);
  const [townships, setTownships] = useState<any[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>('');
  
  // Refs
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isInitialFilterSetRef = useRef(false);
  const isModalClosingRef = useRef(false);
  
  // Check if filters are applied (beyond defaults)
  const hasFilters = useMemo((): boolean => {
    return !!(
      (filter.cities && filter.cities.length > 0) ||
      filter.district ||
      filter.minPrice !== undefined ||
      filter.maxPrice !== undefined ||
      (filter.rooms && filter.rooms.length > 0) ||
      filter.minArea !== undefined ||
      filter.maxArea !== undefined ||
      filter.search ||
      filter.buildingType ||
      filter.hasTitleDeed ||
      filter.hasMortgage ||
      filter.renovation !== 'any' ||
      filter.rentalType ||
      filter.officeType ||
      filter.minLandAreaSot !== undefined ||
      filter.maxLandAreaSot !== undefined ||
      filter.minFloor !== undefined ||
      filter.maxFloor !== undefined ||
      filter.excludeFirstFloor ||
      filter.excludeTopFloor ||
      filter.onlyTopFloor ||
      filter.onlyDevelopers
    );
  }, [filter]);

  // Hooks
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
    listingsLoadedRef,
    isInitialFilterSetRef: listingsInitialFilterRef,
  } = useListings(filter, listingTypeFilter, hasFilters); // Pass excludePromoted when filters are applied
  
  const { urlParsed, updateUrl, setIsClosingModal } = useUrlSync(
    filter,
    setFilter,
    listingTypeFilter,
    setListingTypeFilter,
    isInitialFilterSetRef,
    showFilters // Pass showFilters state to prevent URL updates when modal is open
  );
  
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
  } = useLocations(filter, setFilter, urlParsed, pathname);
  
  // Sync location state
  useEffect(() => {
    setDistricts(locationDistricts);
    setTownships(locationTownships);
    setBakuCityId(locationBakuCityId);
  }, [locationDistricts, locationTownships, locationBakuCityId]);
  
  // Track if initial load has been triggered (using a more robust approach)
  const initialLoadTriggeredRef = useRef(false);
  const previousFilterRef = useRef<string | null>(null);
  const loadListingsRef = useRef(loadListings);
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
  // Only depends on urlParsed, not filter, to prevent duplicate calls
  useEffect(() => {
    if (!urlParsed) return;
    if (listingsLoadedRef.current) return;
    if (initialLoadTriggeredRef.current) return; // Prevent duplicate initial loads
    if (isInitialLoadInProgressRef.current) return; // Prevent concurrent initial loads
    
    // Mark initial load as in progress
    isInitialLoadInProgressRef.current = true;
    initialLoadTriggeredRef.current = true;
    listingsLoadedRef.current = true;
    
    // Generate a unique request ID for this initial load
    const requestId = `initial-${Date.now()}-${Math.random()}`;
    initialLoadRequestIdRef.current = requestId;
    
    // Store initial filter state as JSON string for comparison (use ref to avoid dependency)
    const currentFilter = initialFilterRef.current || filter;
    previousFilterRef.current = JSON.stringify(currentFilter);
    
    // Use the request ID to ensure we only process this specific request
    loadListingsRef.current(1, false)
      .then(() => {
        // Only clear the request ID if this is still the current initial load
        if (initialLoadRequestIdRef.current === requestId) {
          initialLoadRequestIdRef.current = null;
        }
        isInitialLoadInProgressRef.current = false;
      })
      .catch(() => {
        isInitialLoadInProgressRef.current = false;
      });
    // Note: listingsLoadedRef, initialLoadTriggeredRef, etc. are refs (stable), included for lint compliance
  }, [urlParsed, filter, listingsLoadedRef, loadListingsRef]);
  
  // Debounced API call when filters change (after initial load)
  // Allow API calls while modal is open (filters update in real-time)
  // Skip API call only when modal is being closed
  useEffect(() => {
    // Don't run if initial load hasn't completed yet
    if (!listingsLoadedRef.current || !urlParsed) return;
    
    // Don't run if this is the initial load (it's handled by the initial load effect)
    if (!initialLoadTriggeredRef.current) return;
    
    // Don't run if initial load request is still in progress
    if (initialLoadRequestIdRef.current !== null) return;
    
    // Don't trigger API call if modal is being closed
    if (isModalClosingRef.current) {
      return;
    }
    
    // Check if filter actually changed (compare with previous filter)
    const currentFilterString = JSON.stringify(filter);
    if (previousFilterRef.current === currentFilterString) {
      return; // Filter hasn't changed, no need to reload
    }
    
    // Update previous filter
    previousFilterRef.current = currentFilterString;
    
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    debounceTimeoutRef.current = setTimeout(() => {
      // Double check the flag before making the API call
      if (!isModalClosingRef.current && initialLoadRequestIdRef.current === null) {
        loadListingsRef.current(1, false);
      }
    }, 500);
    
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
    // Note: listingsLoadedRef is a ref (stable), but included for exhaustive-deps compliance
  }, [filter, loadListings, urlParsed, listingsLoadedRef]);
  
  // Client-side filtering for refinement
  const filteredListings = useMemo(() => {
    let result = [...listings];
    
    if (filter.buildingType) {
      if (filter.buildingType === 'new') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.NEW_CONSTRUCTION);
      } else if (filter.buildingType === 'old') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.APARTMENTS);
      }
    }
    
    if (filter.rooms && filter.rooms.length > 0) {
      result = result.filter((l) => {
        const roomCount = l.propertyDetails?.roomCount;
        if (!roomCount) return false;
        return filter.rooms!.some((selectedRoom) => {
          if (selectedRoom === '5+') {
            return roomCount >= 5;
          }
          return roomCount === selectedRoom;
        });
      });
    }
    
    return result;
  }, [listings, filter]);
  
  const handleLoadMore = () => {
    const nextPage = currentPage + 1;
    if (nextPage <= totalPages && !loadingMore) {
      loadListings(nextPage, true);
    }
  };
  
  const handleLocationClick = async () => {
    const hasCity = filter.cities && filter.cities.length > 0;
    
    if (hasCity) {
      const selectedCityName = filter.cities[0];
      const selectedCityObj = cities.find((c) => c.name === selectedCityName);
      
      if (selectedCityObj) {
        try {
          const cityDistricts = await getDistrictsByCity(selectedCityObj.id);
          const cityTownships = await getTownshipsByCity(selectedCityObj.id);
          
          if (cityDistricts.length > 0 || cityTownships.length > 0) {
            setBakuCityId(selectedCityObj.id);
            setDistricts(cityDistricts);
            setTownships(cityTownships);
            setShowLocation(true);
            setLocationTab('rayon');
            setSelectedLocations(filter.district ? filter.district.split(', ') : []);
          }
        } catch (err) {
          console.error('Failed to check city locations:', err);
        }
      }
    }
  };
  
  return (
    <div className="bg-warm min-h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap gap-2 items-center">
            <ListingTypeDropdown
              filter={filter}
              setFilter={setFilter}
              listingTypeFilter={listingTypeFilter}
              setListingTypeFilter={setListingTypeFilter}
              showListingType={showListingType}
              setShowListingType={setShowListingType}
              setShowCategory={setShowCategory}
              setShowRooms={setShowRooms}
              setShowPrice={setShowPrice}
              updateUrl={updateUrl}
            />
            
            <CategoryDropdown
              filter={filter}
              setFilter={setFilter}
              listingTypeFilter={listingTypeFilter}
              showCategory={showCategory}
              setShowCategory={setShowCategory}
              setShowListingType={setShowListingType}
              setShowRooms={setShowRooms}
              setShowPrice={setShowPrice}
              updateUrl={updateUrl}
            />
            
            <RoomsDropdown
              filter={filter}
              setFilter={setFilter}
              listingTypeFilter={listingTypeFilter}
              showRooms={showRooms}
              setShowRooms={setShowRooms}
              setShowPrice={setShowPrice}
              updateUrl={updateUrl}
            />
            
            <PriceDropdown
              filter={filter}
              setFilter={setFilter}
              showPrice={showPrice}
              setShowPrice={setShowPrice}
              setShowRooms={setShowRooms}
            />
            
            <div className="flex-1 min-w-[220px] flex flex-wrap gap-2 items-center">
              <button
                onClick={handleLocationClick}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-left flex items-center justify-between w-full min-w-[220px]"
              >
                {/* Left side: Selected locations */}
                <div className="flex items-center flex-wrap gap-2 flex-1">
                  {filter.district ? (
                    <span className="text-sm text-gray-700">
                      {filter.district.split(', ').filter(Boolean).join(', ')}
                    </span>
                  ) : (
                    <span className="text-sm text-gray-400">Rayon, metro, nişangah</span>
                  )}
                </div>
                
                {/* Right side: Selected city */}
                {filter.cities && filter.cities.length > 0 ? (
                  <span className="text-sm font-medium ml-auto" style={{ color: '#2563eb' }}>
                    {filter.cities[0]}
                  </span>
                ) : (
                  <span className="text-sm text-gray-400 ml-auto">İstənilən şəhər</span>
                )}
              </button>
            </div>
            
            <button
              onClick={() => setShowFilters(true)}
              className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h10m-4 6h8" />
              </svg>
              Filtrlər
            </button>
            
            <button className="px-6 py-3 rounded-xl bg-primary-900 text-white font-semibold">
              Axtar
            </button>
          </div>
        </div>
      </div>

      {/* Homepage Sections */}
      <ResidentialComplexes />
      <VIPListings />
      <PremiumListings />
      <AgencyListings />

      <ListingGrid
        listings={filteredListings}
        loading={loading}
        loadingMore={loadingMore}
        error={error}
        hasMore={hasMore}
        currentPage={currentPage}
        totalPages={totalPages}
        totalCount={totalCount}
        onLoadMore={handleLoadMore}
      />
      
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
    </div>
  );
}
