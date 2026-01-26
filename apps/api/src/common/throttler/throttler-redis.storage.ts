import { Logger } from '@nestjs/common';
import { ThrottlerStorage } from '@nestjs/throttler';
import Redis from 'ioredis';

// ThrottlerStorageRecord interface (matches @nestjs/throttler internal type)
interface ThrottlerStorageRecord {
  totalHits: number;
  timeToExpire: number;
  isBlocked: boolean;
  timeToBlockExpire: number;
}

interface StoredRecord {
  totalHits: number;
  expiresAt: number;
  isBlocked: boolean;
  blockExpiresAt: number;
}

/**
 * Custom Redis storage for @nestjs/throttler v6+
 * Supports distributed rate limiting across multiple server instances
 */
export class ThrottlerStorageRedis implements ThrottlerStorage {
  private readonly logger = new Logger(ThrottlerStorageRedis.name);
  private readonly prefix = 'throttler:';

  constructor(private readonly redis: Redis) {
    this.logger.log('ThrottlerStorageRedis initialized');
  }

  /**
   * Increment hits for a key and return the record
   * @param key - The throttler key
   * @param ttl - Time to live in milliseconds
   * @param limit - The rate limit
   * @param blockDuration - Duration to block if limit exceeded (milliseconds)
   * @param throttlerName - Name of the throttler
   */
  async increment(
    key: string,
    ttl: number,
    limit: number,
    blockDuration: number,
    throttlerName: string,
  ): Promise<ThrottlerStorageRecord> {
    const redisKey = `${this.prefix}${throttlerName}:${key}`;
    const now = Date.now();

    try {
      // Get current record
      const existingData = await this.redis.get(redisKey);
      let record: StoredRecord;

      if (existingData) {
        record = JSON.parse(existingData);

        // Check if blocked
        if (record.isBlocked && record.blockExpiresAt > now) {
          return {
            totalHits: record.totalHits,
            timeToExpire: Math.max(0, record.expiresAt - now),
            isBlocked: true,
            timeToBlockExpire: Math.max(0, record.blockExpiresAt - now),
          };
        }

        // Check if expired
        if (record.expiresAt <= now) {
          // Reset the record
          record = {
            totalHits: 1,
            expiresAt: now + ttl,
            isBlocked: false,
            blockExpiresAt: 0,
          };
        } else {
          // Increment hits
          record.totalHits += 1;

          // Check if limit exceeded
          if (record.totalHits > limit) {
            record.isBlocked = true;
            record.blockExpiresAt = now + blockDuration;
          }
        }
      } else {
        // Create new record
        record = {
          totalHits: 1,
          expiresAt: now + ttl,
          isBlocked: false,
          blockExpiresAt: 0,
        };
      }

      // Calculate TTL for Redis (use the longer of ttl or blockDuration)
      const redisTtl = Math.ceil(
        Math.max(record.expiresAt - now, record.blockExpiresAt - now) / 1000,
      );

      // Store the record
      await this.redis.setex(redisKey, Math.max(redisTtl, 1), JSON.stringify(record));

      return {
        totalHits: record.totalHits,
        timeToExpire: Math.max(0, record.expiresAt - now),
        isBlocked: record.isBlocked,
        timeToBlockExpire: Math.max(0, record.blockExpiresAt - now),
      };
    } catch (error) {
      this.logger.error(`Error incrementing throttle for ${key}:`, error);
      // Return non-blocking defaults on error to not break the application
      return {
        totalHits: 1,
        timeToExpire: ttl,
        isBlocked: false,
        timeToBlockExpire: 0,
      };
    }
  }

  /**
   * Reset/remove a throttle key
   */
  async reset(key: string, throttlerName: string): Promise<void> {
    try {
      const redisKey = `${this.prefix}${throttlerName}:${key}`;
      await this.redis.del(redisKey);
    } catch (error) {
      this.logger.error(`Error resetting throttle for ${key}:`, error);
    }
  }
}
