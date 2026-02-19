import { ListingType, PromotionType } from '@/lib/apartments-shared';
import { FilterState } from '../types';
import { ITEMS_PER_PAGE } from '../constants';

export const buildApiFilters = (
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  page: number,
  excludePromoted?: boolean,
  onlyPromoted?: boolean,
  promotionType?: PromotionType
) => {
  // Get numeric rooms only (filter out '5+')
  const numericRooms = filter.rooms?.filter((r): r is number => typeof r === 'number') || [];
  const hasFivePlus = filter.rooms?.includes('5+') || false;
  
  const apiFilters: any = {
    page,
    limit: ITEMS_PER_PAGE,
   
    // No buildingType needed - it's handled by propertyCategory
    propertyCategory: filter.propertyCategory || undefined,
    minPrice: filter.minPrice !== undefined && filter.minPrice !== null ? filter.minPrice : undefined,
    maxPrice: filter.maxPrice !== undefined && filter.maxPrice !== null ? filter.maxPrice : undefined,
    cities: filter.cities && filter.cities.length > 0 ? filter.cities : undefined,
    district: filter.district,
    search: filter.search || undefined,
    sortBy: filter.sortBy,
    sortOrder: filter.sortOrder,
    // Only send listingType if user explicitly selected a tab
    listingType: listingTypeFilter ? (listingTypeFilter === 'sale' ? ListingType.SALE : ListingType.RENT) : undefined,
    // Handle room count: single value or multiple
    // If single numeric room, use roomCount
    roomCount: numericRooms.length === 1 && !hasFivePlus ? numericRooms[0] : undefined,
    // Multiple room counts - send all numeric values
    roomCounts: numericRooms.length > 1 && !hasFivePlus ? numericRooms : undefined,
    // Handle "5+" as minRoomCount >= 5
    minRoomCount: hasFivePlus ? 5 : undefined,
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
    commercialType: filter.commercialType || undefined, // Send commercialType for filtering Ofis, Qaraj, Obyekt
    excludeFirstFloor: filter.excludeFirstFloor || undefined,
    excludeTopFloor: filter.excludeTopFloor || undefined,
    onlyTopFloor: filter.onlyTopFloor || undefined,
    onlyDevelopers: filter.onlyDevelopers || undefined,
    listingId: filter.listingId,
    excludePromoted: excludePromoted || undefined,
    onlyPromoted: onlyPromoted || undefined, // bina.az: Default (no filters) shows only promoted
    promotionType: promotionType || undefined, // Filter by specific promotion type (VIP, Premium, Highlight)
    metroStationIds: filter.metroStationIds && filter.metroStationIds.length > 0 ? filter.metroStationIds : undefined,
    landmarkIds: filter.landmarkIds && filter.landmarkIds.length > 0 ? filter.landmarkIds : undefined,
    swLat: filter.swLat,
    swLng: filter.swLng,
    neLat: filter.neLat,
    neLng: filter.neLng,
  };

  // Remove undefined values
  Object.keys(apiFilters).forEach((key) => {
    if (apiFilters[key] === undefined) {
      delete apiFilters[key];
    }
  });

  // Debug logging for price filters
  if (apiFilters.minPrice !== undefined || apiFilters.maxPrice !== undefined) {
    console.log('[buildApiFilters] Price filters:', {
      minPrice: apiFilters.minPrice,
      maxPrice: apiFilters.maxPrice,
      filterState: { minPrice: filter.minPrice, maxPrice: filter.maxPrice }
    });
  }

  // Debug logging for room filters
  if (apiFilters.roomCount !== undefined || apiFilters.roomCounts !== undefined) {
    console.log('[buildApiFilters] Room filters:', {
      roomCount: apiFilters.roomCount,
      roomCounts: apiFilters.roomCounts,
      filterStateRooms: filter.rooms
    });
  }

  // Debug logging for renovation filter
  if (apiFilters.renovationStatus !== undefined) {
    console.log('[buildApiFilters] Renovation filter:', {
      renovationStatus: apiFilters.renovationStatus,
      filterStateRenovation: filter.renovation
    });
  }

  // Debug logging for commercial type filter
  if (apiFilters.commercialType !== undefined) {
    console.log('[buildApiFilters] Commercial type filter:', {
      commercialType: apiFilters.commercialType,
      propertyCategory: apiFilters.propertyCategory,
      filterState: { commercialType: filter.commercialType, propertyCategory: filter.propertyCategory }
    });
  }

  return apiFilters;
};

