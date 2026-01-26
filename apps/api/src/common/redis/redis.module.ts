import { Module, Global, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

export { REDIS_CLIENT } from './redis.constants';

@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');

        const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
        const redisPort = configService.get<number>('REDIS_PORT', 6379);
        const redisPassword = configService.get<string>('REDIS_PASSWORD');
        const redisDb = configService.get<number>('REDIS_DB', 0);

        const client = new Redis({
          host: redisHost,
          port: redisPort,
          password: redisPassword || undefined,
          db: redisDb,
          retryStrategy: (times) => {
            if (times > 10) {
              logger.error('Redis connection failed after 10 retries');
              return null; // Stop retrying
            }
            const delay = Math.min(times * 100, 3000);
            logger.warn(`Redis connection retry #${times} in ${delay}ms`);
            return delay;
          },
          maxRetriesPerRequest: 3,
          enableReadyCheck: true,
          lazyConnect: false,
        });

        client.on('connect', () => {
          logger.log(`Redis connected to ${redisHost}:${redisPort}`);
        });

        client.on('ready', () => {
          logger.log('Redis client ready');
        });

        client.on('error', (error) => {
          logger.error(`Redis error: ${error.message}`);
        });

        client.on('close', () => {
          logger.warn('Redis connection closed');
        });

        return client;
      },
      inject: [ConfigService],
    },
    RedisService,
  ],
  exports: [REDIS_CLIENT, RedisService],
})
export class RedisModule implements OnModuleDestroy {
  private readonly logger = new Logger(RedisModule.name);

  async onModuleDestroy() {
    // Redis client cleanup is handled by the provider
    this.logger.log('Redis module destroyed');
  }
}
