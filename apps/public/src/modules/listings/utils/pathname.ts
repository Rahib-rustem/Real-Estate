import { PropertyCategory } from '@apartments/shared';
import { FilterState } from '../types';

export const getListingTypePath = (listingType: 'sale' | 'rent' | null): string => {
  if (listingType === 'rent') return 'kiraye';
  return 'alqi-satqi'; // default to sale
};

export const getCategoryPath = (category: PropertyCategory | null, commercialType?: 'office' | 'garage' | 'object' | null): string => {
  if (category === PropertyCategory.NEW_CONSTRUCTION) return 'yeni-tikili';
  if (category === PropertyCategory.HOUSES) return 'heyet-evleri';
  if (category === PropertyCategory.LAND) return 'torpaq';
  if (category === PropertyCategory.COMMERCIAL) {
    if (commercialType === 'office') return 'ofisler';
    if (commercialType === 'garage') return 'qarajlar';
    if (commercialType === 'object') return 'obyektler';
    return 'ofisler';
  }
  return 'menziller';
};

export const getBuildingTypePath = (buildingType?: 'new' | 'old' | null): string | null => {
  if (buildingType === 'old') return 'kohne-tikili';
  if (buildingType === 'new') return 'yeni-tikili';
  return null;
};

export const getRoomsPath = (rooms?: (number | '5+')[]): string | null => {
  if (!rooms || rooms.length === 0) return null;
  if (rooms.length === 1 && typeof rooms[0] === 'number') {
    return `${rooms[0]}-otaqli`;
  }
  return null;
};

// Build pathname and query params from filters
// Returns '/' for default filters, otherwise builds pathname like /baki/alqi-satqi/menziller/yeni-tikili/2-otaqli
export const buildPathname = (filter: FilterState, listingTypeFilter: 'sale' | 'rent' | null): { pathname: string; query?: string } => {
  const currentListingType = listingTypeFilter || filter.listingType || 'sale';
  const currentCategory = filter.propertyCategory || PropertyCategory.APARTMENTS;
  const hasBuildingType = !!filter.buildingType;
  const hasRooms = filter.rooms && filter.rooms.length > 0;
  
  // Check if we have price filters
  const hasPrice = (filter.minPrice !== undefined && filter.minPrice !== null) || 
                   (filter.maxPrice !== undefined && filter.maxPrice !== null);
  
  // If all filters are defaults (sale, apartments, no buildingType, no rooms, no price), return root
  const isDefault = currentListingType === 'sale' && 
                    currentCategory === PropertyCategory.APARTMENTS && 
                    !hasBuildingType && 
                    !hasRooms &&
                    !hasPrice;
  
  // If default and no price, return root
  if (isDefault) {
    return { pathname: '/' };
  }
  
  const city = 'baki'; // Default city
  const listingTypePath = getListingTypePath(currentListingType);
  
  // Special handling: if propertyCategory is NEW_CONSTRUCTION, it should be under menziller/yeni-tikili
  // If buildingType is set with APARTMENTS, it should be under menziller/kohne-tikili or menziller/yeni-tikili
  let categoryPath: string;
  if (currentCategory === PropertyCategory.NEW_CONSTRUCTION) {
    // Yeni tikili should be: /baki/alqi-satqi/menziller/yeni-tikili
    categoryPath = 'menziller';
  } else {
    categoryPath = getCategoryPath(currentCategory, filter.commercialType);
  }
  
  let pathname = `/${city}/${listingTypePath}/${categoryPath}`;
  const queryParams: string[] = [];
  
  // Add building type if set (for apartments category or new construction)
  if (filter.buildingType) {
    const buildingPath = getBuildingTypePath(filter.buildingType);
    if (buildingPath) {
      pathname += `/${buildingPath}`;
    }
  } else if (currentCategory === PropertyCategory.NEW_CONSTRUCTION) {
    // If NEW_CONSTRUCTION is selected but no buildingType, add yeni-tikili
    pathname += '/yeni-tikili';
  }
  
  // Handle rooms: single room in pathname, multiple in query params
  if (filter.rooms && filter.rooms.length > 0) {
    if (filter.rooms.length === 1 && typeof filter.rooms[0] === 'number') {
      // Single room count in pathname
      pathname += `/${filter.rooms[0]}-otaqli`;
    } else {
      // Multiple room counts in query params
      filter.rooms.forEach((room) => {
        if (typeof room === 'number') {
          queryParams.push(`room_ids[]=${room}`);
        }
      });
    }
  }
  
  // Handle price filters: add to query params
  if (filter.minPrice !== undefined && filter.minPrice !== null) {
    queryParams.push(`price_from=${filter.minPrice}`);
  }
  if (filter.maxPrice !== undefined && filter.maxPrice !== null) {
    queryParams.push(`price_to=${filter.maxPrice}`);
  }
  
  const query = queryParams.length > 0 ? `?${queryParams.join('&')}` : undefined;
  return { pathname, query };
};

