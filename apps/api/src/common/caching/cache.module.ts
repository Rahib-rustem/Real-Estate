import { Module, Global, Logger } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CacheInterceptor } from './cache.interceptor';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { redisStore } from 'cache-manager-redis-yet';
import type { RedisClientOptions } from 'redis';

const logger = new Logger('CacheModule');

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync<RedisClientOptions>({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
        const redisPort = configService.get<number>('REDIS_PORT', 6379);
        const redisPassword = configService.get<string>('REDIS_PASSWORD');
        const useRedis = configService.get<string>('CACHE_STORE', 'redis') === 'redis';

        // Use Redis for distributed caching (production-ready)
        if (useRedis) {
          try {
            logger.log(`Initializing Redis cache store at ${redisHost}:${redisPort}`);
            const store = await redisStore({
              socket: {
                host: redisHost,
                port: redisPort,
              },
              password: redisPassword || undefined,
              ttl: 300, // 5 minutes default TTL in seconds
            });

            logger.log('Redis cache store initialized successfully');
            return {
              store,
              ttl: 300000, // 5 minutes in milliseconds for NestJS
            };
          } catch (error) {
            logger.error('Failed to initialize Redis cache, falling back to in-memory', error);
            // Fall back to in-memory cache if Redis fails
            return {
              ttl: 300000,
              max: 1000,
            };
          }
        }

        // In-memory cache for development/testing
        logger.log('Using in-memory cache store');
        return {
          ttl: 300000, // 5 minutes default TTL
          max: 1000, // Maximum number of items in cache
        };
      },
    }),
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheInterceptor,
    },
  ],
  exports: [NestCacheModule],
})
export class CacheModule {}
