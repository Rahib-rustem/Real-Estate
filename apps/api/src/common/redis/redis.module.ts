import { Module, Global, OnModuleDestroy, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import Redis, { Cluster } from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

export { REDIS_CLIENT } from './redis.constants';

/**
 * Redis Module with High Availability Support
 * 
 * Supports:
 * - Single Redis instance (development)
 * - Redis Sentinel (production HA with automatic failover)
 * - Redis Cluster (future support)
 * 
 * Configuration:
 * - REDIS_SENTINELS: Comma-separated list of sentinel hosts (e.g., "host1:26379,host2:26379,host3:26379")
 * - REDIS_SENTINEL_MASTER: Master name for Sentinel mode (default: "mymaster")
 * - REDIS_HOST: Single Redis host (fallback if Sentinel not configured)
 * - REDIS_PORT: Single Redis port (fallback if Sentinel not configured)
 * - REDIS_PASSWORD: Redis password
 * - REDIS_DB: Database number (default: 0)
 */
@Global()
@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: (configService: ConfigService) => {
        const logger = new Logger('RedisModule');
        const isProduction = configService.get('NODE_ENV') === 'production';

        // Check if Redis Sentinel is configured
        const sentinelsConfig = configService.get<string>('REDIS_SENTINELS');
        const sentinelMaster = configService.get<string>('REDIS_SENTINEL_MASTER', 'mymaster');

        let client: Redis | Cluster;

        if (sentinelsConfig && sentinelsConfig.trim()) {
          // Redis Sentinel mode (High Availability)
          logger.log('🔴 Initializing Redis in Sentinel mode (High Availability)');
          
          const sentinels = sentinelsConfig.split(',').map(sentinel => {
            const [host, port = '26379'] = sentinel.trim().split(':');
            return { host, port: parseInt(port, 10) };
          });

          const redisPassword = configService.get<string>('REDIS_PASSWORD');
          const redisDb = configService.get<number>('REDIS_DB', 0);

          logger.log(`📡 Connecting to ${sentinels.length} Redis Sentinel(s) for master: ${sentinelMaster}`);
          sentinels.forEach((sentinel, index) => {
            logger.log(`   Sentinel ${index + 1}: ${sentinel.host}:${sentinel.port}`);
          });

          client = new Redis({
            sentinels,
            name: sentinelMaster,
            password: redisPassword || undefined,
            db: redisDb,
            retryStrategy: (times) => {
              if (times > 10) {
                logger.error('Redis Sentinel connection failed after 10 retries');
                return null;
              }
              const delay = Math.min(times * 100, 3000);
              logger.warn(`Redis Sentinel retry #${times} in ${delay}ms`);
              return delay;
            },
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: false,
            enableOfflineQueue: false, // Don't queue commands when disconnected
            connectTimeout: 10000, // 10 seconds
            commandTimeout: 5000, // 5 seconds
          });

          // Sentinel-specific event handlers
          client.on('+sentinel', (message) => {
            logger.debug(`Redis Sentinel: ${message}`);
          });

          client.on('+switch-master', (message) => {
            logger.warn(`Redis Sentinel: Master switched - ${message}`);
          });

          client.on('+sentinel', (message) => {
            logger.debug(`Redis Sentinel: ${message}`);
          });
        } else {
          // Single Redis instance mode (development/fallback)
          const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
          const redisPort = configService.get<number>('REDIS_PORT', 6379);
          const redisPassword = configService.get<string>('REDIS_PASSWORD');
          const redisDb = configService.get<number>('REDIS_DB', 0);

          if (isProduction) {
            logger.warn('⚠️  WARNING: Using single Redis instance in production. Consider using Redis Sentinel for high availability.');
          } else {
            logger.log(`🔴 Initializing Redis in single instance mode: ${redisHost}:${redisPort}`);
          }

          client = new Redis({
            host: redisHost,
            port: redisPort,
            password: redisPassword || undefined,
            db: redisDb,
            retryStrategy: (times) => {
              if (times > 10) {
                logger.error('Redis connection failed after 10 retries');
                return null;
              }
              const delay = Math.min(times * 100, 3000);
              logger.warn(`Redis connection retry #${times} in ${delay}ms`);
              return delay;
            },
            maxRetriesPerRequest: 3,
            enableReadyCheck: true,
            lazyConnect: false,
          });
        }

        // Common event handlers
        client.on('connect', () => {
          logger.log('✅ Redis connection established');
        });

        client.on('ready', () => {
          logger.log('✅ Redis client ready');
        });

        client.on('error', (error) => {
          logger.error(`❌ Redis error: ${error.message}`);
          if (error.stack) {
            logger.error(`Redis error stack: ${error.stack}`);
          }
        });

        client.on('close', () => {
          logger.warn('⚠️  Redis connection closed');
        });

        client.on('reconnecting', (delay: number) => {
          logger.warn(`🔄 Redis reconnecting in ${delay}ms`);
        });

        client.on('end', () => {
          logger.warn('🔚 Redis connection ended');
        });

        // Health check on startup
        client.ping()
          .then(() => {
            logger.log('✅ Redis health check passed');
          })
          .catch((error) => {
            logger.error(`❌ Redis health check failed: ${error.message}`);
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
