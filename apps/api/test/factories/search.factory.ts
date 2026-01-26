import { v4 as uuidv4 } from 'uuid';
import { ListingSearchDocument, ListingSearchFilters } from '../../src/common/search/listing-search.service';

/**
 * Factory for creating test search data
 * Provides mock Elasticsearch documents and responses
 */

/**
 * Create a mock listing search document
 */
export function createMockSearchDocument(
  overrides: Partial<ListingSearchDocument> = {},
): ListingSearchDocument {
  const id = overrides.id || uuidv4();
  return {
    id,
    title: `Test Apartment ${id.slice(0, 8)}`,
    description: 'Beautiful apartment in city center with modern amenities',
    price: 150000,
    propertyCategory: 'apartments',
    listingType: 'sale',
    ownerType: 'owner',
    status: 'approved',
    ownerId: uuidv4(),

    // Address
    city: 'Bakı',
    district: 'Nəsimi',
    street: 'Nizami küçəsi',

    // Geo location
    location: {
      lat: 40.4093,
      lon: 49.8671,
    },

    // Property details
    roomCount: 3,
    area: 85,
    floor: 5,
    totalFloors: 16,
    renovationStatus: 'euro',
    hasTitleDeed: true,
    hasMortgage: false,
    buildingType: 'new_building',

    // Timestamps
    createdAt: new Date().toISOString(),
    publishedAt: new Date().toISOString(),

    // Promotions
    hasPromotion: false,
    promotionType: undefined,

    // Residential complex
    residentialComplexId: undefined,
    residentialComplexName: undefined,

    ...overrides,
  };
}

/**
 * Create multiple mock search documents
 */
export function createMockSearchDocuments(
  count: number,
  overrides: Partial<ListingSearchDocument> = {},
): ListingSearchDocument[] {
  return Array.from({ length: count }, (_, i) =>
    createMockSearchDocument({
      title: `Test Apartment ${i + 1}`,
      price: 100000 + i * 20000,
      roomCount: (i % 4) + 1,
      floor: (i % 10) + 1,
      ...overrides,
    }),
  );
}

/**
 * Create mock search filters
 */
export function createMockSearchFilters(
  overrides: Partial<ListingSearchFilters> = {},
): ListingSearchFilters {
  return {
    status: 'approved',
    page: 1,
    limit: 20,
    sortBy: 'createdAt',
    sortOrder: 'desc',
    ...overrides,
  };
}

/**
 * Create a promoted search document
 */
export function createPromotedSearchDocument(
  promotionType: 'vip' | 'premium' | 'featured' = 'premium',
  overrides: Partial<ListingSearchDocument> = {},
): ListingSearchDocument {
  return createMockSearchDocument({
    hasPromotion: true,
    promotionType,
    ...overrides,
  });
}

/**
 * Mock Elasticsearch client for unit tests
 */
export function createMockElasticsearchClient() {
  const mockSearchResponse = {
    hits: {
      hits: [],
      total: { value: 0, relation: 'eq' },
    },
    aggregations: {},
  };

  return {
    ping: jest.fn().mockResolvedValue(true),
    indices: {
      exists: jest.fn().mockResolvedValue(false),
      create: jest.fn().mockResolvedValue({ acknowledged: true }),
      delete: jest.fn().mockResolvedValue({ acknowledged: true }),
      refresh: jest.fn().mockResolvedValue({ _shards: { successful: 1 } }),
      stats: jest.fn().mockResolvedValue({
        _all: {
          primaries: {
            docs: { count: 0 },
            store: { size_in_bytes: 0 },
          },
        },
      }),
    },
    index: jest.fn().mockResolvedValue({ result: 'created' }),
    bulk: jest.fn().mockResolvedValue({ errors: false, items: [] }),
    delete: jest.fn().mockResolvedValue({ result: 'deleted' }),
    update: jest.fn().mockResolvedValue({ result: 'updated' }),
    search: jest.fn().mockResolvedValue(mockSearchResponse),
  };
}

/**
 * Create mock Elasticsearch search response
 */
export function createMockSearchResponse(
  documents: ListingSearchDocument[],
  total?: number,
) {
  return {
    hits: {
      hits: documents.map((doc, index) => ({
        _id: doc.id,
        _score: 1.0 - index * 0.1,
        _source: doc,
        highlight: undefined,
      })),
      total: { value: total ?? documents.length, relation: 'eq' },
    },
    aggregations: {
      cities: {
        buckets: [
          { key: 'Bakı', doc_count: documents.length },
        ],
      },
      propertyCategories: {
        buckets: [
          { key: 'apartments', doc_count: documents.length },
        ],
      },
      priceRanges: {
        buckets: [
          { key: '100000-200000', from: 100000, to: 200000, doc_count: documents.length },
        ],
      },
      roomCounts: {
        buckets: [
          { key: 3, doc_count: documents.length },
        ],
      },
    },
  };
}

/**
 * Create mock bulk index response
 */
export function createMockBulkResponse(
  successCount: number,
  failedCount: number = 0,
) {
  const items = [];

  for (let i = 0; i < successCount; i++) {
    items.push({
      index: {
        _id: uuidv4(),
        result: 'created',
        status: 201,
      },
    });
  }

  for (let i = 0; i < failedCount; i++) {
    items.push({
      index: {
        _id: uuidv4(),
        error: {
          type: 'mapper_parsing_exception',
          reason: 'Failed to parse',
        },
        status: 400,
      },
    });
  }

  return {
    errors: failedCount > 0,
    items,
  };
}

/**
 * Create geo search filter
 */
export function createGeoSearchFilter(
  lat: number = 40.4093,
  lng: number = 49.8671,
  radiusKm: number = 5,
): Partial<ListingSearchFilters> {
  return {
    lat,
    lng,
    radiusKm,
  };
}

/**
 * Create price range filter
 */
export function createPriceRangeFilter(
  minPrice?: number,
  maxPrice?: number,
): Partial<ListingSearchFilters> {
  return {
    minPrice,
    maxPrice,
  };
}
