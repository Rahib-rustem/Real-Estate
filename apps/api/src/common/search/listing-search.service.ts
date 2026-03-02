import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SearchService } from './search.service';

/**
 * Listing-specific search service
 * Handles indexing and searching of property listings
 */

export interface ListingSearchDocument {
  id: string;
  title: string;
  description: string;
  price: number;
  propertyCategory: string;
  listingType: string;
  ownerType: string;
  status: string;
  ownerId: string;

  // Address fields
  city: string;
  district: string;
  street: string;

  // Geo location for distance queries
  location: {
    lat: number;
    lon: number;
  };

  // Property details
  roomCount?: number;
  area?: number;
  floor?: number;
  totalFloors?: number;
  renovationStatus?: string;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  buildingType?: string;

  // Timestamps
  createdAt: string;
  publishedAt?: string;

  // For boosting
  hasPromotion: boolean;
  promotionType?: string;

  // Residential complex
  residentialComplexId?: string;
  residentialComplexName?: string;
}

export interface ListingSearchFilters {
  search?: string;
  propertyCategory?: string;
  listingType?: string;
  status?: string;
  minPrice?: number;
  maxPrice?: number;
  city?: string;
  cities?: string[];
  district?: string;
  roomCount?: number;
  roomCounts?: number[];
  minArea?: number;
  maxArea?: number;
  renovationStatus?: string;
  hasTitleDeed?: boolean;
  hasMortgage?: boolean;
  buildingType?: string;
  residentialComplexId?: string;

  // Geo search
  lat?: number;
  lng?: number;
  radiusKm?: number;

  // Pagination
  page?: number;
  limit?: number;
  sortBy?: 'price' | 'createdAt' | 'publishedAt' | 'relevance';
  sortOrder?: 'asc' | 'desc';
}

export interface ListingSearchResult {
  items: ListingSearchDocument[];
  total: number;
  page: number;
  totalPages: number;
  aggregations?: {
    cities?: Array<{ key: string; doc_count: number }>;
    propertyCategories?: Array<{ key: string; doc_count: number }>;
    priceRanges?: Array<{ key: string; from?: number; to?: number; doc_count: number }>;
    roomCounts?: Array<{ key: number; doc_count: number }>;
  };
}

const LISTINGS_INDEX = 'listings';

@Injectable()
export class ListingSearchService implements OnModuleInit {
  private readonly logger = new Logger(ListingSearchService.name);

  // Index settings optimized for real estate search
  private readonly indexSettings = {
    number_of_shards: 2,
    number_of_replicas: 1,
    analysis: {
      analyzer: {
        listing_analyzer: {
          type: 'custom',
          tokenizer: 'standard',
          filter: ['lowercase', 'asciifolding', 'listing_synonyms'],
        },
        autocomplete_analyzer: {
          type: 'custom',
          tokenizer: 'autocomplete_tokenizer',
          filter: ['lowercase', 'asciifolding'],
        },
      },
      tokenizer: {
        autocomplete_tokenizer: {
          type: 'edge_ngram',
          min_gram: 2,
          max_gram: 20,
          token_chars: ['letter', 'digit'],
        },
      },
      filter: {
        listing_synonyms: {
          type: 'synonym',
          synonyms: [
            'apartment, flat, mənzil',
            'house, villa, ev',
            'room, otaq',
            'rent, kirayə',
            'sale, satış',
            'new, yeni, təmir',
            'euro, avropa, evro',
          ],
        },
      },
    },
  };

  // Index mappings for listing documents
  private readonly indexMappings = {
    properties: {
      id: { type: 'keyword' },
      title: {
        type: 'text',
        analyzer: 'listing_analyzer',
        fields: {
          autocomplete: {
            type: 'text',
            analyzer: 'autocomplete_analyzer',
            search_analyzer: 'standard',
          },
          keyword: { type: 'keyword' },
        },
      },
      description: {
        type: 'text',
        analyzer: 'listing_analyzer',
      },
      price: { type: 'float' },
      propertyCategory: { type: 'keyword' },
      listingType: { type: 'keyword' },
      ownerType: { type: 'keyword' },
      status: { type: 'keyword' },
      ownerId: { type: 'keyword' },

      // Address
      city: {
        type: 'text',
        fields: { keyword: { type: 'keyword' } },
      },
      district: {
        type: 'text',
        fields: { keyword: { type: 'keyword' } },
      },
      street: { type: 'text' },

      // Geo point for distance queries
      location: { type: 'geo_point' },

      // Property details
      roomCount: { type: 'integer' },
      area: { type: 'float' },
      floor: { type: 'integer' },
      totalFloors: { type: 'integer' },
      renovationStatus: { type: 'keyword' },
      hasTitleDeed: { type: 'boolean' },
      hasMortgage: { type: 'boolean' },
      buildingType: { type: 'keyword' },

      // Dates
      createdAt: { type: 'date' },
      publishedAt: { type: 'date' },

      // Promotion
      hasPromotion: { type: 'boolean' },
      promotionType: { type: 'keyword' },

      // Residential complex
      residentialComplexId: { type: 'keyword' },
      residentialComplexName: {
        type: 'text',
        fields: { keyword: { type: 'keyword' } },
      },
    },
  };

