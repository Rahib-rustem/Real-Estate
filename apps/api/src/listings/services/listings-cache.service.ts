import { Injectable } from '@nestjs/common';
import { CacheInvalidationService } from '../../common/caching/cache-invalidation.service';

/**
 * Listing-specific cache invalidation.
 * Delegates to the global CacheInvalidationService.
 * Kept as a separate service to avoid breaking existing injection points.
 */
@Injectable()
export class ListingsCacheService {
  constructor(private readonly cacheInvalidationService: CacheInvalidationService) {}

  async invalidate(): Promise<void> {
    await this.cacheInvalidationService.invalidate();
  }
}
