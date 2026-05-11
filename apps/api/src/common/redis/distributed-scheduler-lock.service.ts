import { Inject, Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { REDIS_CLIENT } from './redis.constants';

/**
 * Redis SET NX EX lock so only one API replica runs a scheduled task segment.
 */
@Injectable()
export class DistributedSchedulerLockService {
  private readonly logger = new Logger(DistributedSchedulerLockService.name);

  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  private key(resource: string): string {
    return `lock:scheduler:${resource}`;
  }

  /**
   * Runs fn if lock acquired; releases lock after fn completes (success or throw).
   * Returns null if lock not acquired.
   */
  async runWithLock<T>(
    resource: string,
    ttlSeconds: number,
    fn: () => Promise<T>,
  ): Promise<T | null> {
    const k = this.key(resource);
    const ok = await this.redis.set(k, '1', 'EX', ttlSeconds, 'NX');
    if (ok !== 'OK') {
      this.logger.debug(`Scheduler lock busy: ${resource}`);
      return null;
    }
    try {
      return await fn();
    } finally {
      await this.redis.del(k).catch(() => undefined);
    }
  }
}
