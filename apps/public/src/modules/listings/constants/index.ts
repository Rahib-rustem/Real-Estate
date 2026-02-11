import { PropertyCategory } from '@/lib/apartments-shared';
import { FilterState } from '../types';

export const ITEMS_PER_PAGE = 20;

export const DEFAULT_FILTERS: FilterState = {
  search: '',
  cities: [], // Will be set to Bakı after cities load
  listingType: 'sale', // Default: Alış
  propertyCategory: null, // Default: Mənzil (null = show both old and new apartments, like bina.az)
  commercialType: null,
  buildingType: null, // bina.az style: Not used - categories are separate
  officeType: null,
  minPrice: undefined,
  maxPrice: undefined,
  rooms: [],
  sortBy: 'publishedAt', // Default: most recently published first (bina.az behavior)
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
  listingId: undefined,
};

export const ROOM_OPTIONS = [1, 2, 3, 4];

export const PROPERTY_CATEGORY_OPTIONS = [
  { label: 'Mənzil', value: null, isMain: true, isParent: true, commercialType: null, buildingType: null }, // null = default (shows both old and new)
  { label: 'Yeni tikili', value: PropertyCategory.NEW_CONSTRUCTION, isMain: false, isSub: true, parentValue: null, commercialType: null, buildingType: null },
  { label: 'Köhnə tikili', value: PropertyCategory.APARTMENTS, isMain: false, isSub: true, parentValue: null, commercialType: null, buildingType: null },
  { label: 'Həyət evi/bağ evi', value: PropertyCategory.HOUSES, isMain: true, commercialType: null, buildingType: null },
  { label: 'Ofis', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'office' as const, buildingType: null },
  { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'garage' as const, buildingType: null },
  { label: 'Torpaq', value: PropertyCategory.LAND, isMain: true, commercialType: null, buildingType: null },
  { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'object' as const, buildingType: null },
] as const;

