import { PropertyCategory } from '@apartments/shared';
import { FilterState } from '../types';

export const ITEMS_PER_PAGE = 20;

export const DEFAULT_FILTERS: FilterState = {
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
  listingId: undefined,
};

export const ROOM_OPTIONS = [1, 2, 3, 4];

export const PROPERTY_CATEGORY_OPTIONS = [
  { label: 'Mənzil', value: PropertyCategory.APARTMENTS, isMain: true, commercialType: null, buildingType: null },
  { label: 'Yeni tikili', value: PropertyCategory.APARTMENTS, isSub: true, commercialType: null, buildingType: 'new' as const },
  { label: 'Köhnə tikili', value: PropertyCategory.APARTMENTS, isSub: true, commercialType: null, buildingType: 'old' as const },
  { label: 'Həyət evi/bağ evi', value: PropertyCategory.HOUSES, isMain: true, commercialType: null, buildingType: null },
  { label: 'Ofis', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'office' as const, buildingType: null },
  { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'garage' as const, buildingType: null },
  { label: 'Torpaq', value: PropertyCategory.LAND, isMain: true, commercialType: null, buildingType: null },
  { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'object' as const, buildingType: null },
] as const;

