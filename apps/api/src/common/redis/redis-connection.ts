/**
 * Single contract for Redis connectivity across BullMQ, ioredis, and Keyv cache.
 *
 * Priority:
 * 1. REDIS_SENTINELS + REDIS_SENTINEL_MASTER — Sentinel (HA)
 * 2. REDIS_URL — standard redis URL (TLS supported by ioredis URL form)
 * 3. REDIS_HOST + REDIS_PORT (+ password, db)
 *
 * Cache (Keyv): prefer REDIS_URL when using Sentinel, since @keyv/redis speaks one endpoint.
 */

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis, { RedisOptions } from 'ioredis';

const logger = new Logger('RedisConnection');

/** Connection passed to BullMQ `connection` option (string URL or ioredis options). */
export type BullRootConnection = string | RedisOptions;

export function redisUrlFromParts(
  host: string,
  port: number,
  password?: string,
  db = 0,
): string {
  const auth = password ? `:${encodeURIComponent(password)}@` : '';
  return `redis://${auth}${host}:${port}/${db}`;
}

/** Apply /db path for non-zero DB indexes on redis:// URLs. */
export function withRedisDb(url: string, db: number): string {
  if (db === 0) return url;
  try {
    const u = new URL(url);
    u.pathname = `/${db}`;
    return u.toString();
  } catch {
    return url;
  }
}

/** Keyv / cache — single redis: URL aligned with same env as ioredis. */
export function getRedisUrlForKeyv(configService: ConfigService): string {
  const sentinelsConfig = configService.get<string>('REDIS_SENTINELS');
  const explicitUrl = configService.get<string>('REDIS_URL')?.trim();

  if (sentinelsConfig?.trim() && !explicitUrl) {
    logger.warn(
      'REDIS_SENTINELS is set without REDIS_URL. Keyv cache should use REDIS_URL pointing at the Redis primary (or a proxy). Falling back to REDIS_HOST/REDIS_PORT.',
    );
  }

  if (explicitUrl) {
    const db = configService.get<number>('REDIS_DB', 0);
    return withRedisDb(explicitUrl, db);
  }

  return redisUrlFromParts(
    configService.get<string>('REDIS_HOST', 'localhost'),
    configService.get<number>('REDIS_PORT', 6379),
    configService.get<string>('REDIS_PASSWORD'),
    configService.get<number>('REDIS_DB', 0),
  );
}

/** BullMQ root connection — matches ioredis/Sentinel/URL semantics. */
export function getBullRootConnection(configService: ConfigService): BullRootConnection {
  const sentinelsConfig = configService.get<string>('REDIS_SENTINELS');
  if (sentinelsConfig?.trim()) {
    const sentinelMaster = configService.get<string>('REDIS_SENTINEL_MASTER', 'mymaster');
    const sentinels = sentinelsConfig.split(',').map((s) => {
      const [host, port = '26379'] = s.trim().split(':');
      return { host, port: parseInt(port, 10) };
    });
    return {
      sentinels,
      name: sentinelMaster,
      password: configService.get<string>('REDIS_PASSWORD') || undefined,
      db: configService.get<number>('REDIS_DB', 0),
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
    };
  }

  const url = configService.get<string>('REDIS_URL')?.trim();
  if (url) {
    const db = configService.get<number>('REDIS_DB', 0);
    return withRedisDb(url, db);
  }

  return {
    host: configService.get<string>('REDIS_HOST', 'localhost'),
    port: configService.get<number>('REDIS_PORT', 6379),
    password: configService.get<string>('REDIS_PASSWORD') || undefined,
    db: configService.get<number>('REDIS_DB', 0),
    maxRetriesPerRequest: null,
    enableReadyCheck: false,
  };
}

/**
 * Create the shared ioredis client (Sentinel, URL, or TCP). Used by RedisModule and health checks.
 */
export function createIoredisClient(configService: ConfigService): Redis {
  const isProduction = configService.get('NODE_ENV') === 'production';
  const sentinelsConfig = configService.get<string>('REDIS_SENTINELS');
  const sentinelMaster = configService.get<string>('REDIS_SENTINEL_MASTER', 'mymaster');

  let client: Redis;

  if (sentinelsConfig?.trim()) {
    logger.log('🔴 Initializing Redis in Sentinel mode (High Availability)');
    const sentinels = sentinelsConfig.split(',').map((sentinel) => {
      const [host, port = '26379'] = sentinel.trim().split(':');
      return { host, port: parseInt(port, 10) };
    });
    const redisPassword = configService.get<string>('REDIS_PASSWORD');
    const redisDb = configService.get<number>('REDIS_DB', 0);
    logger.log(
      `📡 Connecting to ${sentinels.length} Redis Sentinel(s) for master: ${sentinelMaster}`,
    );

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
      enableOfflineQueue: false,
      connectTimeout: 10000,
      commandTimeout: 5000,
    });

    client.on('+sentinel', (message) => logger.debug(`Redis Sentinel: ${message}`));
    client.on('+switch-master', (message) =>
      logger.warn(`Redis Sentinel: Master switched - ${message}`),
    );
  } else {
    const redisUrlRaw = configService.get<string>('REDIS_URL')?.trim();
    if (redisUrlRaw) {
      logger.log('🔴 Initializing Redis from REDIS_URL');
      const redisUrl = withRedisDb(
        redisUrlRaw,
        configService.get<number>('REDIS_DB', 0),
      );
      client = new Redis(redisUrl, {
        retryStrategy: (times) => {
          if (times > 10) {
            logger.error('Redis connection failed after 10 retries');
            return null;
          }
          return Math.min(times * 100, 3000);
        },
        maxRetriesPerRequest: 3,
        enableReadyCheck: true,
        lazyConnect: false,
      });
    } else {
      const redisHost = configService.get<string>('REDIS_HOST', 'localhost');
      const redisPort = configService.get<number>('REDIS_PORT', 6379);
      const redisPassword = configService.get<string>('REDIS_PASSWORD');
      const redisDb = configService.get<number>('REDIS_DB', 0);

      if (isProduction) {
        logger.warn(
          '⚠️  WARNING: Using single Redis instance in production. Consider Redis Sentinel or REDIS_URL.',
        );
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
  }

  client.on('connect', () => logger.log('✅ Redis connection established'));
  client.on('ready', () => logger.log('✅ Redis client ready'));
  client.on('error', (error) => {
    logger.error(`❌ Redis error: ${error.message}`);
    if (error.stack) logger.error(`Redis error stack: ${error.stack}`);
  });
  client.on('close', () => logger.warn('⚠️  Redis connection closed'));
  client.on('reconnecting', (delay: number) =>
    logger.warn(`🔄 Redis reconnecting in ${delay}ms`),
  );
  client.on('end', () => logger.warn('🔚 Redis connection ended'));

  client.ping().then(
    () => logger.log('✅ Redis health check passed'),
    (error: Error) => logger.error(`❌ Redis health check failed: ${error.message}`),
  );

  return client;
}
