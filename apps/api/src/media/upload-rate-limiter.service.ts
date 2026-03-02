import { Injectable, Logger, HttpException, HttpStatus } from '@nestjs/common';
import Redis from 'ioredis';

import { getErrorMessage } from '../common/types/errors.types';
/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  /** Maximum uploads per window */
  maxUploads: number;
  /** Window size in seconds */
  windowSeconds: number;
  /** Maximum total size per window (bytes) */
  maxTotalSize?: number;
  /** Maximum concurrent uploads */
  maxConcurrent?: number;
}

/**
 * Rate limit result
 */
export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  retryAfter?: number;
  reason?: string;
}

/**
 * User tier rate limits
 */
const TIER_LIMITS: Record<string, RateLimitConfig> = {
  free: {
    maxUploads: 5,
    windowSeconds: 3600, // 1 hour
    maxTotalSize: 100 * 1024 * 1024, // 100MB per hour
    maxConcurrent: 1,
  },
  basic: {
    maxUploads: 20,
    windowSeconds: 3600,
    maxTotalSize: 500 * 1024 * 1024, // 500MB per hour
    maxConcurrent: 2,
  },
  premium: {
    maxUploads: 50,
    windowSeconds: 3600,
    maxTotalSize: 2 * 1024 * 1024 * 1024, // 2GB per hour
    maxConcurrent: 5,
  },
  agency: {
    maxUploads: 200,
    windowSeconds: 3600,
    maxTotalSize: 10 * 1024 * 1024 * 1024, // 10GB per hour
    maxConcurrent: 10,
  },
};

/**
 * Global rate limits (per IP)
 */
const IP_LIMITS: RateLimitConfig = {
  maxUploads: 30,
  windowSeconds: 3600,
  maxTotalSize: 1 * 1024 * 1024 * 1024, // 1GB per hour per IP
  maxConcurrent: 3,
};

/**
 * Upload Rate Limiter Service
 *
 * Prevents abuse by limiting:
 * - Number of uploads per time window
 * - Total upload size per time window
 * - Concurrent uploads
 * - Per-user and per-IP limits
 */
@Injectable()
export class UploadRateLimiterService {
  private readonly logger = new Logger(UploadRateLimiterService.name);
  private redis: Redis | null = null;
  private localCache: Map<string, { count: number; size: number; resetAt: number }> = new Map();

  constructor() {
    this.initRedis();
  }

  private async initRedis(): Promise<void> {
    try {
      const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';
      this.redis = new Redis(redisUrl);
      this.logger.log('Rate limiter Redis connection established');
    } catch (error: unknown) {
      this.logger.warn(
        `Redis connection failed: ${getErrorMessage(error)}. Using in-memory fallback.`,
      );
      this.redis = null;
    }
  }

  /**
   * Check if upload is allowed for a user
   */
  async checkUserLimit(
    userId: string,
    fileSize: number,
    userTier: string = 'free',
  ): Promise<RateLimitResult> {
    const config = TIER_LIMITS[userTier] || TIER_LIMITS.free;
    const key = `upload:user:${userId}`;

    return this.checkLimit(key, fileSize, config);
  }

  /**
   * Check if upload is allowed for an IP address
   */
  async checkIpLimit(ipAddress: string, fileSize: number): Promise<RateLimitResult> {
    const key = `upload:ip:${ipAddress}`;
    return this.checkLimit(key, fileSize, IP_LIMITS);
  }

  /**
   * Check concurrent upload limit
   */
  async checkConcurrentLimit(userId: string, userTier: string = 'free'): Promise<RateLimitResult> {
    const config = TIER_LIMITS[userTier] || TIER_LIMITS.free;
    const maxConcurrent = config.maxConcurrent || 1;
    const key = `upload:concurrent:${userId}`;

    try {
      if (this.redis) {
        const current = await this.redis.get(key);
        const count = current ? parseInt(current, 10) : 0;

        if (count >= maxConcurrent) {
          return {
            allowed: false,
            remaining: 0,
            resetAt: new Date(),
            reason: `Maksimum ${maxConcurrent} eyni vaxtda yükləmə icazə verilir`,
          };
        }

        return {
          allowed: true,
          remaining: maxConcurrent - count - 1,
          resetAt: new Date(),
        };
      }

      // Fallback to local cache
      const cached = this.localCache.get(key);
      const count = cached?.count || 0;

      return {
        allowed: count < maxConcurrent,
        remaining: Math.max(0, maxConcurrent - count - 1),
        resetAt: new Date(),
        reason:
          count >= maxConcurrent
            ? `Maksimum ${maxConcurrent} eyni vaxtda yükləmə icazə verilir`
            : undefined,
      };
    } catch (error: unknown) {
      this.logger.error(`Concurrent limit check failed: ${getErrorMessage(error)}`);
      return { allowed: true, remaining: maxConcurrent, resetAt: new Date() };
    }
  }

