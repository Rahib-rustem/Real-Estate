import { Module, Global, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Client } from '@elastic/elasticsearch';
import { Listing } from '@apartments/database';
import { SearchService } from './search.service';
import { ListingSearchService } from './listing-search.service';
import { ListingSyncService } from './listing-sync.service';

export const ELASTICSEARCH_CLIENT = 'ELASTICSEARCH_CLIENT';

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
      provide: ELASTICSEARCH_CLIENT,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('ElasticsearchModule');

        const esNode = configService.get<string>('ELASTICSEARCH_NODE', 'http://localhost:9200');
        const esUsername = configService.get<string>('ELASTICSEARCH_USERNAME');
        const esPassword = configService.get<string>('ELASTICSEARCH_PASSWORD');

        const clientConfig: any = {
          node: esNode,
          maxRetries: 3,
          requestTimeout: 30000,
          sniffOnStart: false,
        };

        // Add auth if credentials provided
        if (esUsername && esPassword) {
          clientConfig.auth = {
            username: esUsername,
            password: esPassword,
          };
        }

        const client = new Client(clientConfig);

        // Test connection
        client.ping()
          .then(() => {
            logger.log(`Elasticsearch connected to ${esNode}`);
          })
          .catch((err) => {
            logger.warn(`Elasticsearch connection failed: ${err.message}. Search features will be disabled.`);
          });

        return client;
      },
      inject: [ConfigService],
    },
    SearchService,
    ListingSearchService,
    ListingSyncService,
  ],
  exports: [ELASTICSEARCH_CLIENT, SearchService, ListingSearchService, ListingSyncService],
})
export class SearchModule {}
