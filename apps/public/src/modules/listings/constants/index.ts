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
  { label: 'Mənzil', value: PropertyCategory.APARTMENTS, isMain: true, commercialType: null },
  { label: 'Yeni tikili', value: PropertyCategory.NEW_CONSTRUCTION, isSub: true, commercialType: null },
  { label: 'Köhnə tikili', value: PropertyCategory.APARTMENTS, isSub: true, commercialType: null },
  { label: 'Həyət evi/bağ evi', value: PropertyCategory.HOUSES, isMain: true, commercialType: null },
  { label: 'Ofis', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'office' as const },
  { label: 'Qaraj', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'garage' as const },
  { label: 'Torpaq', value: PropertyCategory.LAND, isMain: true, commercialType: null },
  { label: 'Obyekt', value: PropertyCategory.COMMERCIAL, isMain: true, commercialType: 'object' as const },
] as const;

