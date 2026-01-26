import { Test, TestingModule } from '@nestjs/testing';
import { ListingSearchService, ListingSearchFilters } from './listing-search.service';
import { SearchService } from './search.service';
import {
  createMockSearchDocument,
  createMockSearchDocuments,
  createMockSearchFilters,
  createPromotedSearchDocument,
  createMockSearchResponse,
  createGeoSearchFilter,
  createPriceRangeFilter,
} from '../../../test/factories/search.factory';

describe('ListingSearchService', () => {
  let service: ListingSearchService;
  let searchService: jest.Mocked<SearchService>;

  const mockSearchService = {
    createIndex: jest.fn().mockResolvedValue(true),
    indexDocument: jest.fn().mockResolvedValue(true),
    bulkIndex: jest.fn().mockResolvedValue({ success: 10, failed: 0 }),
    deleteDocument: jest.fn().mockResolvedValue(true),
    updateDocument: jest.fn().mockResolvedValue(true),
    search: jest.fn().mockResolvedValue({ hits: [], total: 0, aggregations: {} }),
    getIndexStats: jest.fn().mockResolvedValue({ documentCount: 100, sizeInBytes: 50000 }),
    isSearchAvailable: jest.fn().mockReturnValue(true),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingSearchService,
        { provide: SearchService, useValue: mockSearchService },
      ],
    }).compile();

    service = module.get<ListingSearchService>(ListingSearchService);
    searchService = module.get(SearchService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('ensureIndex', () => {
    it('should create index with proper settings and mappings', async () => {
      const result = await service.ensureIndex();

      expect(result).toBe(true);
      expect(searchService.createIndex).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          number_of_shards: 2,
          number_of_replicas: 1,
          analysis: expect.any(Object),
        }),
        expect.objectContaining({
          properties: expect.objectContaining({
            id: { type: 'keyword' },
            title: expect.any(Object),
            price: { type: 'float' },
            location: { type: 'geo_point' },
          }),
        }),
      );
    });
  });

  describe('indexListing', () => {
    it('should index a listing document', async () => {
      const listing = createMockSearchDocument();

      const result = await service.indexListing(listing);

      expect(result).toBe(true);
      expect(searchService.indexDocument).toHaveBeenCalledWith(
        'listings',
        listing.id,
        listing,
      );
    });
  });

  describe('bulkIndexListings', () => {
    it('should bulk index multiple listings', async () => {
      const listings = createMockSearchDocuments(10);
      searchService.bulkIndex.mockResolvedValue({ success: 10, failed: 0 });

      const result = await service.bulkIndexListings(listings);

      expect(result.success).toBe(10);
      expect(result.failed).toBe(0);
      expect(searchService.bulkIndex).toHaveBeenCalledWith(
        'listings',
        expect.arrayContaining([
          expect.objectContaining({ id: listings[0].id }),
        ]),
      );
    });

    it('should handle empty listings array', async () => {
      searchService.bulkIndex.mockResolvedValue({ success: 0, failed: 0 });

      const result = await service.bulkIndexListings([]);

      expect(result.success).toBe(0);
      expect(result.failed).toBe(0);
    });
  });

  describe('removeListing', () => {
    it('should remove a listing from the index', async () => {
      const result = await service.removeListing('listing-1');

      expect(result).toBe(true);
      expect(searchService.deleteDocument).toHaveBeenCalledWith(
        'listings',
        'listing-1',
      );
    });
  });

  describe('updateListing', () => {
    it('should update a listing in the index', async () => {
      const updates = { price: 200000, title: 'Updated Title' };

      const result = await service.updateListing('listing-1', updates);

      expect(result).toBe(true);
      expect(searchService.updateDocument).toHaveBeenCalledWith(
        'listings',
        'listing-1',
        updates,
      );
    });
  });

  describe('searchListings', () => {
    it('should search with default filters', async () => {
      const documents = createMockSearchDocuments(5);
      searchService.search.mockResolvedValue({
        hits: documents.map((doc, i) => ({
          _id: doc.id,
          _score: 1.0 - i * 0.1,
          _source: doc,
        })),
        total: 5,
        aggregations: {},
      });

      const result = await service.searchListings({});

      expect(result.items).toHaveLength(5);
      expect(result.total).toBe(5);
      expect(result.page).toBe(1);
    });

    it('should apply full-text search query', async () => {
      const filters: ListingSearchFilters = {
        search: 'apartment downtown',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            must: expect.arrayContaining([
              expect.objectContaining({
                multi_match: expect.objectContaining({
                  query: 'apartment downtown',
                }),
              }),
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply property category filter', async () => {
      const filters: ListingSearchFilters = {
        propertyCategory: 'apartments',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { term: { propertyCategory: 'apartments' } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply listing type filter', async () => {
      const filters: ListingSearchFilters = {
        listingType: 'sale',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { term: { listingType: 'sale' } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply price range filter', async () => {
      const filters: ListingSearchFilters = {
        ...createPriceRangeFilter(50000, 200000),
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { range: { price: { gte: 50000, lte: 200000 } } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply city filter', async () => {
      const filters: ListingSearchFilters = {
        city: 'Bakı',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { term: { 'city.keyword': 'Bakı' } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply multiple cities filter', async () => {
      const filters: ListingSearchFilters = {
        cities: ['Bakı', 'Sumqayıt'],
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { terms: { 'city.keyword': ['Bakı', 'Sumqayıt'] } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply room count filter', async () => {
      const filters: ListingSearchFilters = {
        roomCount: 3,
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { term: { roomCount: 3 } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply area range filter', async () => {
      const filters: ListingSearchFilters = {
        minArea: 50,
        maxArea: 150,
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { range: { area: { gte: 50, lte: 150 } } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply geo-distance filter', async () => {
      const filters: ListingSearchFilters = {
        ...createGeoSearchFilter(40.4093, 49.8671, 5),
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              expect.objectContaining({
                geo_distance: expect.objectContaining({
                  distance: '5km',
                  location: { lat: 40.4093, lon: 49.8671 },
                }),
              }),
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply boolean filters', async () => {
      const filters: ListingSearchFilters = {
        hasTitleDeed: true,
        hasMortgage: false,
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            filter: expect.arrayContaining([
              { term: { hasTitleDeed: true } },
              { term: { hasMortgage: false } },
            ]),
          }),
        }),
        expect.any(Object),
      );
    });

    it('should apply pagination', async () => {
      const filters: ListingSearchFilters = {
        page: 3,
        limit: 25,
      };
      searchService.search.mockResolvedValue({ hits: [], total: 100 });

      const result = await service.searchListings(filters);

      expect(result.page).toBe(3);
      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({
          from: 50, // (3-1) * 25
          size: 25,
        }),
      );
    });

    it('should limit maximum page size to 100', async () => {
      const filters: ListingSearchFilters = {
        limit: 500,
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({
          size: 100,
        }),
      );
    });

    it('should sort by price ascending', async () => {
      const filters: ListingSearchFilters = {
        sortBy: 'price',
        sortOrder: 'asc',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({
          sort: expect.arrayContaining([
            { price: { order: 'asc' } },
          ]),
        }),
      );
    });

    it('should boost promoted listings in sort', async () => {
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings({});

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({
          sort: expect.arrayContaining([
            expect.objectContaining({
              _script: expect.objectContaining({
                type: 'number',
                order: 'desc',
              }),
            }),
          ]),
        }),
      );
    });

    it('should return aggregations for faceted search', async () => {
      searchService.search.mockResolvedValue({
        hits: [],
        total: 0,
        aggregations: {
          cities: { buckets: [{ key: 'Bakı', doc_count: 50 }] },
          propertyCategories: { buckets: [{ key: 'apartments', doc_count: 30 }] },
          priceRanges: { buckets: [{ key: '100000-200000', from: 100000, to: 200000, doc_count: 20 }] },
          roomCounts: { buckets: [{ key: 3, doc_count: 15 }] },
        },
      });

      const result = await service.searchListings({});

      expect(result.aggregations).toBeDefined();
      expect(result.aggregations?.cities).toEqual([{ key: 'Bakı', doc_count: 50 }]);
      expect(result.aggregations?.propertyCategories).toEqual([{ key: 'apartments', doc_count: 30 }]);
    });

    it('should apply highlighting for search queries', async () => {
      const filters: ListingSearchFilters = {
        search: 'test query',
      };
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.searchListings(filters);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({
          highlight: expect.objectContaining({
            fields: expect.objectContaining({
              title: expect.any(Object),
              description: expect.any(Object),
            }),
          }),
        }),
      );
    });

    it('should calculate totalPages correctly', async () => {
      searchService.search.mockResolvedValue({ hits: [], total: 95 });

      const result = await service.searchListings({ limit: 20 });

      expect(result.totalPages).toBe(5); // ceil(95/20) = 5
    });
  });

  describe('getAutocompleteSuggestions', () => {
    it('should return autocomplete suggestions', async () => {
      const documents = createMockSearchDocuments(5);
      searchService.search.mockResolvedValue({
        hits: documents.map((doc) => ({
          _id: doc.id,
          _score: 1.0,
          _source: doc,
        })),
        total: 5,
      });

      const result = await service.getAutocompleteSuggestions('apart');

      expect(result.length).toBeGreaterThan(0);
      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          bool: expect.objectContaining({
            must: expect.arrayContaining([
              expect.objectContaining({
                multi_match: expect.objectContaining({
                  query: 'apart',
                  type: 'phrase_prefix',
                }),
              }),
            ]),
          }),
        }),
        expect.objectContaining({ size: 10 }),
      );
    });

    it('should return empty array for short queries', async () => {
      const result = await service.getAutocompleteSuggestions('a');

      expect(result).toEqual([]);
      expect(searchService.search).not.toHaveBeenCalled();
    });

    it('should return empty array for empty query', async () => {
      const result = await service.getAutocompleteSuggestions('');

      expect(result).toEqual([]);
    });

    it('should respect limit parameter', async () => {
      searchService.search.mockResolvedValue({ hits: [], total: 0 });

      await service.getAutocompleteSuggestions('apart', 5);

      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.any(Object),
        expect.objectContaining({ size: 5 }),
      );
    });
  });

  describe('getSimilarListings', () => {
    it('should return similar listings using more_like_this', async () => {
      const documents = createMockSearchDocuments(3);
      searchService.search.mockResolvedValue({
        hits: documents.map((doc) => ({
          _id: doc.id,
          _score: 1.0,
          _source: doc,
        })),
        total: 3,
      });

      const result = await service.getSimilarListings('listing-1');

      expect(result).toHaveLength(3);
      expect(searchService.search).toHaveBeenCalledWith(
        'listings',
        expect.objectContaining({
          more_like_this: expect.objectContaining({
            fields: ['title', 'description', 'city', 'district'],
            like: [{ _index: 'listings', _id: 'listing-1' }],
          }),
        }),
        expect.objectContaining({ size: 6 }),
      );
    });

    it('should exclude the source listing from results', async () => {
      const sourceId = 'listing-1';
      const documents = [
        createMockSearchDocument({ id: sourceId }),
        createMockSearchDocument({ id: 'listing-2' }),
        createMockSearchDocument({ id: 'listing-3' }),
      ];
      searchService.search.mockResolvedValue({
        hits: documents.map((doc) => ({
          _id: doc.id,
          _score: 1.0,
          _source: doc,
        })),
        total: 3,
      });

      const result = await service.getSimilarListings(sourceId);

      expect(result.find((l) => l.id === sourceId)).toBeUndefined();
      expect(result).toHaveLength(2);
    });
  });

  describe('getStats', () => {
    it('should return index statistics', async () => {
      searchService.getIndexStats.mockResolvedValue({
        documentCount: 1500,
        sizeInBytes: 7500000,
      });

      const result = await service.getStats();

      expect(result).toEqual({
        documentCount: 1500,
        sizeInBytes: 7500000,
      });
      expect(searchService.getIndexStats).toHaveBeenCalledWith('listings');
    });

    it('should return null when stats unavailable', async () => {
      searchService.getIndexStats.mockResolvedValue(null);

      const result = await service.getStats();

      expect(result).toBeNull();
    });
  });
});
