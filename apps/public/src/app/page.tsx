'use client';

import { useEffect, useMemo, useState, useRef, useCallback } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import { ListingCard } from '@/components/ListingCard';
import { getListings, getAllCities, getDistrictsByCity, getTownshipsByCity, getAllMetroStations, getAllLandmarks, cityHasDistrictsOrTownships, City, District, Township, MetroStation, Landmark } from '@/lib/api';
import { ListingResponse, ListingType, PropertyCategory } from '@apartments/shared';
import { useI18n } from '@/contexts/I18nContext';
import { buildPathname, parsePathname } from '@/modules/listings/utils/pathname';
import { FilterState } from '@/modules/listings/types';

export default function Home() {
  const { t } = useI18n();
  const router = useRouter();
  const pathname = usePathname();
  const [listings, setListings] = useState<ListingResponse[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const listingsLoadedRef = useRef(false);
  const locationsLoadedRef = useRef(false);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isUpdatingFromFilterRef = useRef(false);
  const [urlParsed, setUrlParsed] = useState(false);
  const isInitialFilterSetRef = useRef(false);
  const ITEMS_PER_PAGE = 20;
  const [showFilters, setShowFilters] = useState(false);
  const [showLocation, setShowLocation] = useState(false);
  const [showCityModal, setShowCityModal] = useState(false);
  const [showRooms, setShowRooms] = useState(false);
  const [showPrice, setShowPrice] = useState(false);
  const [showListingType, setShowListingType] = useState(false);
  const [showCategory, setShowCategory] = useState(false);
  const [locationTab, setLocationTab] = useState<'rayon' | 'metro' | 'nisangah'>('rayon');
  const [selectedLocations, setSelectedLocations] = useState<string[]>([]);
  const [districts, setDistricts] = useState<District[]>([]);
  const [townships, setTownships] = useState<Township[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [selectedCities, setSelectedCities] = useState<City[]>([]);
  const [bakuCityId, setBakuCityId] = useState<string>('');
  const [locationSearch, setLocationSearch] = useState('');
  const [citySearch, setCitySearch] = useState('');
  const [metroStations, setMetroStations] = useState<MetroStation[]>([]);
  const [landmarks, setLandmarks] = useState<Landmark[]>([]);
  // Track if user has explicitly selected a listing type (for filtering)
  // Default: sale (Alış)
  const [listingTypeFilter, setListingTypeFilter] = useState<'sale' | 'rent' | null>('sale');
  
  // Default filters: Alış (sale), Mənzil (apartments), Bakı
  const [filter, setFilter] = useState<FilterState>({
    search: '',
    cities: [], // Will be set to Bakı after cities load
    listingType: 'sale', // Default: Alış
    propertyCategory: PropertyCategory.APARTMENTS, // Default: Mənzil
    commercialType: null,
    buildingType: null, // Both Yeni tikili and Köhnə tikili together (no filter)
    officeType: null,
    minPrice: undefined,
    maxPrice: undefined,
    rooms: [],
    sortBy: 'createdAt',
    sortOrder: 'desc',
    district: undefined,
    hasTitleDeed: false,
    hasMortgage: false,
    renovation: 'any',
    rentalType: null,
    minArea: undefined,
    maxArea: undefined,
    minLandAreaSot: undefined,
    maxLandAreaSot: undefined,
    minFloor: undefined,
    maxFloor: undefined,
    excludeFirstFloor: false,
    excludeTopFloor: false,
    onlyTopFloor: false,
    onlyDevelopers: false,
    listingId: undefined, // No default listingId - should be empty
  });

  // Build API filters helper function
  const buildApiFilters = (page: number) => {
    const apiFilters: any = {
      page, 
      limit: ITEMS_PER_PAGE,
      // Don't send listingType by default - show all listings (sale + rent)
      // Only send listingType if user explicitly selects a tab (not the default 'sale')
      // For now, we'll keep the UI default as 'sale' but not filter by it in API
      // This way users see all listings by default
      propertyCategory: filter.propertyCategory || undefined,
      minPrice: filter.minPrice,
      maxPrice: filter.maxPrice,
      cities: filter.cities && filter.cities.length > 0 ? filter.cities : undefined,
      district: filter.district,
      search: filter.search || undefined,
      sortBy: filter.sortBy,
      sortOrder: filter.sortOrder,
      // Only send listingType if user explicitly selected a tab
      listingType: listingTypeFilter ? (listingTypeFilter === 'sale' ? ListingType.SALE : ListingType.RENT) : undefined,
      // Add buildingType filter
      buildingType: filter.buildingType || undefined,
      // Handle room count: single value or multiple
      roomCount: filter.rooms && filter.rooms.length === 1 && typeof filter.rooms[0] === 'number' ? filter.rooms[0] : undefined,
      // Multiple room counts
      roomCounts: filter.rooms && filter.rooms.length > 1 ? filter.rooms.filter((r): r is number => typeof r === 'number') : undefined,
      minArea: filter.minArea,
      maxArea: filter.maxArea,
      minLandAreaSot: filter.minLandAreaSot,
      maxLandAreaSot: filter.maxLandAreaSot,
      minFloor: filter.minFloor,
      maxFloor: filter.maxFloor,
      renovationStatus: filter.renovation && filter.renovation !== 'any' ? filter.renovation : undefined,
      hasTitleDeed: filter.hasTitleDeed || undefined,
      hasMortgage: filter.hasMortgage || undefined,
      rentalType: filter.rentalType || undefined,
      officeType: filter.officeType || undefined,
      excludeFirstFloor: filter.excludeFirstFloor || undefined,
      excludeTopFloor: filter.excludeTopFloor || undefined,
      onlyTopFloor: filter.onlyTopFloor || undefined,
      onlyDevelopers: filter.onlyDevelopers || undefined,
      listingId: filter.listingId,
    };
    
    // Remove undefined values
    Object.keys(apiFilters).forEach((key) => {
      if (apiFilters[key] === undefined) {
        delete apiFilters[key];
      }
    });
    
    return apiFilters;
  };

  // Load listings function - wrapped in useCallback to avoid stale closures
  const loadListings = useCallback(async (page: number, append: boolean = false) => {
    try {
      if (!append) {
        setLoading(true);
      } else {
        setLoadingMore(true);
      }
      setError(null);
      
      const apiFilters = buildApiFilters(page);
      const response = await getListings(apiFilters);
      
      if (append) {
        setListings(prev => [...prev, ...(response.data || [])]);
      } else {
        setListings(response.data || []);
        setCurrentPage(1);
      }
      
      setTotalPages(response.totalPages || 1);
      setTotalCount(response.total || 0);
      setHasMore(page < (response.totalPages || 1));
      setCurrentPage(page);
      
      // After initial load completes, allow filter changes to trigger new loads
      if (isInitialFilterSetRef.current) {
        isInitialFilterSetRef.current = false;
      }
  } catch (err) {
    console.error(err);
      setError('Failed to load listings');
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filter]);

  // Parse URL on mount and when pathname changes
  useEffect(() => {
    // Skip if we're updating from a filter change (to prevent infinite loop)
    if (isUpdatingFromFilterRef.current) {
      isUpdatingFromFilterRef.current = false;
      return;
    }
    
    if (pathname === '/') {
      // Root path - use default filters (already set in state)
      setListingTypeFilter('sale');
      setFilter(prev => ({
        ...prev,
        listingType: 'sale',
        propertyCategory: PropertyCategory.APARTMENTS,
        buildingType: null,
        rooms: undefined,
      }));
      isInitialFilterSetRef.current = true;
      setUrlParsed(true);
      return;
    }
    
    // Parse dynamic pathname like /baki/alqi-satqi/menziller/yeni-tikili/2-otaqli
    if (pathname && pathname.startsWith('/baki/')) {
      const parsed = parsePathname(pathname);
      if (parsed.listingTypeFilter !== undefined) {
        setListingTypeFilter(parsed.listingTypeFilter);
      }
      // Clean cities array - remove any UUIDs that might have been added
      const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      const cleanedParsed = { ...parsed };
      if (cleanedParsed.cities) {
        cleanedParsed.cities = cleanedParsed.cities.filter((city: string) => !uuidPattern.test(city));
      }
      setFilter(prev => {
        // Also clean existing cities array
        const cleanPrevCities = (prev.cities || []).filter((c) => !uuidPattern.test(c));
        return { ...prev, ...cleanedParsed, cities: cleanedParsed.cities || cleanPrevCities };
      });
      isInitialFilterSetRef.current = true;
      setUrlParsed(true);
    }
  }, [pathname]);

  // Function to update URL immediately when filters change
  const updateUrl = useCallback((newFilter: FilterState, newListingTypeFilter: 'sale' | 'rent' | null) => {
    const { pathname: newPathname, query } = buildPathname(newFilter, newListingTypeFilter);
    const newPath = query ? `${newPathname}${query}` : newPathname;
    const currentPath = pathname + (typeof window !== 'undefined' ? window.location.search : '');
    
    // Only update URL if pathname actually changed
    if (newPath !== currentPath) {
      console.log('[URL Update] Changing route from', currentPath, 'to', newPath);
      // Set flag to prevent infinite loop when pathname changes
      isUpdatingFromFilterRef.current = true;
      // Use Next.js router.push() to update the URL immediately
      // In Next.js 15, router.push() updates the URL and triggers navigation
      router.push(newPath);
    }
  }, [router, pathname]);

  // Update URL when filters change (debounced for search input, immediate for dropdowns)
  useEffect(() => {
    // Only debounce if it's a search input change (not dropdown selection)
    // For dropdown changes, we update immediately via updateUrl() called from handlers
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Debounce URL update by 300ms for search input
    debounceTimeoutRef.current = setTimeout(() => {
      updateUrl(filter, listingTypeFilter);
    }, 300);
    
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filter.search, updateUrl]);

  // Initial load - wait for URL to be parsed first
  useEffect(() => {
    // Wait for URL to be parsed before loading
    if (!urlParsed) return;
    
    // Prevent duplicate calls
    if (listingsLoadedRef.current) return;
    listingsLoadedRef.current = true;
    
    // Load listings with the filters from URL (or defaults if root path)
    loadListings(1, false);
  }, [urlParsed, loadListings]);

  // Debounced API call when filters change (after initial load)
  useEffect(() => {
    // Skip if this is the initial filter set from URL parsing
    if (isInitialFilterSetRef.current && !listingsLoadedRef.current) {
      // Initial filters are being set, let the initial load handle it
      return;
    }
    
    // Skip if initial load hasn't happened yet or URL hasn't been parsed
    if (!listingsLoadedRef.current || !urlParsed) return;

    // Clear previous timeout
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }

    // Set loading state immediately for better UX
    setLoading(true);

    // Debounce API call by 500ms
    debounceTimeoutRef.current = setTimeout(() => {
      loadListings(1, false);
    }, 500); // 500ms debounce

    // Cleanup timeout on unmount or filter change
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, [filter, loadListings]);

  // Removed Intersection Observer - using "Load more" button instead

  // Load cities, districts, townships, metro stations, and landmarks
  useEffect(() => {
    // Prevent duplicate calls in React StrictMode
    if (locationsLoadedRef.current) return;
    locationsLoadedRef.current = true;

    async function loadLocations() {
      try {
        const [citiesData, metroStationsData, landmarksData] = await Promise.all([
          getAllCities(),
          getAllMetroStations(),
          getAllLandmarks(),
        ]);
        setCities(citiesData);
        setMetroStations(metroStationsData);
        setLandmarks(landmarksData);
        const baku = citiesData.find((c) => c.name.toLowerCase() === 'bakı' || c.name.toLowerCase() === 'baku');
        if (baku) {
          // Set Bakı as default city - use city NAME, not ID
          setBakuCityId(baku.id);
          setSelectedCities([baku]);
          // Clean any existing UUIDs and set Bakı name (not ID)
          setFilter(prev => {
            const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
            const cleanedCities = (prev.cities || []).filter((c) => !uuidPattern.test(c));
            // Only add Bakı name if it's not already there
            if (!cleanedCities.includes(baku.name)) {
              cleanedCities.push(baku.name);
            }
            return { ...prev, cities: cleanedCities };
          });
          const districtsData = await getDistrictsByCity(baku.id);
          setDistricts(districtsData);
          const townshipsData = await getTownshipsByCity(baku.id);
          setTownships(townshipsData);
        }
  } catch (err) {
        console.error('Failed to load locations:', err);
      }
    }
    loadLocations();
  }, []);

  // Client-side filtering for refinement (rooms array, buildingType, etc.)
  // This works on top of server-side filtered results from API
  // Server handles: listingType, propertyCategory, price, city, district, search, sort, etc.
  // Client handles: rooms array (multiple selection), buildingType, and any complex combinations
  const filteredListings = useMemo(() => {
    let result = [...listings];

    // Note: listingType, propertyCategory, price, city, district, search are already filtered by API
    // We only need to apply client-side filters for things the API doesn't handle perfectly

    // Building type filter (client-side refinement)
    if (filter.buildingType) {
      if (filter.buildingType === 'new') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.NEW_CONSTRUCTION);
      } else if (filter.buildingType === 'old') {
        result = result.filter((l) => l.propertyCategory === PropertyCategory.APARTMENTS);
      }
    }

    // Rooms filter - API only handles single roomCount, but we support multiple selection
    // So we need to filter client-side for multiple room selections
    if (filter.rooms && filter.rooms.length > 0) {
      result = result.filter((l) => {
        const roomCount = l.propertyDetails?.roomCount;
        if (!roomCount) return false;
        
        // Check if roomCount matches any selected room value
        return filter.rooms!.some((selectedRoom) => {
          if (selectedRoom === '5+') {
            return roomCount >= 5;
          }
          return roomCount === selectedRoom;
        });
      });
    }

    // Search, cities, district are handled by API, but keep as fallback
    // if (filter.search) { ... }
    // if (filter.cities && filter.cities.length > 0) { ... }
    // if (filter.district) { ... }

    // Most filters are handled by API, but keep client-side as fallback/refinement
    // Only apply client-side filters that API might not handle perfectly or need refinement

    // hasTitleDeed, hasMortgage, renovation, rentalType, area, floor, etc. are handled by API
    // But keep as fallback in case API fails or for additional refinement

    // Only apply client-side filters for complex cases like multiple room selection
    // (API only handles single roomCount, but we support multiple selection)
    
    // Note: Sorting is handled by API, but we can refine if needed

    return result;
  }, [listings, filter]);

  const roomOptions = [1, 2, 3, 4];

  return (
    <div className="bg-warm min-h-full">
      {/* Top bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex flex-wrap gap-2 items-center">
            {/* Listing type dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowListingType((v) => !v);
                  setShowCategory(false);
                  setShowRooms(false);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                {filter.listingType === 'sale' ? 'Alış' : 'Kirayə'}
                <span className={`text-gray-500 transition-transform ${showListingType ? 'rotate-180' : ''}`}>⌄</span>
              </button>
              {showListingType && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowListingType(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-xl border border-gray-100 w-40 z-20">
                    <button
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'sale' ? 'text-primary-900 font-semibold' : ''}`}
                      onClick={() => {
                        const newFilter = { ...filter, listingType: 'sale' };
                        setFilter(newFilter);
                        setListingTypeFilter('sale');
                        setShowListingType(false);
                        // Update URL immediately
                        updateUrl(newFilter, 'sale');
                      }}
                    >
                      Alış
                    </button>
                    <button
                      className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${filter.listingType === 'rent' ? 'text-primary-900 font-semibold' : ''}`}
                      onClick={() => {
                        const newFilter = { ...filter, listingType: 'rent' };
                        setFilter(newFilter);
                        setListingTypeFilter('rent');
                        setShowListingType(false);
                        // Update URL immediately
                        updateUrl(newFilter, 'rent');
                      }}
                    >
                      Kirayə
                    </button>
            </div>
                </>
              )}
            </div>

            {/* Property category dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowCategory((v) => !v);
                  setShowListingType(false);
                  setShowRooms(false);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                {filter.buildingType === 'new'
                  ? 'Yeni tikili'
                  : filter.buildingType === 'old'
                  ? 'Köhnə tikili'
                  : filter.propertyCategory === PropertyCategory.HOUSES
                  ? 'Həyət evi/bağ evi'
                  : filter.propertyCategory === PropertyCategory.NEW_CONSTRUCTION
                  ? 'Yeni tikili'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'office'
                  ? 'Ofis'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'garage'
                  ? 'Qaraj'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL && filter.commercialType === 'object'
                  ? 'Obyekt'
                  : filter.propertyCategory === PropertyCategory.COMMERCIAL
                  ? 'Ofis'
                  : filter.propertyCategory === PropertyCategory.LAND
                  ? 'Torpaq'
                  : 'Mənzil'}
                <span className={`text-gray-500 transition-transform ${showCategory ? 'rotate-180' : ''}`}>⌄</span>
            </button>
              {showCategory && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowCategory(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 w-64 z-30 p-3">
                    {[
                      { label: 'Mənzil', value: PropertyCategory.APARTMENTS, isMain: true, commercialType: null },
                      { label: 'Yeni tikili', value: PropertyCategory.NEW_CONSTRUCTION, isSub: true, commercialType: null },
                      { label: 'Köhnə tikili', value: PropertyCategory.APARTMENTS, isSub: true, commercialType: null },
                      { label: 'Həyət evi/bağ evi', value: PropertyCategory.HOUSES, isMain: true, commercialType: null },
                      { label: 'Ofis', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'office' as const },
                      { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'garage' as const },
                      { label: 'Torpaq', value: PropertyCategory.LAND, isMain: true, commercialType: null },
                      { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'object' as const },
                    ].map((item) => {
                      const isSelected = filter.propertyCategory === item.value && 
                        (item.isMain 
                          ? (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType)
                          : (item.isSub && filter.buildingType === (item.label === 'Yeni tikili' ? 'new' : 'old')));
                      return (
                        <button
                          key={`${item.label}-${item.value}`}
                          onClick={() => {
                            let newFilter: FilterState;
                            if (item.isSub) {
                              newFilter = {
                                ...filter,
                                propertyCategory: PropertyCategory.APARTMENTS,
                                buildingType: item.label === 'Yeni tikili' ? 'new' : 'old',
                                commercialType: null,
                                officeType: null,
                              };
                            } else {
                              newFilter = {
                                ...filter,
                                propertyCategory: item.value,
                                commercialType: item.commercialType,
                                buildingType: null,
                                officeType: null,
                              };
                            }
                            setFilter(newFilter);
                            setShowCategory(false);
                            // Update URL immediately
                            updateUrl(newFilter, listingTypeFilter);
                          }}
                          className={`w-full text-left px-3 py-2 rounded-lg hover:bg-gray-50 flex items-center gap-2 ${
                            isSelected ? 'text-primary-900 font-semibold' : 'text-primary-800'
                          }`}
                        >
                          <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                            isSelected ? 'border-primary-900' : 'border-gray-300'
                          }`}>
                            {isSelected && (
                              <div className="w-2 h-2 rounded-full bg-primary-900" />
                            )}
          </div>
                          {item.isSub && <span className="text-gray-400 text-xs">•</span>}
                          <span className={item.isSub ? 'pl-2' : ''}>{item.label}</span>
                        </button>
                      );
                    })}
        </div>
                </>
              )}
      </div>

            {/* Rooms dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowRooms((v) => !v);
                  setShowPrice(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                Otaq sayı
                <span className="text-gray-500">⌄</span>
              </button>
              {showRooms && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowRooms(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-4 flex gap-2 z-30">
                    {roomOptions.map((r) => {
                      const isSelected = filter.rooms?.includes(r) || false;
                      return (
                        <button
                          key={r}
                          onClick={() => {
                            const currentRooms = filter.rooms || [];
                            const newRooms = isSelected
                              ? currentRooms.filter((room) => room !== r)
                              : [...currentRooms, r];
                            const newFilter = { ...filter, rooms: newRooms.length > 0 ? newRooms : [] };
                            setFilter(newFilter);
                            // Update URL immediately
                            updateUrl(newFilter, listingTypeFilter);
                          }}
                          className={`w-12 h-12 rounded-full border ${isSelected ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                        >
                          {r}
                        </button>
                      );
                    })}
                    <button
                      onClick={() => {
                        const currentRooms: (number | '5+')[] = filter.rooms || [];
                        const isSelected = currentRooms.includes('5+');
                        const newRooms: (number | '5+')[] = isSelected
                          ? currentRooms.filter((room) => room !== '5+')
                          : [...currentRooms, '5+'];
                        const newFilter = { ...filter, rooms: newRooms.length > 0 ? newRooms : [] };
                        setFilter(newFilter);
                        // Update URL immediately
                        updateUrl(newFilter, listingTypeFilter);
                      }}
                      className={`w-12 h-12 rounded-full border ${filter.rooms?.includes('5+') ? 'bg-primary-900 text-white' : 'bg-gray-100 text-primary-900'}`}
                    >
                      5+
                    </button>
                  </div>
                </>
              )}
            </div>

            {/* Price dropdown */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowPrice((v) => !v);
                  setShowRooms(false);
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold flex items-center gap-2"
              >
                Qiymət, ₼
                <span className="text-gray-500">⌄</span>
              </button>
              {showPrice && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowPrice(false)}
                  />
                  <div className="absolute mt-2 bg-white shadow-lg rounded-2xl border border-gray-100 p-3 z-30">
            <div className="flex gap-2">
                      <input
                        type="number"
                        placeholder="min."
                        value={filter.minPrice ?? ''}
                        onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                        className="w-24 px-3 py-2 border rounded-lg"
                      />
              <input
                        type="number"
                        placeholder="maks."
                        value={filter.maxPrice ?? ''}
                        onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                        className="w-24 px-3 py-2 border rounded-lg"
                      />
            </div>
          </div>
                </>
              )}
        </div>

            {/* Location trigger */}
            <div className="flex-1 min-w-[220px] flex flex-wrap gap-2 items-center">
              <button
                onClick={async () => {
                  // Check if a city is selected and if it has districts/townships
                  const hasCity = filter.cities && filter.cities.length > 0;
                  
                  if (hasCity) {
                    const selectedCityName = filter.cities[0];
                    const selectedCityObj = cities.find((c) => c.name === selectedCityName);
                    
                    if (selectedCityObj) {
                      try {
                        // Check if city has districts or townships
                        const cityDistricts = await getDistrictsByCity(selectedCityObj.id);
                        const cityTownships = await getTownshipsByCity(selectedCityObj.id);
                        
                        // Only open location modal if city has districts or townships
                        if (cityDistricts.length > 0 || cityTownships.length > 0) {
                          setBakuCityId(selectedCityObj.id);
                          setDistricts(cityDistricts);
                          setTownships(cityTownships);
                          setShowLocation(true);
                          setLocationTab('rayon');
                          setLocationSearch('');
                          setSelectedLocations(filter.district ? filter.district.split(', ') : []);
                        }
                      } catch (err) {
                        console.error('Failed to check city locations:', err);
                      }
                    }
                  }
                }}
                className="px-4 py-3 rounded-xl border border-gray-200 bg-white font-semibold text-left"
              >
                Rayon, metro, nişangah
              </button>
              {/* Selected cities in header - filter out UUIDs */}
              {filter.cities && filter.cities.length > 0 && filter.cities
                .filter((city) => {
                  // Filter out UUIDs (format: xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx)
                  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
                  return !uuidPattern.test(city);
                })
                .map((city) => (
                  <div
                    key={city}
                    className="inline-flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 text-primary-800 rounded-lg text-sm font-medium"
                  >
                    <span>{city}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        const updated = filter.cities?.filter((c) => c !== city) || [];
                        setFilter((p) => ({ ...p, cities: updated.length > 0 ? updated : [] }));
                        // Also update selectedCities state
                        setSelectedCities(selectedCities.filter((c) => c.name !== city));
                        // Trigger listing fetch when city is removed
                        if (listingsLoadedRef.current) {
                          loadListings(1, false);
                        }
                      }}
                      className="ml-1 hover:bg-gray-100 rounded-full p-0.5"
                      aria-label={`Remove ${city}`}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ))}
              {/* Selected locations in header */}
              {filter.district && filter.district.split(', ').filter(Boolean).map((location) => (
                <div
                  key={location}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                >
                  <span>{location}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const updated = filter.district?.split(', ').filter((l) => l !== location && l.trim() !== '') || [];
                      setFilter((p) => ({ ...p, district: updated.length > 0 ? updated.join(', ') : undefined }));
                      // Also update selectedLocations if modal is open
                      if (showLocation) {
                        setSelectedLocations(updated);
                      }
                    }}
                    className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
                    aria-label={`Remove ${location}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              {/* Selected listingId in header - show only if set, allow removal */}
              {filter.listingId && (
                <div
                  key={filter.listingId}
                  className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                >
                  <span>Elan: {filter.listingId}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFilter((p) => ({ ...p, listingId: undefined }));
                      // Trigger listing fetch when listingId is removed
                      if (listingsLoadedRef.current) {
                        loadListings(1, false);
                      }
                    }}
                    className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
                    aria-label="Remove listing ID"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              )}
            </div>


            {/* Filters */}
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

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-lg mb-6">
            Elanlar yüklənərkən xəta baş verdi
          </div>
        )}

        {loading ? (
          <div className="text-center py-20 text-primary-700">Yüklənir...</div>
        ) : listings.length === 0 ? (
          <div className="text-center py-20">
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <svg className="w-12 h-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <h3 className="text-2xl font-bold text-primary-900 mb-3">Heç bir elan tapılmadı</h3>
            <p className="text-primary-600 mb-6">İlk elanı siz yerləşdirin</p>
            <Link
              href="/create"
              className="inline-flex items-center px-6 py-3 bg-accent-green text-white font-semibold rounded-lg hover:bg-green-600 transition-colors shadow-sm"
            >
              <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              İlk elanı əlavə et
            </Link>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold text-primary-900">
                {t('common.showing')} {listings.length} {t('common.of')} {totalCount} {t('common.results')}{totalPages > 1 ? ` (${currentPage}/${totalPages})` : ''}
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {listings.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>

            {/* Load More Button and Intersection Observer target */}
            <div className="flex flex-col items-center justify-center gap-4 py-8">
              {hasMore && (
                <button
                  onClick={() => {
                    const nextPage = currentPage + 1;
                    if (nextPage <= totalPages && !loadingMore) {
                      loadListings(nextPage, true);
                    }
                  }}
                  disabled={loadingMore}
                  className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loadingMore ? t('common.loadingMore') : t('common.loadMore')}
                </button>
              )}
              {!hasMore && listings.length > 0 && (
                <div className="text-center text-primary-600 py-4">
                  <p>{t('common.allLoaded')}</p>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* Location modal */}
      {showLocation && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl w-full max-w-5xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-primary-900">Rayon, metro, nişangah</h2>
              <button
                onClick={() => {
                  setShowLocation(false);
                  setLocationSearch('');
                  // Preserve selectedLocations when closing - don't clear them
                }}
                className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
              >
                ✕
              </button>
    </div>

            {/* Selected locations display */}
            {selectedLocations.length > 0 && (
              <div className="mb-4 p-4 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-sm font-semibold text-primary-800 mr-2">Seçilmiş:</span>
                  {/* Selected locations */}
                  {selectedLocations.map((location) => (
                    <div
                      key={location}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary-900 text-white rounded-lg text-sm font-medium"
                    >
                      <span>{location}</span>
                      <button
                        onClick={() => {
                          const updated = selectedLocations.filter((l) => l !== location);
                          setSelectedLocations(updated);
                          // Update filter if this location was in the filter
                          if (filter.district) {
                            const filterLocations = filter.district.split(', ').filter((l) => l !== location);
                            setFilter((p) => ({ ...p, district: filterLocations.length > 0 ? filterLocations.join(', ') : undefined }));
                          }
                        }}
                        className="ml-1 hover:bg-primary-800 rounded-full p-0.5"
                        aria-label={`Remove ${location}`}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* City selector and tabs */}
            <div className="mb-4 flex items-center gap-2">
              <button
                onClick={() => {
                  // Initialize selectedCities from filter.cities if they exist, otherwise clear selection
                  if (filter.cities && filter.cities.length > 0) {
                    const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                    setSelectedCities(selectedCityObjects);
                  } else {
                    // No cities in filter, clear selection (no default Bakı)
                    setSelectedCities([]);
                  }
                  setShowCityModal(true);
                }}
                className="px-4 py-2 rounded-lg border border-gray-300 bg-gray-50 font-semibold flex items-center gap-2 hover:bg-gray-100"
              >
                Şəhər: {selectedCities.length > 0 ? (selectedCities.length === 1 ? selectedCities[0].name : `${selectedCities.length} şəhər`) : 'İstənilən şəhər'}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </button>
              <div className="flex gap-2 flex-1">
                {(() => {
                  // Count selected locations for each tab
                  const metroStationNames = metroStations.map((m) => m.name);
                  const landmarkNames = landmarks.map((l) => l.name);
                  
                  const rayonCount = selectedLocations.filter((loc) => {
                    // Check if it's a district or township (not metro or landmark)
                    return !metroStationNames.includes(loc) && !landmarkNames.includes(loc);
                  }).length;
                  
                  const metroCount = selectedLocations.filter((loc) => metroStationNames.includes(loc)).length;
                  const nisangahCount = selectedLocations.filter((loc) => landmarkNames.includes(loc)).length;

                  return (
                    <>
                      <button
                        onClick={() => setLocationTab('rayon')}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          locationTab === 'rayon' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        Rayon{rayonCount > 0 ? ` (${rayonCount})` : ''}
                      </button>
                      <button
                        onClick={() => setLocationTab('metro')}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          locationTab === 'metro' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        Metro{metroCount > 0 ? ` (${metroCount})` : ''}
                      </button>
                      <button
                        onClick={() => setLocationTab('nisangah')}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          locationTab === 'nisangah' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        Nişangah{nisangahCount > 0 ? ` (${nisangahCount})` : ''}
                      </button>
                    </>
                  );
                })()}
              </div>
              <input
                type="text"
                placeholder="Rayon, metro, nişangah"
                value={locationSearch}
                onChange={(e) => setLocationSearch(e.target.value)}
                className="flex-1 px-4 py-3 border border-gray-300 rounded-xl"
              />
            </div>

            {/* Content based on active tab */}
            <div className="mb-6">
              {locationTab === 'rayon' && (
                <div>
                  {/* Group districts by region */}
                  {(() => {
                    // Separate regions (ending with " r.") and regular districts/townships
                    const regionDistricts = districts.filter((d) => d.name.endsWith(' r.'));
                    const regularDistricts = districts.filter((d) => !d.name.endsWith(' r.'));

                    const allItems: Array<{ name: string; isRegion: boolean }> = [];

                    // Add regions first, then their townships
                    regionDistricts.forEach((region) => {
                      allItems.push({ name: region.name, isRegion: true });
                      const regionTownships = townships.filter((t) => t.districtId === region.id);
                      regionTownships.forEach((township) => {
                        allItems.push({ name: township.name, isRegion: false });
                      });
                    });

                    // Add regular districts and their townships
                    regularDistricts.forEach((district) => {
                      const districtTownships = townships.filter((t) => t.districtId === district.id);
                      if (districtTownships.length > 0) {
                        districtTownships.forEach((township) => {
                          allItems.push({ name: township.name, isRegion: false });
                        });
                      } else {
                        allItems.push({ name: district.name, isRegion: false });
                      }
                    });

                    const filteredItems = allItems.filter((item) =>
                      locationSearch ? item.name.toLowerCase().includes(locationSearch.toLowerCase()) : true,
                    );

                    return (
                      <div className="grid grid-cols-4 gap-3">
                        {filteredItems.map((item, idx) => {
                          const isSelected = selectedLocations.includes(item.name);
                          if (item.isRegion) {
                            return (
                              <div key={`region-${idx}`} className="col-span-4 font-semibold text-primary-900 py-2 border-b border-gray-200 mb-2">
                                {item.name}
                              </div>
                            );
                          }
                          return (
                            <button
                              key={`item-${idx}`}
                              onClick={() => {
                                if (isSelected) {
                                  setSelectedLocations(selectedLocations.filter((l) => l !== item.name));
                                } else {
                                  setSelectedLocations([...selectedLocations, item.name]);
                                }
                              }}
                              className={`text-left px-3 py-2 rounded-lg border ${
                                isSelected ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50' : 'border-gray-200 text-primary-800'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={isSelected}
                                  onChange={() => {}}
                                  className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                                />
                                {item.name}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>
              )}

              {locationTab === 'metro' && (
                <div className="grid grid-cols-4 gap-3">
                  {metroStations
                    .filter((station) => (locationSearch ? station.name.toLowerCase().includes(locationSearch.toLowerCase()) : true))
                    .map((station) => {
                      const isSelected = selectedLocations.includes(station.name);
                      return (
                        <button
                          key={station.id}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedLocations(selectedLocations.filter((l) => l !== station.name));
                            } else {
                              setSelectedLocations([...selectedLocations, station.name]);
                            }
                          }}
                          className={`text-left px-3 py-2 rounded-lg border ${
                            isSelected ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50' : 'border-gray-200 text-primary-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                            />
                            {station.name}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}

              {locationTab === 'nisangah' && (
                <div className="grid grid-cols-4 gap-3">
                  {landmarks
                    .filter((landmark) => (locationSearch ? landmark.name.toLowerCase().includes(locationSearch.toLowerCase()) : true))
                    .map((landmark) => {
                      const isSelected = selectedLocations.includes(landmark.name);
                      return (
                        <button
                          key={landmark.id}
                          onClick={() => {
                            if (isSelected) {
                              setSelectedLocations(selectedLocations.filter((l) => l !== landmark.name));
                            } else {
                              setSelectedLocations([...selectedLocations, landmark.name]);
                            }
                          }}
                          className={`text-left px-3 py-2 rounded-lg border ${
                            isSelected ? 'border-primary-800 text-primary-900 font-semibold bg-primary-50' : 'border-gray-200 text-primary-800'
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {}}
                              className="w-4 h-4 text-primary-900 border-gray-300 rounded focus:ring-primary-500"
                            />
                            {landmark.name}
                          </div>
                        </button>
                      );
                    })}
                </div>
              )}
            </div>

            <div className="flex justify-between mt-6 pt-6 border-t">
              <button
                onClick={() => {
                  setSelectedLocations([]);
                  setFilter((p) => ({ ...p, district: undefined }));
                  setLocationSearch('');
                }}
                className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
              >
                Sıfırla
              </button>
              <button
                onClick={() => {
                  // Combine selected cities and selected locations
                  const cityNames = filter.cities && filter.cities.length > 0 ? filter.cities : [];
                  const locationNames = selectedLocations.length > 0 ? selectedLocations : [];
                  const allNames = [...cityNames, ...locationNames];
                  
                  if (allNames.length > 0) {
                    setFilter((p) => ({ ...p, district: locationNames.join(', ') }));
                  } else {
                    setFilter((p) => ({ ...p, district: undefined }));
                  }
                  setShowLocation(false);
                  setLocationSearch('');
                  // Don't clear selectedLocations here - keep them for next time modal opens
                }}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
              >
                Axtarışa əlavə et
              </button>
            </div>
          </div>
        </div>
      )}

      {/* City selection modal */}
      {showCityModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[70] flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-primary-900">Şəhər</h2>
              <button
                onClick={() => {
                  setShowCityModal(false);
                  setCitySearch('');
                }}
                className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg"
              >
                ✕
              </button>
            </div>

            {/* Search bar */}
            <div className="mb-6">
              <input
                type="text"
                placeholder="Şəhəri qeyd edin"
                value={citySearch}
                onChange={(e) => setCitySearch(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
              />
            </div>

            {/* Popular cities */}
            <div className="mb-6">
              <h3 className="text-lg font-bold text-primary-900 mb-4">Populyar</h3>
              <div className="grid grid-cols-3 gap-3">
                {['Bakı', 'Xırdalan', 'Sumqayıt', 'Qəbələ', 'Qusar', 'Gəncə', 'Quba', 'Şamaxı', 'İsmayıllı', 'Xaçmaz']
                  .filter((cityName) => !citySearch || cityName.toLowerCase().includes(citySearch.toLowerCase()))
                  .map((cityName) => {
                    const city = cities.find((c) => c.name === cityName);
                    if (!city) return null;
                    const isSelected = selectedCities.length > 0 && selectedCities[0].id === city.id;
                    return (
                      <button
                        key={city.id}
                        onClick={async () => {
                          // Single selection - set only this city
                          setSelectedCities([city]);
                          
                          // Update filter with selected city
                          setFilter((p) => ({ ...p, cities: [city.name] }));
                          
                          // Load districts for the city first - only check districts, not townships
                          try {
                            const cityDistricts = await getDistrictsByCity(city.id);
                            
                            // Only open location modal if city has DISTRICTS (not townships)
                            // Townships without districts should not trigger location modal
                            if (cityDistricts.length > 0) {
                              // Load townships only if we have districts
                              const cityTownships = await getTownshipsByCity(city.id);
                              
                              setBakuCityId(city.id);
                              setDistricts(cityDistricts);
                              setTownships(cityTownships);
                              
                              // Close city modal and open location modal
                              setShowCityModal(false);
                              setCitySearch('');
                              setShowLocation(true);
                              setLocationTab('rayon');
                              // Initialize selectedLocations from filter.district if exists
                              if (filter.district) {
                                setSelectedLocations(filter.district.split(', ').filter(Boolean));
                              } else {
                                setSelectedLocations([]);
                              }
                              return;
                            }
                            
                            // City has no districts, clear district filter and close both modals
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            setShowCityModal(false);
                            setCitySearch('');
                            setShowLocation(false);
                            return;
                          } catch (err) {
                            console.error('Failed to load city districts:', err);
                            // On error, clear district filter and close both modals
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            setShowCityModal(false);
                            setCitySearch('');
                            setShowLocation(false);
                            return;
                          }
                        }}
                        className={`text-left px-4 py-3 rounded-lg border flex items-center gap-3 ${
                          isSelected ? 'border-primary-900 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          isSelected ? 'border-primary-900' : 'border-gray-300'
                        }`}>
                          {isSelected && <div className="w-3 h-3 rounded-full bg-primary-900" />}
                        </div>
                        <span className={isSelected ? 'font-semibold text-primary-900' : 'text-primary-800'}>{city.name}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* All cities */}
            <div className="mb-6">
              <h3 className="text-lg font-bold text-primary-900 mb-4">Bütün şəhərlər</h3>
              <div className="grid grid-cols-5 gap-3">
                {cities
                  .filter((city) => !citySearch || city.name.toLowerCase().includes(citySearch.toLowerCase()))
                  .map((city) => {
                    const isSelected = selectedCities.length > 0 && selectedCities[0].id === city.id;
                    return (
                      <button
                        key={city.id}
                        onClick={async () => {
                          // Single selection - set only this city
                          setSelectedCities([city]);
                          
                          // Update filter with selected city
                          setFilter((p) => ({ ...p, cities: [city.name] }));
                          
                          // Load districts for the city first - only check districts, not townships
                          try {
                            const cityDistricts = await getDistrictsByCity(city.id);
                            
                            // Only open location modal if city has DISTRICTS (not townships)
                            // Townships without districts should not trigger location modal
                            if (cityDistricts.length > 0) {
                              // Load townships only if we have districts
                              const cityTownships = await getTownshipsByCity(city.id);
                              
                              setBakuCityId(city.id);
                              setDistricts(cityDistricts);
                              setTownships(cityTownships);
                              
                              // Close city modal and open location modal
                              setShowCityModal(false);
                              setCitySearch('');
                              setShowLocation(true);
                              setLocationTab('rayon');
                              // Initialize selectedLocations from filter.district if exists
                              if (filter.district) {
                                setSelectedLocations(filter.district.split(', ').filter(Boolean));
                              } else {
                                setSelectedLocations([]);
                              }
                              return;
                            }
                            
                            // City has no districts, clear district filter and close both modals
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            setShowCityModal(false);
                            setCitySearch('');
                            setShowLocation(false);
                            return;
                          } catch (err) {
                            console.error('Failed to load city districts:', err);
                            // On error, clear district filter and close both modals
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            setShowCityModal(false);
                            setCitySearch('');
                            setShowLocation(false);
                            return;
                          }
                        }}
                        className={`text-left px-3 py-2 rounded-lg border flex items-center gap-2 ${
                          isSelected ? 'border-primary-900 bg-primary-50' : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                          isSelected ? 'border-primary-900' : 'border-gray-300'
                        }`}>
                          {isSelected && <div className="w-2 h-2 rounded-full bg-primary-900" />}
                        </div>
                        <span className={`text-sm ${isSelected ? 'font-semibold text-primary-900' : 'text-primary-800'}`}>{city.name}</span>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex justify-between mt-6 pt-6 border-t">
              <button
                onClick={() => {
                  // Reset to empty selection (no default Bakı)
                  setSelectedCities([]);
                  setCitySearch('');
                }}
                className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold text-primary-800"
              >
                Sıfırla
              </button>
              <button
                onClick={() => {
                  // Since city selection happens on click, this button just closes the modal
                  // If a city is selected, it's already handled in the onClick handler
                  if (selectedCities.length > 0) {
                    // City is already selected and processed, just close
                    setShowCityModal(false);
                    setCitySearch('');
                  } else {
                    // No city selected, just close
                    setShowCityModal(false);
                    setCitySearch('');
                  }
                }}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg hover:bg-primary-800"
              >
                Hazırdır
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Filter modal */}
      {showFilters && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center px-4">
          <div className="bg-white rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-primary-900">Ətraflı axtarış</h2>
              <button onClick={() => setShowFilters(false)} className="p-2 text-primary-700 hover:bg-gray-100 rounded-lg">
                ✕
              </button>
            </div>

            <div className="space-y-6">
              {/* Yerləşmə */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Yerləşmə</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Rayon, metro, nişangah"
                    value={(() => {
                      // Show selected districts/townships first, then city name at the end
                      const locationNames = filter.district ? filter.district.split(', ').filter(Boolean) : [];
                      const cityNames = filter.cities && filter.cities.length > 0 ? filter.cities : [];
                      
                      // Separate Bakı and other cities
                      const bakuCities = cityNames.filter((city) => {
                        const cityLower = city.toLowerCase();
                        return cityLower === 'bakı' || cityLower === 'baku';
                      });
                      const nonBakuCities = cityNames.filter((city) => {
                        const cityLower = city.toLowerCase();
                        return cityLower !== 'bakı' && cityLower !== 'baku';
                      });
                      
                      // Build display: locations first, then non-Baku cities, then Bakı at the end
                      const allNames = [...locationNames, ...nonBakuCities];
                      // Add Bakı at the end if it's selected and there are selected locations
                      if (bakuCities.length > 0 && locationNames.length > 0) {
                        allNames.push(...bakuCities);
                      }
                      
                      return allNames.length > 0 ? allNames.join(', ') : '';
                    })()}
                    readOnly
                    onClick={async () => {
                      // Check if a city is selected and if it has districts/townships
                      const hasCity = filter.cities && filter.cities.length > 0;
                      
                      if (hasCity) {
                        const selectedCityName = filter.cities[0];
                        const selectedCityObj = cities.find((c) => c.name === selectedCityName);
                        
                        if (selectedCityObj) {
                          try {
                            // Load districts for the city first - only check districts, not townships
                            const cityDistricts = await getDistrictsByCity(selectedCityObj.id);
                            
                            // Only open location modal if city has DISTRICTS (not townships)
                            // Townships without districts should not trigger location modal
                            if (cityDistricts.length > 0) {
                              // Load townships only if we have districts
                              const cityTownships = await getTownshipsByCity(selectedCityObj.id);
                              
                              setBakuCityId(selectedCityObj.id);
                              setDistricts(cityDistricts);
                              setTownships(cityTownships);
                              // Explicitly close city modal and open location modal
                              setShowCityModal(false);
                              setShowLocation(true);
                              setLocationTab('rayon');
                              // Initialize selectedLocations from filter.district
                              if (filter.district) {
                                setSelectedLocations(filter.district.split(', ').filter(Boolean));
                              } else {
                                setSelectedLocations([]);
                              }
                              return;
                            }
                            
                            // City has no districts, do NOT open location modal
                            // Just close location modal if it's open and stay in filter modal
                            setShowLocation(false);
                            setShowCityModal(false);
                            // Clear district filter since city has no districts
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            return;
                          } catch (err) {
                            console.error('Failed to load city districts:', err);
                            // On error, do NOT open location modal - stay in filter modal
                            setShowLocation(false);
                            setShowCityModal(false);
                            // Clear district filter on error
                            setFilter((p) => ({ ...p, district: undefined }));
                            setSelectedLocations([]);
                            return;
                          }
                        }
                      }
                      
                      // No city selected, open city modal
                      // Explicitly close location modal first
                      setShowLocation(false);
                      // Initialize selectedCities from filter.cities if they exist, otherwise clear selection
                      if (filter.cities && filter.cities.length > 0) {
                        const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                        setSelectedCities(selectedCityObjects);
                      } else {
                        // No cities in filter, clear selection (no default Bakı)
                        setSelectedCities([]);
                      }
                      setShowCityModal(true);
                    }}
                    className="flex-1 px-4 py-2 border rounded-lg cursor-pointer bg-white"
                  />
                  {(() => {
                    // Show "İstənilən şəhər" if no city selected or only Bakı is selected
                    const hasNonBakuCity = filter.cities && filter.cities.some((c) => {
                      const cityLower = c.toLowerCase();
                      return cityLower !== 'bakı' && cityLower !== 'baku';
                    });
                    const hasBaku = filter.cities && filter.cities.some((c) => {
                      const cityLower = c.toLowerCase();
                      return cityLower === 'bakı' || cityLower === 'baku';
                    });
                    
                    // If there's a non-Baku city, show it and hide "İstənilən şəhər"
                    if (hasNonBakuCity) {
                      const nonBakuCities = filter.cities.filter((c) => {
                        const cityLower = c.toLowerCase();
                        return cityLower !== 'bakı' && cityLower !== 'baku';
                      });
                      return (
                        <div className="px-4 py-2 border rounded-lg bg-gray-50 font-semibold">
                          {nonBakuCities.join(', ')}
                        </div>
                      );
                    }
                    
                    // Otherwise show "İstənilən şəhər" button
                    return (
                      <button
                        onClick={() => {
                          // Initialize selectedCities from filter.cities if they exist, otherwise clear selection
                          if (filter.cities && filter.cities.length > 0) {
                            const selectedCityObjects = cities.filter((c) => filter.cities.includes(c.name));
                            setSelectedCities(selectedCityObjects);
                          } else {
                            // No cities in filter, clear selection (no default Bakı)
                            setSelectedCities([]);
                          }
                          setShowCityModal(true);
                        }}
                        className="px-4 py-2 border rounded-lg bg-gray-50 font-semibold hover:bg-gray-100"
                      >
                        İstənilən şəhər
                      </button>
                    );
                  })()}
                </div>
              </div>

              {/* Alqı-satqı növü */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Alqı-satqı növü</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => {
                      setFilter((p) => ({ ...p, listingType: 'sale' }));
                      setListingTypeFilter('sale'); // Enable filtering
                    }}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.listingType === 'sale' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Alış
                  </button>
                  <button
                    onClick={() => {
                      setFilter((p) => ({ ...p, listingType: 'rent' }));
                      setListingTypeFilter('rent'); // Enable filtering
                    }}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.listingType === 'rent' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Kirayə
                  </button>
                </div>
              </div>

              {/* Əmlakın növü */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Əmlakın növü</label>
                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Mənzil', value: PropertyCategory.APARTMENTS, commercialType: null },
                    { label: 'Həyət evi/Bağ evi', value: PropertyCategory.HOUSES, commercialType: null },
                    { label: 'Ofis', value: PropertyCategory.COMMERCIAL, commercialType: 'office' as const },
                    { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, commercialType: 'garage' as const },
                    { label: 'Torpaq', value: PropertyCategory.LAND, commercialType: null },
                    { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, commercialType: 'object' as const },
                  ].map((item) => {
                    const isSelected = filter.propertyCategory === item.value && 
                      (item.commercialType === null ? filter.commercialType === null : filter.commercialType === item.commercialType);
                    return (
                      <button
                        key={item.label}
                        onClick={() => setFilter((p) => ({ 
                          ...p, 
                          propertyCategory: item.value, 
                          commercialType: item.commercialType,
                          buildingType: null,
                          officeType: null,
                        }))}
                        className={`px-4 py-2 rounded-lg border font-semibold ${
                          isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tikilinin növü - Only for Mənzil */}
              {filter.propertyCategory === PropertyCategory.APARTMENTS && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Tikilinin növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, buildingType: p.buildingType === 'new' ? null : 'new' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.buildingType === 'new' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Yeni tikili
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, buildingType: p.buildingType === 'old' ? null : 'old' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.buildingType === 'old' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Köhnə tikili
                    </button>
                  </div>
                </div>
              )}

              {/* Ofis növü - Only for Ofis */}
              {filter.commercialType === 'office' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Tikilinin növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'business_center' ? null : 'business_center' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'business_center' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Biznes mərkəzi
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'house_apartment' ? null : 'house_apartment' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'house_apartment' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Ev / Mənzil
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, officeType: p.officeType === 'villa' ? null : 'villa' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.officeType === 'villa' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Villa
                    </button>
                  </div>
                </div>
              )}

              {/* Qiymət */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Qiymət, ₼</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="min."
                    value={filter.minPrice ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, minPrice: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="maks."
                    value={filter.maxPrice ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, maxPrice: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                </div>
                {/* Çıxarış var / İpoteka var - Only for Sale, not for Rent */}
                {filter.listingType === 'sale' && (
                  <div className="flex gap-2 mt-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, hasTitleDeed: !p.hasTitleDeed }))}
                      className={`px-4 py-2 rounded-lg border font-semibold ${
                        filter.hasTitleDeed ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Çıxarış var
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, hasMortgage: !p.hasMortgage }))}
                      className={`px-4 py-2 rounded-lg border font-semibold ${
                        filter.hasMortgage ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      İpoteka var
                    </button>
                  </div>
                )}
              </div>

              {/* Otaq sayı - Not for Qaraj, Torpaq, and Obyekt */}
              {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && filter.commercialType !== 'object' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Otaq sayı</label>
                <div className="flex gap-2">
                  {roomOptions.map((r) => {
                    const isSelected = filter.rooms?.includes(r) || false;
                    return (
                      <button
                        key={r}
                        onClick={() => {
                          setFilter((p) => {
                            const currentRooms: (number | '5+')[] = p.rooms || [];
                            const newRooms: (number | '5+')[] = isSelected
                              ? currentRooms.filter((room) => room !== r)
                              : [...currentRooms, r];
                            return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                          });
                        }}
                        className={`w-12 h-12 rounded-full border-2 font-semibold ${
                          isSelected ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                        }`}
                      >
                        {r}
                      </button>
                    );
                  })}
                  <button
                    onClick={() => {
                      setFilter((p) => {
                        const currentRooms: (number | '5+')[] = p.rooms || [];
                        const isSelected = currentRooms.includes('5+');
                        const newRooms: (number | '5+')[] = isSelected
                          ? currentRooms.filter((room) => room !== '5+')
                          : [...currentRooms, '5+'];
                        return { ...p, rooms: newRooms.length > 0 ? newRooms : [] };
                      });
                    }}
                    className={`px-4 h-12 rounded-full border-2 font-semibold ${
                      filter.rooms?.includes('5+') ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    5+
                  </button>
                </div>
                </div>
              )}

              {/* Təmir - Not for Qaraj and Torpaq, but show for Obyekt */}
              {filter.commercialType !== 'garage' && filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Təmir</label>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'any' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'any' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Fərqi yoxdur
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'renovated' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Təmirli
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, renovation: 'not_renovated' }))}
                    className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                      filter.renovation === 'not_renovated' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Təmirsiz
                  </button>
                </div>
                </div>
              )}

              {/* Kirayə növü - Only show for rent, not for Sale */}
              {filter.listingType === 'rent' && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Kirayə növü</label>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'daily' ? null : 'daily' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.rentalType === 'daily' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Günlük
                    </button>
                    <button
                      onClick={() => setFilter((p) => ({ ...p, rentalType: p.rentalType === 'long_term' ? null : 'long_term' }))}
                      className={`flex-1 px-4 py-2 rounded-lg border font-semibold ${
                        filter.rentalType === 'long_term' ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                      }`}
                    >
                      Uzunmüddətli
                    </button>
                  </div>
                </div>
              )}

              {/* Sahə (m²) - Not for Torpaq */}
              {filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Sahə (m²)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minArea ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minArea: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxArea ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxArea: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Sahə (sot) - Only for Torpaq */}
              {filter.propertyCategory === PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Sahə (sot)</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Torpağın sahəsi (sot) - Only for Həyət evi/Bağ evi */}
              {filter.propertyCategory === PropertyCategory.HOUSES && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Torpağın sahəsi, sot</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="min."
                      value={filter.minLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, minLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                    <input
                      type="number"
                      placeholder="maks."
                      value={filter.maxLandAreaSot ?? ''}
                      onChange={(e) => setFilter((p) => ({ ...p, maxLandAreaSot: e.target.value ? Number(e.target.value) : undefined }))}
                      className="flex-1 px-4 py-2 border rounded-lg"
                    />
                  </div>
                </div>
              )}

              {/* Mərtəbə - Only for Mənzil */}
              {filter.propertyCategory === PropertyCategory.APARTMENTS && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Mərtəbə</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="number"
                    placeholder="min."
                    value={filter.minFloor ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, minFloor: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                  <input
                    type="number"
                    placeholder="maks."
                    value={filter.maxFloor ?? ''}
                    onChange={(e) => setFilter((p) => ({ ...p, maxFloor: e.target.value ? Number(e.target.value) : undefined }))}
                    className="flex-1 px-4 py-2 border rounded-lg"
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter((p) => ({ ...p, excludeFirstFloor: !p.excludeFirstFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.excludeFirstFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    1-ci olmasın
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, excludeTopFloor: !p.excludeTopFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.excludeTopFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Ən üst olmasın
                  </button>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, onlyTopFloor: !p.onlyTopFloor }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.onlyTopFloor ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Yalnız ən üst
                  </button>
                </div>
                </div>
              )}

              {/* Satıcı - Only show for sale: Mənzil, Ofis, Qaraj, Obyekt (NOT for Həyət evi/Bağ evi and Torpaq) */}
              {filter.listingType === 'sale' && filter.propertyCategory !== PropertyCategory.HOUSES && filter.propertyCategory !== PropertyCategory.LAND && (
                <div>
                  <label className="block text-sm font-semibold text-primary-800 mb-2">Satıcı</label>
                  <button
                    onClick={() => setFilter((p) => ({ ...p, onlyDevelopers: !p.onlyDevelopers }))}
                    className={`px-4 py-2 rounded-lg border font-semibold ${
                      filter.onlyDevelopers ? 'bg-primary-900 text-white border-primary-900' : 'bg-white text-primary-800 border-gray-300'
                    }`}
                  >
                    Yalnız tikinti şirkətləri
                  </button>
                </div>
              )}

              {/* Elanın nömrəsi */}
              <div>
                <label className="block text-sm font-semibold text-primary-800 mb-2">Elanın nömrəsi</label>
                <input
                  type="text"
                  placeholder="123456"
                  value={filter.listingId || ''}
                  onChange={(e) => setFilter((p) => ({ ...p, listingId: e.target.value || undefined }))}
                  className="w-full px-4 py-2 border rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-between mt-6 pt-6 border-t">
              <button
                onClick={() => {
                  setListingTypeFilter(null); // Clear listing type filter to show all
                  setFilter({
                    search: '',
                    cities: [], // Clear cities to show "İstənilən şəhər"
                    listingType: 'sale',
                    propertyCategory: null, // Show all property categories
                    commercialType: null,
                    buildingType: null,
                    officeType: null,
                    minPrice: undefined,
                    maxPrice: undefined,
                    rooms: [],
                    sortBy: 'createdAt',
                    sortOrder: 'desc',
                    district: undefined, // Clear district selections
                    hasTitleDeed: false,
                    hasMortgage: false,
                    renovation: 'any',
                    rentalType: null,
                    minArea: undefined,
                    maxArea: undefined,
                    minLandAreaSot: undefined,
                    maxLandAreaSot: undefined,
                    minFloor: undefined,
                    maxFloor: undefined,
                    excludeFirstFloor: false,
                    excludeTopFloor: false,
                    onlyTopFloor: false,
                    onlyDevelopers: false,
                    listingId: undefined,
                  });
                  // Also clear selectedCities state
                  setSelectedCities([]);
                  setSelectedLocations([]);
                }}
                className="px-6 py-3 rounded-lg border bg-gray-100 font-semibold"
              >
                Sıfırla
              </button>
              <button
                onClick={() => setShowFilters(false)}
                className="px-6 py-3 bg-primary-900 text-white font-semibold rounded-lg"
              >
                Elanları göstər
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
