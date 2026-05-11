import { Module, Global, Logger } from '@nestjs/common';
import { CacheModule as NestCacheModule } from '@nestjs/cache-manager';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CacheInterceptor } from './cache.interceptor';
import { CacheInvalidationService } from './cache-invalidation.service';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Keyv from 'keyv';
import KeyvRedis from '@keyv/redis';
import { getRedisUrlForKeyv } from '../redis/redis-connection';

const logger = new Logger('CacheModule');

@Global()
@Module({
  imports: [
    NestCacheModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService): Promise<any> => {
        const useRedis = configService.get<string>('CACHE_STORE', 'redis') === 'redis';
        const ttl = 300_000; // 5 minutes in ms

        if (useRedis) {
          try {
            const redisUrl = getRedisUrlForKeyv(configService);
            const keyvRedis = new KeyvRedis(redisUrl);
            const keyvStore = new Keyv({ store: keyvRedis, namespace: 'cache' });

            logger.log(`Redis cache store initialized (${redisUrl.replace(/:[^:@]+@/, ':****@')})`);
            return { stores: [keyvStore], ttl };
          } catch (error) {
            logger.error('Failed to initialize Redis cache, falling back to in-memory', error);
            return { ttl };
          }
        }

        logger.log('Using in-memory cache store');
        return { ttl };
      },
    }),
  ],
  providers: [
    {
      provide: APP_INTERCEPTOR,
      useClass: CacheInterceptor,
    },
    CacheInvalidationService,
  ],
  exports: [NestCacheModule, CacheInvalidationService],
})
export class CacheModule {}
