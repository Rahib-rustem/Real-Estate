import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SearchService } from './search.service';
import { ELASTICSEARCH_CLIENT } from './search.module';
import {
  createMockElasticsearchClient,
  createMockSearchResponse,
  createMockBulkResponse,
  createMockSearchDocuments,
} from '../../../test/factories/search.factory';
import { mockConfigService } from '../../../test/utils/test-utils';

describe('SearchService', () => {
  let service: SearchService;
  let esClient: ReturnType<typeof createMockElasticsearchClient>;

  beforeEach(async () => {
    esClient = createMockElasticsearchClient();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SearchService,
        { provide: ELASTICSEARCH_CLIENT, useValue: esClient },
        { provide: ConfigService, useValue: mockConfigService },
      ],
    }).compile();

    service = module.get<SearchService>(SearchService);
    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('checkConnection', () => {
    it('should return true when Elasticsearch is available', async () => {
      esClient.ping.mockResolvedValue(true);

      const result = await service.checkConnection();

      expect(result).toBe(true);
      expect(esClient.ping).toHaveBeenCalled();
    });

    it('should return false when Elasticsearch is unavailable', async () => {
      esClient.ping.mockRejectedValue(new Error('Connection refused'));

      const result = await service.checkConnection();

      expect(result).toBe(false);
    });

    it('should update internal availability state', async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();

      expect(service.isSearchAvailable()).toBe(true);
    });
  });

  describe('isSearchAvailable', () => {
    it('should return true when connected and enabled', async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();

      expect(service.isSearchAvailable()).toBe(true);
    });

    it('should return false when not connected', () => {
      // Default state before connection check
      expect(service.isSearchAvailable()).toBe(false);
    });
  });

  describe('createIndex', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should create index when it does not exist', async () => {
      esClient.indices.exists.mockResolvedValue(false);
      esClient.indices.create.mockResolvedValue({ acknowledged: true });

      const result = await service.createIndex('test-index', {}, {});

      expect(result).toBe(true);
      expect(esClient.indices.create).toHaveBeenCalledWith({
        index: 'test-index',
        body: { settings: {}, mappings: {} },
      });
    });

    it('should skip creation when index already exists', async () => {
      esClient.indices.exists.mockResolvedValue(true);

      const result = await service.createIndex('test-index', {}, {});

      expect(result).toBe(true);
      expect(esClient.indices.create).not.toHaveBeenCalled();
    });

    it('should return false on creation error', async () => {
      esClient.indices.exists.mockResolvedValue(false);
      esClient.indices.create.mockRejectedValue(new Error('Creation failed'));

      const result = await service.createIndex('test-index', {}, {});

      expect(result).toBe(false);
    });

    it('should return false when Elasticsearch is unavailable', async () => {
      esClient.ping.mockRejectedValue(new Error('Unavailable'));
      await service.checkConnection();

      const result = await service.createIndex('test-index', {}, {});

      expect(result).toBe(false);
    });
  });

  describe('deleteIndex', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should delete index when it exists', async () => {
      esClient.indices.exists.mockResolvedValue(true);
      esClient.indices.delete.mockResolvedValue({ acknowledged: true });

      const result = await service.deleteIndex('test-index');

      expect(result).toBe(true);
      expect(esClient.indices.delete).toHaveBeenCalledWith({ index: 'test-index' });
    });

    it('should return true when index does not exist', async () => {
      esClient.indices.exists.mockResolvedValue(false);

      const result = await service.deleteIndex('test-index');

      expect(result).toBe(true);
      expect(esClient.indices.delete).not.toHaveBeenCalled();
    });
  });

  describe('indexDocument', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should index a document successfully', async () => {
      esClient.index.mockResolvedValue({ result: 'created' });
      const document = { title: 'Test', price: 100 };

      const result = await service.indexDocument('test-index', 'doc-1', document);

      expect(result).toBe(true);
      expect(esClient.index).toHaveBeenCalledWith({
        index: 'test-index',
        id: 'doc-1',
        body: document,
        refresh: true,
      });
    });

    it('should return false on indexing error', async () => {
      esClient.index.mockRejectedValue(new Error('Indexing failed'));

      const result = await service.indexDocument('test-index', 'doc-1', {});

      expect(result).toBe(false);
    });
  });

  describe('bulkIndex', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should bulk index documents successfully', async () => {
      const documents = [
        { id: '1', document: { title: 'Doc 1' } },
        { id: '2', document: { title: 'Doc 2' } },
      ];
      esClient.bulk.mockResolvedValue(createMockBulkResponse(2, 0));

      const result = await service.bulkIndex('test-index', documents);

      expect(result.success).toBe(2);
      expect(result.failed).toBe(0);
    });

    it('should handle partial failures', async () => {
      const documents = [
        { id: '1', document: { title: 'Doc 1' } },
        { id: '2', document: { title: 'Doc 2' } },
        { id: '3', document: { title: 'Doc 3' } },
      ];
      esClient.bulk.mockResolvedValue(createMockBulkResponse(2, 1));

      const result = await service.bulkIndex('test-index', documents);

      expect(result.success).toBe(2);
      expect(result.failed).toBe(1);
    });

    it('should return all failed on bulk error', async () => {
      const documents = [
        { id: '1', document: { title: 'Doc 1' } },
      ];
      esClient.bulk.mockRejectedValue(new Error('Bulk failed'));

      const result = await service.bulkIndex('test-index', documents);

      expect(result.success).toBe(0);
      expect(result.failed).toBe(1);
    });

    it('should handle empty documents array', async () => {
      const result = await service.bulkIndex('test-index', []);

      expect(result.success).toBe(0);
      expect(result.failed).toBe(0);
      expect(esClient.bulk).not.toHaveBeenCalled();
    });
  });

  describe('deleteDocument', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should delete a document successfully', async () => {
      esClient.delete.mockResolvedValue({ result: 'deleted' });

      const result = await service.deleteDocument('test-index', 'doc-1');

      expect(result).toBe(true);
      expect(esClient.delete).toHaveBeenCalledWith({
        index: 'test-index',
        id: 'doc-1',
        refresh: true,
      });
    });

    it('should return true for already deleted document (404)', async () => {
      esClient.delete.mockRejectedValue({ meta: { statusCode: 404 } });

      const result = await service.deleteDocument('test-index', 'doc-1');

      expect(result).toBe(true);
    });

    it('should return false on other errors', async () => {
      esClient.delete.mockRejectedValue(new Error('Delete failed'));

      const result = await service.deleteDocument('test-index', 'doc-1');

      expect(result).toBe(false);
    });
  });

  describe('search', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should search documents with query', async () => {
      const documents = createMockSearchDocuments(5);
      esClient.search.mockResolvedValue(createMockSearchResponse(documents));

      const result = await service.search('test-index', { match_all: {} });

      expect(result.hits).toHaveLength(5);
      expect(result.total).toBe(5);
    });

    it('should apply pagination options', async () => {
      esClient.search.mockResolvedValue(createMockSearchResponse([]));

      await service.search('test-index', { match_all: {} }, { from: 10, size: 20 });

      expect(esClient.search).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            from: 10,
            size: 20,
          }),
        }),
      );
    });

    it('should apply sorting options', async () => {
      esClient.search.mockResolvedValue(createMockSearchResponse([]));
      const sort = [{ price: { order: 'asc' } }];

      await service.search('test-index', { match_all: {} }, { sort });

      expect(esClient.search).toHaveBeenCalledWith(
        expect.objectContaining({
          body: expect.objectContaining({
            sort,
          }),
        }),
      );
    });

    it('should return aggregations when requested', async () => {
      const response = createMockSearchResponse([]);
      esClient.search.mockResolvedValue(response);

      const result = await service.search(
        'test-index',
        { match_all: {} },
        { aggregations: { cities: { terms: { field: 'city' } } } },
      );

      expect(result.aggregations).toBeDefined();
    });

    it('should return empty results on error', async () => {
      esClient.search.mockRejectedValue(new Error('Search failed'));

      const result = await service.search('test-index', { match_all: {} });

      expect(result.hits).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should return empty results when unavailable', async () => {
      esClient.ping.mockRejectedValue(new Error('Unavailable'));
      await service.checkConnection();

      const result = await service.search('test-index', { match_all: {} });

      expect(result.hits).toHaveLength(0);
      expect(result.total).toBe(0);
    });
  });

  describe('updateDocument', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should update a document successfully', async () => {
      esClient.update.mockResolvedValue({ result: 'updated' });

      const result = await service.updateDocument('test-index', 'doc-1', { title: 'Updated' });

      expect(result).toBe(true);
      expect(esClient.update).toHaveBeenCalledWith({
        index: 'test-index',
        id: 'doc-1',
        body: { doc: { title: 'Updated' } },
        refresh: true,
      });
    });

    it('should index document when not found (upsert behavior)', async () => {
      esClient.update.mockRejectedValue({ meta: { statusCode: 404 } });
      esClient.index.mockResolvedValue({ result: 'created' });

      const result = await service.updateDocument('test-index', 'doc-1', { title: 'New' });

      expect(result).toBe(true);
      expect(esClient.index).toHaveBeenCalled();
    });
  });

  describe('getIndexStats', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should return index statistics', async () => {
      esClient.indices.stats.mockResolvedValue({
        _all: {
          primaries: {
            docs: { count: 1000 },
            store: { size_in_bytes: 5000000 },
          },
        },
      });

      const result = await service.getIndexStats('test-index');

      expect(result).toEqual({
        documentCount: 1000,
        sizeInBytes: 5000000,
      });
    });

    it('should return null on error', async () => {
      esClient.indices.stats.mockRejectedValue(new Error('Stats failed'));

      const result = await service.getIndexStats('test-index');

      expect(result).toBeNull();
    });
  });

  describe('refreshIndex', () => {
    beforeEach(async () => {
      esClient.ping.mockResolvedValue(true);
      await service.checkConnection();
    });

    it('should refresh index successfully', async () => {
      esClient.indices.refresh.mockResolvedValue({ _shards: { successful: 1 } });

      const result = await service.refreshIndex('test-index');

      expect(result).toBe(true);
      expect(esClient.indices.refresh).toHaveBeenCalledWith({ index: 'test-index' });
    });

    it('should return false on refresh error', async () => {
      esClient.indices.refresh.mockRejectedValue(new Error('Refresh failed'));

      const result = await service.refreshIndex('test-index');

      expect(result).toBe(false);
    });
  });
});
