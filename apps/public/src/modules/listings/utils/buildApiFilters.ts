import { ListingType } from '@apartments/shared';
import { FilterState } from '../types';
import { ITEMS_PER_PAGE } from '../constants';

export const buildApiFilters = (
  filter: FilterState,
  listingTypeFilter: 'sale' | 'rent' | null,
  page: number,
  excludePromoted?: boolean
) => {
  const apiFilters: any = {
    page,
    limit: ITEMS_PER_PAGE,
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
    excludePromoted: excludePromoted || undefined,
  };

  // Remove undefined values
  Object.keys(apiFilters).forEach((key) => {
    if (apiFilters[key] === undefined) {
      delete apiFilters[key];
    }
  });

  return apiFilters;
};

