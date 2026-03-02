/**
 * Listings service types - for create, update, filters.
 */
import { CreateListingDto } from '@apartments/shared';

/** Property details built from DTO during create */
export interface CreateListingPropertyDetails {
  roomCount?: number;
  area?: number;
  landAreaSot?: number;
  floor?: number;
  totalFloors?: number;
  renovationStatus?: 'renovated' | 'not_renovated';
  buildingType?: string;
  commercialType?: string;
  [key: string]: unknown;
}

/** Address data built from DTO during create */
export interface CreateListingAddressData {
  city: string;
  district?: string;
  street?: string;
  lat?: number;
  lng?: number;
  [key: string]: unknown;
}

/** DTO type for listings create - extends shared with DB-specific fields */
export type CreateListingInput = CreateListingDto & {
  district?: string;
  commercialType?: string;
  buildingType?: string;
  [key: string]: unknown;
};