  /**
   * Increment concurrent upload counter
   */
  async startUpload(userId: string): Promise<void> {
    const key = `upload:concurrent:${userId}`;

    try {
      if (this.redis) {
        await this.redis.incr(key);
        await this.redis.expire(key, 3600); // 1 hour TTL
      } else {
        const cached = this.localCache.get(key);
        this.localCache.set(key, {
          count: (cached?.count || 0) + 1,
          size: cached?.size || 0,
          resetAt: Date.now() + 3600000,
        });
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to start upload tracking: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Decrement concurrent upload counter
   */
  async endUpload(userId: string): Promise<void> {
    const key = `upload:concurrent:${userId}`;

    try {
      if (this.redis) {
        const current = await this.redis.get(key);
        if (current && parseInt(current, 10) > 0) {
          await this.redis.decr(key);
        }
      } else {
        const cached = this.localCache.get(key);
        if (cached && cached.count > 0) {
          this.localCache.set(key, {
            ...cached,
            count: cached.count - 1,
          });
        }
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to end upload tracking: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Record a successful upload
   */
  async recordUpload(
    userId: string,
    ipAddress: string,
    fileSize: number,
    userTier: string = 'free',
  ): Promise<void> {
    const config = TIER_LIMITS[userTier] || TIER_LIMITS.free;

    // Record for user
    await this.incrementCounter(`upload:user:${userId}`, fileSize, config.windowSeconds);

    // Record for IP
    await this.incrementCounter(`upload:ip:${ipAddress}`, fileSize, IP_LIMITS.windowSeconds);
  }

  /**
   * Check combined limits (user + IP + concurrent)
   */
  async checkAllLimits(
    userId: string,
    ipAddress: string,
    fileSize: number,
    userTier: string = 'free',
  ): Promise<RateLimitResult> {
    // Check user limit
    const userResult = await this.checkUserLimit(userId, fileSize, userTier);
    if (!userResult.allowed) {
      return userResult;
    }

    // Check IP limit
    const ipResult = await this.checkIpLimit(ipAddress, fileSize);
    if (!ipResult.allowed) {
      return ipResult;
    }

    // Check concurrent limit
    const concurrentResult = await this.checkConcurrentLimit(userId, userTier);
    if (!concurrentResult.allowed) {
      return concurrentResult;
    }

    // Return the most restrictive remaining count
    return {
      allowed: true,
      remaining: Math.min(userResult.remaining, ipResult.remaining),
      resetAt: userResult.resetAt < ipResult.resetAt ? userResult.resetAt : ipResult.resetAt,
    };
  }

  /**
   * Get rate limit status for a user
   */
  async getUserLimitStatus(
    userId: string,
    userTier: string = 'free',
  ): Promise<{
    uploads: { used: number; limit: number; resetAt: Date };
    size: { used: number; limit: number };
    concurrent: { used: number; limit: number };
  }> {
    const config = TIER_LIMITS[userTier] || TIER_LIMITS.free;
    const key = `upload:user:${userId}`;
    const concurrentKey = `upload:concurrent:${userId}`;

    try {
      if (this.redis) {
        const data = await this.redis.hgetall(key);
        const concurrent = await this.redis.get(concurrentKey);
        const ttl = await this.redis.ttl(key);

        return {
          uploads: {
            used: parseInt(data?.count || '0', 10),
            limit: config.maxUploads,
            resetAt: new Date(Date.now() + (ttl > 0 ? ttl * 1000 : config.windowSeconds * 1000)),
          },
          size: {
            used: parseInt(data?.size || '0', 10),
            limit: config.maxTotalSize || 0,
          },
          concurrent: {
            used: concurrent ? parseInt(concurrent, 10) : 0,
            limit: config.maxConcurrent || 1,
          },
        };
      }

      // Fallback
      const cached = this.localCache.get(key);
      const concurrentCached = this.localCache.get(concurrentKey);

      return {
        uploads: {
          used: cached?.count || 0,
          limit: config.maxUploads,
          resetAt: new Date(cached?.resetAt || Date.now() + config.windowSeconds * 1000),
        },
        size: {
          used: cached?.size || 0,
          limit: config.maxTotalSize || 0,
        },
        concurrent: {
          used: concurrentCached?.count || 0,
          limit: config.maxConcurrent || 1,
        },
      };
    } catch (error: unknown) {
      this.logger.error(`Failed to get limit status: ${getErrorMessage(error)}`);
      return {
        uploads: { used: 0, limit: config.maxUploads, resetAt: new Date() },
        size: { used: 0, limit: config.maxTotalSize || 0 },
        concurrent: { used: 0, limit: config.maxConcurrent || 1 },
      };
    }
  }

  /**
   * Internal: Check rate limit
   */
  private async checkLimit(
    key: string,
    fileSize: number,
    config: RateLimitConfig,
  ): Promise<RateLimitResult> {
    try {
      if (this.redis) {
        return this.checkRedisLimit(key, fileSize, config);
      }
      return this.checkLocalLimit(key, fileSize, config);
    } catch (error: unknown) {
      this.logger.error(`Rate limit check failed: ${getErrorMessage(error)}`);
      // Fail open - allow upload if rate limiting fails
      return { allowed: true, remaining: config.maxUploads, resetAt: new Date() };
    }
  }

  /**
   * Check limit using Redis
   */
  private async checkRedisLimit(
    key: string,
    fileSize: number,
    config: RateLimitConfig,
  ): Promise<RateLimitResult> {
    const data = await this.redis!.hgetall(key);
    const currentCount = parseInt(data?.count || '0', 10);
    const currentSize = parseInt(data?.size || '0', 10);
    const ttl = await this.redis!.ttl(key);

    const resetAt = new Date(Date.now() + (ttl > 0 ? ttl * 1000 : config.windowSeconds * 1000));

    // Check upload count
    if (currentCount >= config.maxUploads) {
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: ttl > 0 ? ttl : config.windowSeconds,
        reason: `Saatda maksimum ${config.maxUploads} yükləmə icazə verilir`,
      };
    }

    // Check total size
    if (config.maxTotalSize && currentSize + fileSize > config.maxTotalSize) {
      return {
        allowed: false,
        remaining: config.maxUploads - currentCount,
        resetAt,
        retryAfter: ttl > 0 ? ttl : config.windowSeconds,
        reason: `Saatda maksimum ${this.formatBytes(config.maxTotalSize)} yükləmə icazə verilir`,
      };
    }

    return {
      allowed: true,
      remaining: config.maxUploads - currentCount - 1,
      resetAt,
    };
  }

  /**
   * Check limit using local cache (fallback)
   */
  private checkLocalLimit(key: string, fileSize: number, config: RateLimitConfig): RateLimitResult {
    const now = Date.now();
    const cached = this.localCache.get(key);

    // Reset if window expired
    if (cached && cached.resetAt < now) {
      this.localCache.delete(key);
    }

    const current = this.localCache.get(key);
    const currentCount = current?.count || 0;
    const currentSize = current?.size || 0;
    const resetAt = new Date(current?.resetAt || now + config.windowSeconds * 1000);

    if (currentCount >= config.maxUploads) {
      return {
        allowed: false,
        remaining: 0,
        resetAt,
        retryAfter: Math.ceil((resetAt.getTime() - now) / 1000),
        reason: `Saatda maksimum ${config.maxUploads} yükləmə icazə verilir`,
      };
    }

    if (config.maxTotalSize && currentSize + fileSize > config.maxTotalSize) {
      return {
        allowed: false,
        remaining: config.maxUploads - currentCount,
        resetAt,
        retryAfter: Math.ceil((resetAt.getTime() - now) / 1000),
        reason: `Saatda maksimum ${this.formatBytes(config.maxTotalSize)} yükləmə icazə verilir`,
      };
    }

    return {
      allowed: true,
      remaining: config.maxUploads - currentCount - 1,
      resetAt,
    };
  }

  /**
   * Increment counter
   */
  private async incrementCounter(
    key: string,
    fileSize: number,
    windowSeconds: number,
  ): Promise<void> {
    try {
      if (this.redis) {
        const exists = await this.redis.exists(key);
        await this.redis.hincrby(key, 'count', 1);
        await this.redis.hincrby(key, 'size', fileSize);
        if (!exists) {
          await this.redis.expire(key, windowSeconds);
        }
      } else {
        const now = Date.now();
        const cached = this.localCache.get(key);

        if (cached && cached.resetAt > now) {
          this.localCache.set(key, {
            count: cached.count + 1,
            size: cached.size + fileSize,
            resetAt: cached.resetAt,
          });
        } else {
          this.localCache.set(key, {
            count: 1,
            size: fileSize,
            resetAt: now + windowSeconds * 1000,
          });
        }
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to increment counter: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Helper: Format bytes
   */
  private formatBytes(bytes: number): string {
    const units = ['B', 'KB', 'MB', 'GB'];
    let unitIndex = 0;
    let size = bytes;

    while (size >= 1024 && unitIndex < units.length - 1) {
      size /= 1024;
      unitIndex++;
    }

    return `${size.toFixed(0)} ${units[unitIndex]}`;
  }
}

/**
 * Rate limit guard decorator
 */
export function RateLimited() {
  return function (
    target: object,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const originalMethod = descriptor.value;

    descriptor.value = async function (
      this: { uploadRateLimiter?: UploadRateLimiterService },
      ...args: unknown[]
    ) {
      const rateLimiter = this.uploadRateLimiter;

      if (!rateLimiter) {
        return originalMethod.apply(this, args);
      }

      // Extract user ID and IP from request (assuming first arg is request object)
      const request = args[0] as { user?: { id?: string; tier?: string }; ip?: string; connection?: { remoteAddress?: string }; body?: { fileSize?: number }; headers?: Record<string, unknown> };
      const userId = request?.user?.id || 'anonymous';
      const ipAddress = request?.ip || request?.connection?.remoteAddress || '0.0.0.0';
      const fileSize = request?.body?.fileSize || (request?.headers?.['content-length'] as number) || 0;
      const userTier = (request?.user?.tier as string) || 'free';

      const result = await rateLimiter.checkAllLimits(userId, ipAddress, fileSize, userTier);

      if (!result.allowed) {
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            message: result.reason || 'Yükləmə limiti aşıldı',
            retryAfter: result.retryAfter,
            resetAt: result.resetAt,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}
