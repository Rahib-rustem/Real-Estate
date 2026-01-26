import { v4 as uuidv4 } from 'uuid';
import { ListingStatus } from '@apartments/shared';

/**
 * Factory for creating test listing data
 */

export interface MockListing {
  id: string;
  title: string;
  description: string;
  price: number;
  propertyCategory: 'apartments' | 'houses' | 'new_construction' | 'commercial' | 'land';
  listingType: 'sale' | 'rent';
  ownerType: 'owner' | 'agent';
  status: 'draft' | 'pending' | 'approved' | 'rejected' | 'expired' | 'published' | 'archived';
  ownerId: string;
  propertyDetails: Record<string, any>;
  address: MockAddress;
  createdAt: Date;
  updatedAt: Date;
  publishedAt: Date | null;
  deletedAt: Date | null;
  viewCount?: number;
  rejectionReason?: string;
  residentialComplexId?: string;
  residentialComplex?: any;
  promotions?: any[];
}

export interface MockAddress {
  id: string;
  city: string;
  district: string;
  street: string;
  houseNumber: string;
  lat: number;
  lng: number;
}

/**
 * Create a mock address
 */
export function createMockAddress(overrides: Partial<MockAddress> = {}): MockAddress {
  return {
    id: uuidv4(),
    city: 'Bakı',
    district: 'Nəsimi',
    street: 'Nizami küçəsi',
    houseNumber: '123',
    lat: 40.4093,
    lng: 49.8671,
    ...overrides,
  };
}

/**
 * Create a mock listing
 */
export function createMockListing(overrides: Partial<MockListing> = {}): MockListing {
  const now = new Date();
  return {
    id: uuidv4(),
    title: 'Test Apartment for Sale',
    description: 'Beautiful 3-room apartment in the city center with modern renovations.',
    price: 150000,
    propertyCategory: 'apartments',
    listingType: 'sale',
    ownerType: 'owner',
    status: 'approved',
    ownerId: uuidv4(),
    propertyDetails: {
      roomCount: 3,
      area: 85,
      floor: 5,
      totalFloors: 16,
      renovationStatus: 'euro',
      hasTitleDeed: true,
      hasMortgage: false,
      buildingType: 'new_building',
    },
    address: createMockAddress(),
    createdAt: now,
    updatedAt: now,
    publishedAt: now,
    deletedAt: null,
    viewCount: 0,
    rejectionReason: undefined,
    promotions: [],
    ...overrides,
  };
}

/**
 * Create multiple mock listings
 */
export function createMockListings(count: number, overrides: Partial<MockListing> = {}): MockListing[] {
  return Array.from({ length: count }, (_, i) =>
    createMockListing({
      title: `Test Apartment ${i + 1}`,
      price: 100000 + i * 10000,
      ...overrides,
    }),
  );
}

/**
 * Create listing DTO for API requests
 */
export function createListingDto(overrides: Partial<any> = {}) {
  return {
    title: 'New Test Listing',
    description: 'Description for testing',
    price: 200000,
    propertyCategory: 'apartments',
    listingType: 'sale',
    ownerType: 'owner',
    propertyDetails: {
      roomCount: 2,
      area: 65,
      floor: 3,
      totalFloors: 9,
      renovationStatus: 'new',
      hasTitleDeed: true,
    },
    address: {
      city: 'Bakı',
      district: 'Yasamal',
      street: 'Test Street',
      houseNumber: '1',
      lat: 40.41,
      lng: 49.86,
    },
    ...overrides,
  };
}

/**
 * Create listing filters for search tests
 */
export function createListingFilters(overrides: Partial<any> = {}): any {
  return {
    status: ListingStatus.APPROVED,
    propertyCategory: undefined,
    listingType: undefined,
    minPrice: undefined,
    maxPrice: undefined,
    city: undefined,
    search: undefined,
    page: 1,
    limit: 20,
    sortBy: 'createdAt' as const,
    sortOrder: 'desc' as const,
    ...overrides,
  };
}
