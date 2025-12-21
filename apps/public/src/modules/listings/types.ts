import { PropertyCategory } from '@apartments/shared';

export type FilterState = {
  search: string;
  cities: string[];
  listingType: 'sale' | 'rent';
  propertyCategory: PropertyCategory | null;
  commercialType?: 'office' | 'garage' | 'object' | null;
  buildingType?: 'new' | 'old' | null;
  officeType?: 'business_center' | 'house_apartment' | 'villa' | null;
  minPrice?: number;
  maxPrice?: number;
  rooms?: (number | '5+')[];
  sortBy?: 'createdAt' | 'price';
  sortOrder?: 'asc' | 'desc';
  district?: string;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  renovation?: 'any' | 'renovated' | 'not_renovated';
  rentalType?: 'daily' | 'long_term' | null;
  minArea?: number;
  maxArea?: number;
  minLandAreaSot?: number;
  maxLandAreaSot?: number;
  minFloor?: number;
  maxFloor?: number;
  excludeFirstFloor?: boolean;
  excludeTopFloor?: boolean;
  onlyTopFloor?: boolean;
  onlyDevelopers?: boolean;
  listingId?: string;
};