// Parse pathname and query params to filters
export const parsePathname = (pathname: string, search?: string): Partial<FilterState> & { listingTypeFilter?: 'sale' | 'rent' | null } => {
  const parts = pathname.split('/').filter(Boolean);
  const result: Partial<FilterState> & { listingTypeFilter?: 'sale' | 'rent' | null } = {};
  
  if (parts.length < 3) {
    // Default: /baki/alqi-satqi/menziller
    const defaultResult: Partial<FilterState> & { listingTypeFilter?: 'sale' | 'rent' | null } = {
      listingType: 'sale',
      propertyCategory: PropertyCategory.APARTMENTS,
      listingTypeFilter: 'sale',
    };
    
    // Parse query params for rooms and price even on default path
    if (search) {
      const urlParams = new URLSearchParams(search);
      const roomIds = urlParams.getAll('room_ids[]');
      if (roomIds.length > 0) {
        defaultResult.rooms = roomIds.map(id => {
          const num = parseInt(id);
          return isNaN(num) ? null : num;
        }).filter((r): r is number => r !== null);
      }
      
      // Parse price_from and price_to
      const priceFrom = urlParams.get('price_from');
      const priceTo = urlParams.get('price_to');
      if (priceFrom) {
        const minPrice = parseInt(priceFrom);
        if (!isNaN(minPrice)) {
          defaultResult.minPrice = minPrice;
        }
      }
      if (priceTo) {
        const maxPrice = parseInt(priceTo);
        if (!isNaN(maxPrice)) {
          defaultResult.maxPrice = maxPrice;
        }
      }
    }
    
    return defaultResult;
  }
  
  // Parse listing type
  const listingTypePart = parts[1];
  if (listingTypePart === 'kiraye') {
    result.listingType = 'rent';
    result.listingTypeFilter = 'rent';
  } else {
    result.listingType = 'sale';
    result.listingTypeFilter = 'sale';
  }
  
  // Parse category (handle both singular and plural forms)
  const categoryPart = parts[2];
  if (categoryPart === 'yeni-tikili') {
    result.propertyCategory = PropertyCategory.NEW_CONSTRUCTION;
    result.buildingType = 'new';
  } else if (categoryPart === 'heyet-evleri' || categoryPart === 'heyet-evi') {
    result.propertyCategory = PropertyCategory.HOUSES;
  } else if (categoryPart === 'torpaq') {
    result.propertyCategory = PropertyCategory.LAND;
  } else if (categoryPart === 'ofisler' || categoryPart === 'ofis') {
    result.propertyCategory = PropertyCategory.COMMERCIAL;
    result.commercialType = 'office';
  } else if (categoryPart === 'qarajlar' || categoryPart === 'qaraj') {
    result.propertyCategory = PropertyCategory.COMMERCIAL;
    result.commercialType = 'garage';
  } else if (categoryPart === 'obyektler' || categoryPart === 'obyekt') {
    result.propertyCategory = PropertyCategory.COMMERCIAL;
    result.commercialType = 'object';
  } else if (categoryPart === 'menziller') {
    result.propertyCategory = PropertyCategory.APARTMENTS;
  } else {
    result.propertyCategory = PropertyCategory.APARTMENTS;
  }
  
  // Parse additional parts
  const roomsFromPath: number[] = [];
  if (parts.length > 3) {
    for (let i = 3; i < parts.length; i++) {
      const part = parts[i];
      
      // Check for building type
      if (part === 'kohne-tikili') {
        result.buildingType = 'old';
      } else if (part === 'yeni-tikili') {
        result.buildingType = 'new';
      }
      // Check for rooms (e.g., "3-otaqli")
      else if (part.includes('-otaqli')) {
        const roomCount = parseInt(part.split('-')[0]);
        if (!isNaN(roomCount)) {
          roomsFromPath.push(roomCount);
        }
      }
    }
  }
  
  // Parse query params for multiple room selections and price
  if (search) {
    const urlParams = new URLSearchParams(search);
    const roomIds = urlParams.getAll('room_ids[]');
    if (roomIds.length > 0) {
      // Combine rooms from pathname and query params
      const roomsFromQuery = roomIds.map(id => {
        const num = parseInt(id);
        return isNaN(num) ? null : num;
      }).filter((r): r is number => r !== null);
      
      // Merge with rooms from pathname (avoid duplicates)
      const allRooms = [...new Set([...roomsFromPath, ...roomsFromQuery])];
      if (allRooms.length > 0) {
        result.rooms = allRooms;
      }
    } else if (roomsFromPath.length > 0) {
      // Only rooms from pathname
      result.rooms = roomsFromPath;
    }
    
    // Parse price_from and price_to
    const priceFrom = urlParams.get('price_from');
    const priceTo = urlParams.get('price_to');
    if (priceFrom) {
      const minPrice = parseInt(priceFrom);
      if (!isNaN(minPrice)) {
        result.minPrice = minPrice;
      }
    }
    if (priceTo) {
      const maxPrice = parseInt(priceTo);
      if (!isNaN(maxPrice)) {
        result.maxPrice = maxPrice;
      }
    }
  } else if (roomsFromPath.length > 0) {
    // Only rooms from pathname, no query params
    result.rooms = roomsFromPath;
  }
  
  // Filter out any UUIDs from cities array
  if (result.cities) {
    const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    result.cities = result.cities.filter(city => !uuidPattern.test(city));
  }
  
  return result;
};