  constructor(private readonly searchService: SearchService) {}

  async onModuleInit() {
    await this.ensureIndex();
  }

  /**
   * Ensure the listings index exists with proper mappings
   */
  async ensureIndex(): Promise<boolean> {
    return this.searchService.createIndex(
      LISTINGS_INDEX,
      this.indexSettings,
      this.indexMappings,
    );
  }

  /**
   * Index a single listing
   */
  async indexListing(listing: ListingSearchDocument): Promise<boolean> {
    return this.searchService.indexDocument(LISTINGS_INDEX, listing.id, listing);
  }

  /**
   * Bulk index multiple listings
   */
  async bulkIndexListings(
    listings: ListingSearchDocument[],
  ): Promise<{ success: number; failed: number }> {
    const documents = listings.map((listing) => ({
      id: listing.id,
      document: listing,
    }));

    return this.searchService.bulkIndex(LISTINGS_INDEX, documents);
  }

  /**
   * Remove a listing from the index
   */
  async removeListing(listingId: string): Promise<boolean> {
    return this.searchService.deleteDocument(LISTINGS_INDEX, listingId);
  }

  /**
   * Update a listing in the index
   */
  async updateListing(
    listingId: string,
    updates: Partial<ListingSearchDocument>,
  ): Promise<boolean> {
    return this.searchService.updateDocument(LISTINGS_INDEX, listingId, updates);
  }

