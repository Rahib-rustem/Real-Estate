import { Module, Global, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Client } from '@elastic/elasticsearch';
import { Listing } from '@apartments/database';
import { SearchService } from './search.service';
import { ListingSearchService } from './listing-search.service';
import { ListingSyncService } from './listing-sync.service';

import { getErrorMessage } from '../types/errors.types';
export const ELASTICSEARCH_CLIENT = 'ELASTICSEARCH_CLIENT';

/**
 * Helper function to create Elasticsearch client with proper error handling
 * This function never throws - it always returns a Client instance
 */
function createElasticsearchClient(
  node: string,
  username?: string,
  password?: string,
  logger?: Logger,
  fallbackHost: string = 'localhost',
  fallbackPort: string = '9200',
): Client {
  try {
    const clientConfig: { node: string; maxRetries: number; requestTimeout: number; sniffOnStart: boolean; auth?: { username: string; password: string } } = {
      node,
      maxRetries: 3,
      requestTimeout: 30000,
      sniffOnStart: false,
    };

    // Add auth if credentials provided
    if (username && password) {
      clientConfig.auth = {
        username,
        password,
      };
    }

    const client = new Client(clientConfig);

    // Test connection asynchronously (don't block module initialization)
    if (logger) {
      client
        .ping()
        .then(() => {
          logger.log(`Elasticsearch connected to ${node}`);
        })
        .catch((err) => {
          logger.warn(
            `Elasticsearch connection failed: ${getErrorMessage(err)}. Search features will be disabled.`,
          );
        });
    }

    return client;
  } catch (error: unknown) {
    // If Client constructor throws, create a minimal client
    if (logger) {
      logger.error(
        `Error creating Elasticsearch client: ${getErrorMessage(error)}. Using minimal client.`,
      );
    }
    // Return minimal client - this should never throw
    return new Client({ node: `http://${fallbackHost}:${fallbackPort}` });
  }
}

/**
 * Search Module - Elasticsearch integration for scalable full-text search
 *
 * Features:
 * - Full-text search with relevance scoring
 * - Fuzzy matching for typo tolerance
 * - Aggregations for faceted search
 * - Geo-distance queries for location-based search
 * - Automatic index management
 */
@Global()
@Module({
  imports: [ConfigModule, TypeOrmModule.forFeature([Listing])],
  providers: [
    {
      provide: 'ELASTICSEARCH_CLIENT',
      useFactory: (configService: ConfigService): Client => {
        const logger = new Logger('ElasticsearchModule');

        try {
          // Get configuration with safe defaults
          const esHost = configService.get<string>('ELASTICSEARCH_HOST') || 'localhost';
          const esPort = configService.get<string>('ELASTICSEARCH_PORT') || '9200';
          const esNode =
            configService.get<string>('ELASTICSEARCH_NODE') || `http://${esHost}:${esPort}`;
          const esUsername = configService.get<string>('ELASTICSEARCH_USERNAME');
          const esPassword = configService.get<string>('ELASTICSEARCH_PASSWORD');

          // Validate and normalize node URL
          const normalizedNode =
            esNode.startsWith('http://') || esNode.startsWith('https://')
              ? esNode
              : `http://${esHost}:${esPort}`;

          // Create the client using helper function
          const client = createElasticsearchClient(
            normalizedNode,
            esUsername,
            esPassword,
            logger,
            esHost,
            esPort,
          );

          // Test connection asynchronously (don't block)
          client
            .ping()
            .then(() => {
              logger.log(`Elasticsearch connected to ${normalizedNode}`);
            })
            .catch((err) => {
              logger.warn(
                `Elasticsearch connection test failed: ${getErrorMessage(err)}. Search features will be disabled.`,
              );
            });

          // Always return a client instance
          return client;
        } catch (error: unknown) {
          // If anything fails, create a minimal fallback client
          logger.error(
            `Error initializing Elasticsearch client: ${getErrorMessage(error) || 'Unknown error'}. Using fallback.`,
          );

          try {
            const esHostFallback = configService.get<string>('ELASTICSEARCH_HOST') || 'localhost';
            const esPortFallback = configService.get<string>('ELASTICSEARCH_PORT') || '9200';
            const fallbackClient = createElasticsearchClient(
              `http://${esHostFallback}:${esPortFallback}`,
              undefined,
              undefined,
              logger,
              esHostFallback,
              esPortFallback,
            );
            logger.warn('Using fallback Elasticsearch client. Search features will be disabled.');
            return fallbackClient;
          } catch (fallbackError: unknown) {
            // Last resort - create absolute minimal client
            logger.error(
              `Critical: Even fallback client creation failed: ${getErrorMessage(fallbackError)}`,
            );
            // This should never fail, but if it does, we're in trouble
            // Return a client with just the node - this is the absolute minimum
            return new Client({
              node:
                process.env.ELASTICSEARCH_NODE ||
                `http://${process.env.ELASTICSEARCH_HOST || 'localhost'}:${process.env.ELASTICSEARCH_PORT || '9200'}`,
            });
          }
        }
      },
      inject: [ConfigService],
    },
    SearchService,
    ListingSearchService,
    ListingSyncService,
  ],
  exports: ['ELASTICSEARCH_CLIENT', SearchService, ListingSearchService, ListingSyncService],
})
export class SearchModule {}
