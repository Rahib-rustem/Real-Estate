import { PropertyCategory } from '@/lib/apartments-shared';
import type { FilterState } from '../types';

/**
 * Check if filters are applied (beyond defaults)
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function hasActiveFilters(filter: FilterState): boolean {
  // Check if cities filter is active (excluding default "Bakı")
  const hasActiveCityFilter = filter.cities && filter.cities.length > 0 && 
    !(filter.cities.length === 1 && (filter.cities[0] === 'Bakı' || filter.cities[0] === 'Baku' || filter.cities[0].toLowerCase() === 'bakı'));
  
  // null = default "Mənzil" (shows both old and new), any other value is an active filter
  const hasSpecificCategory = filter.propertyCategory !== null && filter.propertyCategory !== undefined;
  
  return !!(
    hasActiveCityFilter ||
    filter.district ||
    (filter.metroStationIds && filter.metroStationIds.length > 0) ||
    (filter.landmarkIds && filter.landmarkIds.length > 0) ||
    filter.minPrice !== undefined ||
    filter.maxPrice !== undefined ||
    (filter.rooms && filter.rooms.length > 0) ||
    filter.minArea !== undefined ||
    filter.maxArea !== undefined ||
    filter.search ||
    hasSpecificCategory || // NEW_CONSTRUCTION, HOUSES, COMMERCIAL, LAND are active filters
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
}

/**
 * Apply client-side filtering for refinement
 
 */
export function applyClientFilters(listings: any[], filter: FilterState): any[] {
  let result = [...listings];
  
 
  // No need to filter by buildingType here
  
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
}