  /**
   * Search listings with filters and aggregations
   */
  async searchListings(filters: ListingSearchFilters): Promise<ListingSearchResult> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100);
    const from = (page - 1) * limit;

    // Build the query
    const must: Record<string, unknown>[] = [];
    const filter: Record<string, unknown>[] = [];

    // Full-text search
    if (filters.search) {
      must.push({
        multi_match: {
          query: filters.search,
          fields: [
            'title^3',
            'title.autocomplete^2',
            'description',
            'city^2',
            'district^2',
            'residentialComplexName',
          ],
          type: 'best_fields',
          fuzziness: 'AUTO',
          operator: 'or',
        },
      });
    }

    // Status filter (default to approved)
    filter.push({
      term: { status: filters.status || 'approved' },
    });

    // Property category
    if (filters.propertyCategory) {
      filter.push({ term: { propertyCategory: filters.propertyCategory } });
    }

    // Listing type (sale/rent)
    if (filters.listingType) {
      filter.push({ term: { listingType: filters.listingType } });
    }

    // Price range
    if (filters.minPrice !== undefined || filters.maxPrice !== undefined) {
      const priceRange: { gte?: number; lte?: number } = {};
      if (filters.minPrice !== undefined) priceRange.gte = filters.minPrice;
      if (filters.maxPrice !== undefined) priceRange.lte = filters.maxPrice;
      filter.push({ range: { price: priceRange } });
    }

    // City filter
    if (filters.city) {
      filter.push({ term: { 'city.keyword': filters.city } });
    }

    // Multiple cities
    if (filters.cities && filters.cities.length > 0) {
      filter.push({ terms: { 'city.keyword': filters.cities } });
    }

    // District
    if (filters.district) {
      filter.push({
        match: { district: { query: filters.district, fuzziness: 'AUTO' } },
      });
    }

    // Room count
    if (filters.roomCount) {
      filter.push({ term: { roomCount: filters.roomCount } });
    }

    // Multiple room counts
    if (filters.roomCounts && filters.roomCounts.length > 0) {
      filter.push({ terms: { roomCount: filters.roomCounts } });
    }

    // Area range
    if (filters.minArea !== undefined || filters.maxArea !== undefined) {
      const areaRange: { gte?: number; lte?: number } = {};
      if (filters.minArea !== undefined) areaRange.gte = filters.minArea;
      if (filters.maxArea !== undefined) areaRange.lte = filters.maxArea;
      filter.push({ range: { area: areaRange } });
    }

    // Boolean filters
    if (filters.hasTitleDeed !== undefined) {
      filter.push({ term: { hasTitleDeed: filters.hasTitleDeed } });
    }
    if (filters.hasMortgage !== undefined) {
      filter.push({ term: { hasMortgage: filters.hasMortgage } });
    }

    // Renovation status
    if (filters.renovationStatus) {
      filter.push({ term: { renovationStatus: filters.renovationStatus } });
    }

    // Building type
    if (filters.buildingType) {
      filter.push({ term: { buildingType: filters.buildingType } });
    }

    // Residential complex
    if (filters.residentialComplexId) {
      filter.push({ term: { residentialComplexId: filters.residentialComplexId } });
    }

    // Geo-distance filter
    if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm) {
      filter.push({
        geo_distance: {
          distance: `${filters.radiusKm}km`,
          location: {
            lat: filters.lat,
            lon: filters.lng,
          },
        },
      });
    }

    // Build the complete query
    const query: Record<string, unknown> = {
      bool: {
        must: must.length > 0 ? must : [{ match_all: {} }],
        filter,
      },
    };

    // Sorting
    const sort: Record<string, unknown>[] = [];

    // Boost promoted listings
    sort.push({
      _script: {
        type: 'number',
        script: {
          source: `
            if (doc['hasPromotion'].value) {
              if (doc['promotionType'].value == 'vip') return 4;
              if (doc['promotionType'].value == 'premium') return 3;
              if (doc['promotionType'].value == 'featured') return 2;
              return 1;
            }
            return 0;
          `,
        },
        order: 'desc',
      },
    });

    // User-requested sort
    if (filters.sortBy === 'relevance' && filters.search) {
      sort.push({ _score: { order: 'desc' } });
    } else if (filters.sortBy === 'price') {
      sort.push({ price: { order: filters.sortOrder || 'asc' } });
    } else if (filters.sortBy === 'publishedAt') {
      sort.push({ publishedAt: { order: filters.sortOrder || 'desc' } });
    } else {
      sort.push({ createdAt: { order: filters.sortOrder || 'desc' } });
    }

    // Aggregations for faceted search
    const aggregations = {
      cities: {
        terms: { field: 'city.keyword', size: 20 },
      },
      propertyCategories: {
        terms: { field: 'propertyCategory', size: 10 },
      },
      priceRanges: {
        range: {
          field: 'price',
          ranges: [
            { key: '0-50000', to: 50000 },
            { key: '50000-100000', from: 50000, to: 100000 },
            { key: '100000-200000', from: 100000, to: 200000 },
            { key: '200000-500000', from: 200000, to: 500000 },
            { key: '500000+', from: 500000 },
          ],
        },
      },
      roomCounts: {
        terms: { field: 'roomCount', size: 10 },
      },
    };

    // Highlighting for search results
    const highlight = filters.search ? {
      fields: {
        title: { number_of_fragments: 1 },
        description: { number_of_fragments: 2, fragment_size: 150 },
      },
      pre_tags: ['<mark>'],
      post_tags: ['</mark>'],
    } : undefined;

    // Execute search
    const result = await this.searchService.search<ListingSearchDocument>(
      LISTINGS_INDEX,
      query,
      { from, size: limit, sort, aggregations, highlight },
    );

    return {
      items: result.hits.map((hit) => ({
        ...hit._source,
        _score: hit._score,
        _highlight: hit.highlight,
      })),
      total: result.total,
      page,
      totalPages: Math.ceil(result.total / limit),
      aggregations: result.aggregations
        ? {
            cities: (result.aggregations as { cities?: { buckets?: unknown[] } }).cities?.buckets as { key: string; doc_count: number }[] | undefined,
            propertyCategories: (result.aggregations as { propertyCategories?: { buckets?: unknown[] } }).propertyCategories?.buckets as { key: string; doc_count: number }[] | undefined,
            priceRanges: (result.aggregations as { priceRanges?: { buckets?: unknown[] } }).priceRanges?.buckets as { key: string; from?: number; to?: number; doc_count: number }[] | undefined,
            roomCounts: (result.aggregations as { roomCounts?: { buckets?: unknown[] } }).roomCounts?.buckets as { key: number; doc_count: number }[] | undefined,
          }
        : undefined,
    };
  }

  /**
   * Autocomplete suggestions for listing search
   */
  async getAutocompleteSuggestions(
    query: string,
    limit: number = 10,
  ): Promise<string[]> {
    if (!query || query.length < 2) {
      return [];
    }

    const result = await this.searchService.search<ListingSearchDocument>(
      LISTINGS_INDEX,
      {
        bool: {
          must: [
            {
              multi_match: {
                query,
                fields: ['title.autocomplete', 'city', 'district'],
                type: 'phrase_prefix',
              },
            },
          ],
          filter: [
            { term: { status: 'approved' } },
          ],
        },
      },
      { size: limit },
    );

    // Extract unique suggestions from titles
    const suggestions = new Set<string>();
    result.hits.forEach((hit) => {
      if (hit._source.title) {
        suggestions.add(hit._source.title);
      }
    });

    return Array.from(suggestions).slice(0, limit);
  }

  /**
   * Get similar listings based on a listing ID
   */
  async getSimilarListings(
    listingId: string,
    limit: number = 6,
  ): Promise<ListingSearchDocument[]> {
    const result = await this.searchService.search<ListingSearchDocument>(
      LISTINGS_INDEX,
      {
        more_like_this: {
          fields: ['title', 'description', 'city', 'district'],
          like: [
            {
              _index: LISTINGS_INDEX,
              _id: listingId,
            },
          ],
          min_term_freq: 1,
          min_doc_freq: 1,
          max_query_terms: 12,
        },
      },
      { size: limit },
    );

    return result.hits
      .filter((hit) => hit._id !== listingId)
      .map((hit) => hit._source);
  }

  /**
   * Get index statistics
   */
  async getStats(): Promise<{ documentCount: number; sizeInBytes: number } | null> {
    return this.searchService.getIndexStats(LISTINGS_INDEX);
  }
}
