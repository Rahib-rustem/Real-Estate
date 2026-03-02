import { Injectable, Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { RedisCacheStore } from '../../common/types/cache.types';

/**
 * Invalidates API cache when listings are created, updated, or deleted.
 * Public app fetches listings via cached GET endpoints (5 min for lists, 3 min for single).
 * Without invalidation, deleted listings remain visible until cache expires.
 */
@Injectable()
export class ListingsCacheService {
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: RedisCacheStore) {}

  /**
   * Invalidate all listing-related caches (list, single, featured, vip, premium).
   * Call after listing delete (single or bulk) so public app shows fresh data.
   */
  async invalidate(): Promise<void> {
    try {
      const store = this.cacheManager.store;
      if (store?.client) {
        // Redis: use KEYS to find all listing cache entries
        const pattern = 'cache:GET:*listings*';
        const keys: string[] = await store.client.keys(pattern);
        if (keys.length > 0) {
          await store.client.del(keys);
        }
      }
      // In-memory store: no keys() support, cache will expire in 3–5 min
    } catch (err) {
      // Non-critical — cache will expire naturally
    }
  }
}
