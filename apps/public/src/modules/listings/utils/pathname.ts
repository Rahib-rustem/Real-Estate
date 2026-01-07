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

// Convert city name to URL slug format
// Examples: "Bakı" → "baki", "Gəncə" → "gence", "Sumqayıt" → "sumqayit"
const cityNameToSlug = (cityName: string): string => {
  if (!cityName) return 'baki'; // Default to Bakı
  
  // Filter out UUIDs (city IDs)
  const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (uuidPattern.test(cityName)) {
    return 'baki'; // If it's a UUID, default to Bakı
  }
  
  // Convert to lowercase and replace Azerbaijani characters
  return cityName
    .toLowerCase()
    .replace(/ı/g, 'i')
    .replace(/ə/g, 'e')
    .replace(/ö/g, 'o')
    .replace(/ü/g, 'u')
    .replace(/ğ/g, 'g')
    .replace(/ş/g, 's')
    .replace(/ç/g, 'c')
    .trim();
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
  
  // Check if we have floor filters
  const hasFloorFilters = filter.excludeFirstFloor || filter.excludeTopFloor || filter.onlyTopFloor;
  
  // Check if we have other filters (bill of sale, mortgage, only developers, renovation)
  const hasRenovationFilter = filter.renovation && filter.renovation !== 'any';
  const hasOtherFilters = filter.hasTitleDeed || filter.hasMortgage || filter.onlyDevelopers || hasRenovationFilter;
  
  // Get city from filter, default to 'baki' if no city selected
  const selectedCity = filter.cities && filter.cities.length > 0 
    ? filter.cities[0] // Use first selected city
    : 'Bakı'; // Default to Bakı
  const city = cityNameToSlug(selectedCity);
  
  // Check if a non-default city is selected (not Bakı)
  const hasNonDefaultCity = filter.cities && filter.cities.length > 0 && cityNameToSlug(filter.cities[0]) !== 'baki';
  
  // If all filters are defaults (sale, apartments, no buildingType, no rooms, no price, no floor filters, no other filters, and city is Bakı or not set), return root
  const isDefault = currentListingType === 'sale' && 
                    currentCategory === PropertyCategory.APARTMENTS && 
                    !hasBuildingType && 
                    !hasRooms &&
                    !hasPrice &&
                    !hasFloorFilters &&
                    !hasOtherFilters &&
                    !hasNonDefaultCity; // If a non-Bakı city is selected, it's not default
  
  // If default and no price, return root
  if (isDefault) {
    return { pathname: '/' };
  }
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
    if (filter.rooms.length === 1) {
      // Single room count in pathname
      if (typeof filter.rooms[0] === 'number') {
        pathname += `/${filter.rooms[0]}-otaqli`;
      } else if (filter.rooms[0] === '5+') {
        // Handle "5+" as "5-otaqli" in pathname (like bina.az)
        pathname += '/5-otaqli';
      }
    } else {
      // Multiple room counts in query params
      filter.rooms.forEach((room) => {
        if (typeof room === 'number') {
          queryParams.push(`room_ids[]=${room}`);
        } else if (room === '5+') {
          // Handle "5+" in query params
          queryParams.push(`room_ids[]=5+`);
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
  
  // Handle floor filters: add to query params (like bina.az)
  // excludeFirstFloor (1-ci olmasın) → floor_first=false
  if (filter.excludeFirstFloor) {
    queryParams.push(`floor_first=false`);
  }
  // excludeTopFloor (Ən üst olmasın) → floor_last=false
  if (filter.excludeTopFloor) {
    queryParams.push(`floor_last=false`);
  }
  // onlyTopFloor (Yalnız ən üst) → floor_last=true
  if (filter.onlyTopFloor) {
    queryParams.push(`floor_last=true`);
  }
  
  // Handle other filters: add to query params (like bina.az)
  // hasTitleDeed (Çıxarış var) → has_bill_of_sale=true
  if (filter.hasTitleDeed) {
    queryParams.push(`has_bill_of_sale=true`);
  }
  // hasMortgage (İpoteka var) → has_mortgage=true
  if (filter.hasMortgage) {
    queryParams.push(`has_mortgage=true`);
  }
  // onlyDevelopers (Yalnız tikinti şirkətləri) → only_residences=true
  if (filter.onlyDevelopers) {
    queryParams.push(`only_residences=true`);
  }
  // renovation (Təmirli/Təmirsiz) → has_repair=true/false
  // Təmirli (renovated) → has_repair=true
  // Təmirsiz (not_renovated) → has_repair=false
  // Fərqi yoxdur (any) → no parameter (removed)
  if (filter.renovation === 'renovated') {
    queryParams.push(`has_repair=true`);
  } else if (filter.renovation === 'not_renovated') {
    queryParams.push(`has_repair=false`);
  }
  // If renovation is 'any', we don't add the parameter (it's removed)
  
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
          if (id === '5+') {
            return '5+' as any;
          }
          const num = parseInt(id);
          return isNaN(num) ? null : num;
        }).filter((r): r is number | '5+' => r !== null);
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
      
      // Parse floor filters (like bina.az)
      const floorFirst = urlParams.get('floor_first');
      const floorLast = urlParams.get('floor_last');
      if (floorFirst === 'false') {
        defaultResult.excludeFirstFloor = true;
      }
      if (floorLast === 'false') {
        defaultResult.excludeTopFloor = true;
      } else if (floorLast === 'true') {
        defaultResult.onlyTopFloor = true;
        // If "Yalnız ən üst" is selected, remove "1-ci olmasın"
        defaultResult.excludeFirstFloor = false;
        defaultResult.excludeTopFloor = false;
      }
      
      // Parse other filters (like bina.az)
      // has_bill_of_sale=true → hasTitleDeed
      if (urlParams.get('has_bill_of_sale') === 'true') {
        defaultResult.hasTitleDeed = true;
      }
      // has_mortgage=true → hasMortgage
      if (urlParams.get('has_mortgage') === 'true') {
        defaultResult.hasMortgage = true;
      }
      // only_residences=true → onlyDevelopers
      if (urlParams.get('only_residences') === 'true') {
        defaultResult.onlyDevelopers = true;
      }
      // has_repair=true → renovation='renovated' (Təmirli)
      // has_repair=false → renovation='not_renovated' (Təmirsiz)
      // If parameter is not present → renovation='any' (Fərqi yoxdur)
      const hasRepair = urlParams.get('has_repair');
      if (hasRepair === 'true') {
        defaultResult.renovation = 'renovated';
      } else if (hasRepair === 'false') {
        defaultResult.renovation = 'not_renovated';
      }
    }
    
    return defaultResult;
  }
  
  // Parse city from first part (e.g., "baki", "gence", "sumqayit")
  const citySlug = parts[0];
  // Convert city slug back to city name (reverse of cityNameToSlug)
  // Comprehensive mapping of Azerbaijani cities
  const citySlugToName: Record<string, string> = {
    'baki': 'Bakı',
    'gence': 'Gəncə',
    'sumqayit': 'Sumqayıt',
    'mingecevir': 'Mingəçevir',
    'sirvan': 'Şirvan',
    'naxcivan': 'Naxçıvan',
    'yevlax': 'Yevlax',
    'lankaran': 'Lənkəran',
    'ganja': 'Gəncə', // Alternative spelling
    'sumgait': 'Sumqayıt', // Alternative spelling
    'baku': 'Bakı', // Alternative spelling
    'shirvan': 'Şirvan', // Alternative spelling
    'nakhchivan': 'Naxçıvan', // Alternative spelling
    'yevlakh': 'Yevlax', // Alternative spelling
    'lenkaran': 'Lənkəran', // Alternative spelling
    'mingechvir': 'Mingəçevir', // Alternative spelling
    // Add more cities as needed
    'qazax': 'Qazax',
    'qabala': 'Qəbələ',
    'qusar': 'Qusar',
    'quba': 'Quba',
    'sabirabad': 'Sabirabad',
    'salyan': 'Salyan',
    'shamakhi': 'Şamaxı',
    'shamaxi': 'Şamaxı', // Alternative spelling
    'shaki': 'Şəki',
    'sheki': 'Şəki',
    'zardab': 'Zərdab',
    'zagatala': 'Zaqatala',
  };
  
  // Try to get city name from mapping
  let cityName = citySlugToName[citySlug];
  
  // If not found in mapping, try to reconstruct from slug
  // This handles cases where the slug might be slightly different
  if (!cityName) {
    // Capitalize first letter and try to match common patterns
    const capitalized = citySlug.charAt(0).toUpperCase() + citySlug.slice(1);
    // Try to find a close match (fuzzy matching could be added here)
    cityName = capitalized;
  }
  
  // Set city in result - will be validated against actual cities list in useUrlSync
  result.cities = [cityName];
  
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
  const roomsFromPath: (number | '5+')[] = [];
  if (parts.length > 3) {
    for (let i = 3; i < parts.length; i++) {
      const part = parts[i];
      
      // Check for building type
      if (part === 'kohne-tikili') {
        result.buildingType = 'old';
      } else if (part === 'yeni-tikili') {
        result.buildingType = 'new';
      }
      // Check for rooms (e.g., "3-otaqli" or "5-otaqli" for "5+")
      else if (part.includes('-otaqli')) {
        const roomCountStr = part.split('-')[0];
        const roomCount = parseInt(roomCountStr);
        if (!isNaN(roomCount)) {
          // If it's "5-otaqli", treat it as "5+" (5 or more)
          if (roomCount === 5) {
            roomsFromPath.push('5+' as any);
          } else {
            roomsFromPath.push(roomCount);
          }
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
        if (id === '5+') {
          return '5+' as any;
        }
        const num = parseInt(id);
        return isNaN(num) ? null : num;
      }).filter((r): r is number | '5+' => r !== null);
      
      // Merge with rooms from pathname (avoid duplicates)
      const allRooms = [...new Set([...roomsFromPath, ...roomsFromQuery])];
      if (allRooms.length > 0) {
        result.rooms = allRooms as (number | '5+')[];
      }
    } else if (roomsFromPath.length > 0) {
      // Only rooms from pathname
      result.rooms = roomsFromPath as (number | '5+')[];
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
    
    // Parse floor filters (like bina.az)
    const floorFirst = urlParams.get('floor_first');
    const floorLast = urlParams.get('floor_last');
    if (floorFirst === 'false') {
      result.excludeFirstFloor = true;
    }
    if (floorLast === 'false') {
      result.excludeTopFloor = true;
    } else if (floorLast === 'true') {
      result.onlyTopFloor = true;
      // If "Yalnız ən üst" is selected, remove "1-ci olmasın"
      result.excludeFirstFloor = false;
      result.excludeTopFloor = false;
    }
    
    // Parse other filters (like bina.az)
    // has_bill_of_sale=true → hasTitleDeed
    if (urlParams.get('has_bill_of_sale') === 'true') {
      result.hasTitleDeed = true;
    }
    // has_mortgage=true → hasMortgage
    if (urlParams.get('has_mortgage') === 'true') {
      result.hasMortgage = true;
    }
    // only_residences=true → onlyDevelopers
    if (urlParams.get('only_residences') === 'true') {
      result.onlyDevelopers = true;
    }
    // has_repair=true → renovation='renovated' (Təmirli)
    // has_repair=false → renovation='not_renovated' (Təmirsiz)
    // If parameter is not present → renovation='any' (Fərqi yoxdur)
    const hasRepair = urlParams.get('has_repair');
    if (hasRepair === 'true') {
      result.renovation = 'renovated';
    } else if (hasRepair === 'false') {
      result.renovation = 'not_renovated';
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

