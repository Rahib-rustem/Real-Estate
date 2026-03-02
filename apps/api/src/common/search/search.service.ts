import { Injectable, Inject, Logger, OnModuleInit } from '@nestjs/common';
import { Client } from '@elastic/elasticsearch';
import { ConfigService } from '@nestjs/config';
import { ELASTICSEARCH_CLIENT } from './search.module';

import { getErrorMessage } from '../types/errors.types';
/**
 * Generic Elasticsearch Service
 * Provides low-level Elasticsearch operations
 */
@Injectable()
export class SearchService implements OnModuleInit {
  private readonly logger = new Logger(SearchService.name);
  private isAvailable = false;

  constructor(
    @Inject('ELASTICSEARCH_CLIENT') private readonly esClient: Client,
    private readonly configService: ConfigService,
  ) {}

  async onModuleInit() {
    await this.checkConnection();
  }

  /**
   * Check if Elasticsearch is available
   */
  async checkConnection(): Promise<boolean> {
    try {
      await this.esClient.ping();
      this.isAvailable = true;
      this.logger.log('Elasticsearch is available');
      return true;
    } catch (error) {
      this.isAvailable = false;
      this.logger.warn('Elasticsearch is not available - falling back to database search');
      return false;
    }
  }

  /**
   * Check if search is enabled and available
   */
  isSearchAvailable(): boolean {
    return this.isAvailable && this.configService.get('ELASTICSEARCH_ENABLED', 'true') === 'true';
  }

  /**
   * Create an index with settings and mappings
   */
  async createIndex(
    indexName: string,
    settings: Record<string, unknown>,
    mappings: Record<string, unknown>,
  ): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      const exists = await this.esClient.indices.exists({ index: indexName });

      if (!exists) {
        await this.esClient.indices.create({
          index: indexName,
          body: {
            settings,
            mappings,
          },
        });
        this.logger.log(`Created index: ${indexName}`);
      }

      return true;
    } catch (error: unknown) {
      this.logger.error(`Failed to create index ${indexName}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Delete an index
   */
  async deleteIndex(indexName: string): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      const exists = await this.esClient.indices.exists({ index: indexName });

      if (exists) {
        await this.esClient.indices.delete({ index: indexName });
        this.logger.log(`Deleted index: ${indexName}`);
      }

      return true;
    } catch (error: unknown) {
      this.logger.error(`Failed to delete index ${indexName}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Index a single document
   */
  async indexDocument<T extends object>(
    indexName: string,
    id: string,
    document: T,
  ): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      await this.esClient.index({
        index: indexName,
        id,
        body: document,
        refresh: true,
      });
      return true;
    } catch (error: unknown) {
      this.logger.error(`Failed to index document ${id}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Bulk index multiple documents
   */
  async bulkIndex<T extends object>(
    indexName: string,
    documents: Array<{ id: string; document: T }>,
  ): Promise<{ success: number; failed: number }> {
    if (!this.isAvailable || documents.length === 0) {
      return { success: 0, failed: documents.length };
    }

    try {
      const body = documents.flatMap(({ id, document }) => [
        { index: { _index: indexName, _id: id } },
        document,
      ]);

      const response = await this.esClient.bulk({ body, refresh: true });

      let success = 0;
      let failed = 0;

      if (response.errors) {
        (response.items as Array<{ index?: { error?: unknown } }>).forEach((item) => {
          if (item.index?.error) {
            failed++;
            this.logger.error(`Bulk index error: ${JSON.stringify(item.index.error)}`);
          } else {
            success++;
          }
        });
      } else {
        success = documents.length;
      }

      this.logger.log(`Bulk indexed ${success} documents, ${failed} failed`);
      return { success, failed };
    } catch (error: unknown) {
      this.logger.error(`Bulk index failed: ${getErrorMessage(error)}`);
      return { success: 0, failed: documents.length };
    }
  }

  /**
   * Delete a document from index
   */
  async deleteDocument(indexName: string, id: string): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      await this.esClient.delete({
        index: indexName,
        id,
        refresh: true,
      });
      return true;
    } catch (error: unknown) {
      if ((error as { meta?: { statusCode?: number } })?.meta?.statusCode === 404) {
        return true; // Already deleted
      }
      this.logger.error(`Failed to delete document ${id}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Search documents
   */
  async search<T>(
    indexName: string,
    query: Record<string, unknown>,
    options: {
      from?: number;
      size?: number;
      sort?: Array<Record<string, string | { order?: string }>>;
      aggregations?: Record<string, unknown>;
      highlight?: Record<string, unknown>;
    } = {},
  ): Promise<{
    hits: Array<{ _id: string; _score: number; _source: T; highlight?: Record<string, string[]> }>;
    total: number;
    aggregations?: Record<string, unknown>;
  }> {
    if (!this.isAvailable) {
      return { hits: [], total: 0 };
    }

    try {
      const response = await this.esClient.search({
        index: indexName,
        body: {
          query,
          from: options.from || 0,
          size: options.size || 20,
          ...(options.sort && { sort: options.sort }),
          ...(options.aggregations && { aggs: options.aggregations }),
          ...(options.highlight && { highlight: options.highlight }),
        } as Record<string, unknown>,
      });

      const hits = (response.hits.hits as Array<{ _id: string; _score: number; _source: T; highlight?: Record<string, string[]> }>).map((hit) => ({
        _id: hit._id,
        _score: hit._score,
        _source: hit._source as T,
        highlight: hit.highlight,
      }));

      const total =
        typeof response.hits.total === 'number'
          ? response.hits.total
          : response.hits.total?.value || 0;

      return {
        hits,
        total,
        aggregations: response.aggregations as Record<string, unknown> | undefined,
      };
    } catch (error: unknown) {
      this.logger.error(`Search failed: ${getErrorMessage(error)}`);
      return { hits: [], total: 0 };
    }
  }

  /**
   * Update a document
   */
  async updateDocument<T extends object>(
    indexName: string,
    id: string,
    partialDocument: Partial<T>,
  ): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      await this.esClient.update({
        index: indexName,
        id,
        body: {
          doc: partialDocument,
        },
        refresh: true,
      });
      return true;
    } catch (error: unknown) {
      if ((error as { meta?: { statusCode?: number } })?.meta?.statusCode === 404) {
        // Document doesn't exist, index it instead
        return this.indexDocument(indexName, id, partialDocument as T);
      }
      this.logger.error(`Failed to update document ${id}: ${getErrorMessage(error)}`);
      return false;
    }
  }

  /**
   * Get index stats
   */
  async getIndexStats(indexName: string): Promise<{
    documentCount: number;
    sizeInBytes: number;
  } | null> {
    if (!this.isAvailable) return null;

    try {
      const response = await this.esClient.indices.stats({ index: indexName });
      const stats = response._all.primaries;

      return {
        documentCount: stats?.docs?.count || 0,
        sizeInBytes: stats?.store?.size_in_bytes || 0,
      };
    } catch (error: unknown) {
      this.logger.error(`Failed to get index stats: ${getErrorMessage(error)}`);
      return null;
    }
  }

  /**
   * Refresh index (make recent changes searchable)
   */
  async refreshIndex(indexName: string): Promise<boolean> {
    if (!this.isAvailable) return false;

    try {
      await this.esClient.indices.refresh({ index: indexName });
      return true;
    } catch (error: unknown) {
      this.logger.error(`Failed to refresh index: ${getErrorMessage(error)}`);
      return false;
    }
  }
}
