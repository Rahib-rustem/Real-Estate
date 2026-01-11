import { PropertyCategory } from '@apartments/shared';
import type { FilterState } from '../types';

/**
 * Check if filters are applied (beyond defaults)
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function hasActiveFilters(filter: FilterState): boolean {
  // Check if cities filter is active (excluding default "Bakı")
  const hasActiveCityFilter = filter.cities && filter.cities.length > 0 && 
    !(filter.cities.length === 1 && (filter.cities[0] === 'Bakı' || filter.cities[0] === 'Baku' || filter.cities[0].toLowerCase() === 'bakı'));
  
  return !!(
    hasActiveCityFilter ||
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
}

/**
 * Apply client-side filtering for refinement
 * EXACT SAME LOGIC as in HomeView - just extracted
 */
export function applyClientFilters(listings: any[], filter: FilterState): any[] {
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
}

