import { CreateListingDto, PropertyCategory } from '@apartments/shared';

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
  sortBy?: 'createdAt' | 'price' | 'area' | 'pricePerSquareMeter';
  sortOrder?: 'asc' | 'desc';
  district?: string;
  metroStationIds?: string[]; // Array of metro station IDs
  landmarkIds?: string[]; // Array of landmark IDs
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

// Create Listing Types
export type Step = 1 | 2 | 3 | 4;
export type OwnerType = 'owner' | 'agent' | null;
export type RenovationStatus = 'renovated' | 'not_renovated' | null;
export type RentalType = 'long_term' | 'daily' | null;

export interface CreateListingFormData extends CreateListingDto {
  propertyCategory?: PropertyCategory;
  commercialType?: 'office' | 'garage' | 'object';
  district?: string;
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  officeType?: 'business_center' | 'house_apartment' | 'villa';
  floor?: number;
  totalFloors?: number;
  renovationStatus?: RenovationStatus;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  rentalType?: RentalType;
  contactName?: string;
  contactEmail?: string;
  contactPhone?: string;
  additionalInfo?: string;
  images?: File[];
  video?: File | null;
  videoEdits?: VideoEdits;
}

export interface LocationState {
  lat: number;
  lng: number;
}

export type VideoTextPosition =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

export type VideoTextStyle = 'title' | 'subtitle' | 'caption';

export type VideoEffect =
  | 'none'
  | 'cinematic'
  | 'warm'
  | 'cool'
  | 'bw'
  | 'vintage'
  | 'vibrant'
  | 'soft';

export interface VideoEdits {
  trimStart: number;
  trimEnd: number;
  overlayText: string;
  textPosition: VideoTextPosition;
  textStyle: VideoTextStyle;
  effect: VideoEffect;
  muteOriginal: boolean;
  music?: File | null;
}
