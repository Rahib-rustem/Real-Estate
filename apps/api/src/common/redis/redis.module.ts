import { Module, Global, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';
import { createIoredisClient } from './redis-connection';
import { DistributedSchedulerLockService } from './distributed-scheduler-lock.service';

export { REDIS_CLIENT } from './redis.constants';

/**
 * Redis Module with High Availability Support
 *
 * Configuration (see `redis-connection.ts`):
 * - REDIS_SENTINELS + REDIS_SENTINEL_MASTER — Sentinel
 * - REDIS_URL — single URL (recommended with Keyv when using Sentinel: point at primary)
 * - REDIS_HOST, REDIS_PORT, REDIS_PASSWORD, REDIS_DB — standalone
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => createIoredisClient(configService),
      inject: [ConfigService],
    },
    RedisService,
    DistributedSchedulerLockService,
  ],
  exports: [REDIS_CLIENT, RedisService, DistributedSchedulerLockService],
})
export class RedisModule implements OnModuleDestroy {
  private readonly logger = new Logger(RedisModule.name);

  async onModuleDestroy() {
    this.logger.log('Redis module destroyed');
  }
}
