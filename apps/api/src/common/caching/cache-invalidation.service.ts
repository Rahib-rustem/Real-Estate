import { Injectable, Inject, Logger } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';

/**
 * Global cache invalidation service.
 * Call invalidate() after any mutation that affects cached public endpoints.
 * Uses cache-manager v7 clear() — works for both Redis (Keyv) and in-memory stores.
 */
@Injectable()
export class CacheInvalidationService {
  private readonly logger = new Logger(CacheInvalidationService.name);

  constructor(
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: { clear: () => Promise<boolean> } & Record<string, any>,
  ) {}

  async invalidate(): Promise<void> {
    try {
      await this.cacheManager.clear();
      this.logger.debug('Cache cleared after data mutation');
    } catch (err) {
      this.logger.warn('Cache invalidation failed, cache will expire naturally', err);
    }
  }
}
