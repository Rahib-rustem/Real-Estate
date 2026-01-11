/**
 * Request Cache & Deduplication System
 * Prevents duplicate API calls and caches responses for better performance
 */

interface CachedRequest {
  data: any;
  timestamp: number;
  promise?: Promise<any>;
}

class RequestCache {
  private cache = new Map<string, CachedRequest>();
  private readonly CACHE_TTL = 30000; // 30 seconds cache (default)
  private readonly LISTINGS_CACHE_TTL = 10000; // 10 seconds cache for listings (faster refresh)
  private readonly MAX_CACHE_SIZE = 100;

  /**
   * Generate cache key from request config
   */
  private getCacheKey(url: string, params?: any): string {
    const paramsStr = params ? JSON.stringify(params) : '';
    return `${url}?${paramsStr}`;
  }

  /**
   * Check if cached data is still valid
   */
  private isValid(cached: CachedRequest, url?: string): boolean {
    // Use shorter cache TTL for listings to show new listings faster
    const ttl = url && url.includes('/listings') ? this.LISTINGS_CACHE_TTL : this.CACHE_TTL;
    return Date.now() - cached.timestamp < ttl;
  }

  /**
   * Clean old cache entries
   */
  private cleanCache(): void {
    if (this.cache.size <= this.MAX_CACHE_SIZE) return;

    const entries = Array.from(this.cache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    
    // Remove oldest 20% of entries
    const toRemove = Math.floor(this.MAX_CACHE_SIZE * 0.2);
    for (let i = 0; i < toRemove; i++) {
      this.cache.delete(entries[i][0]);
    }
  }

  /**
   * Get cached request or return null
   */
  get(url: string, params?: any): any | null {
    const key = this.getCacheKey(url, params);
    const cached = this.cache.get(key);
    
    if (cached && this.isValid(cached, url)) {
      return cached.data;
    }
    
    if (cached) {
      this.cache.delete(key);
    }
    
    return null;
  }

  /**
   * Get or create a promise for a request (deduplication)
   */
  getOrCreatePromise<T>(
    url: string,
    params: any,
    fetcher: () => Promise<T>
  ): Promise<T> {
    const key = this.getCacheKey(url, params);
    const cached = this.cache.get(key);

    // If there's a valid cached promise, return it
    if (cached?.promise) {
      return cached.promise;
    }

    // If there's valid cached data, return resolved promise
    if (cached && this.isValid(cached, url)) {
      return Promise.resolve(cached.data);
    }

    // Create new promise
    const promise = fetcher().then((data) => {
      this.set(url, params, data, promise);
      return data;
    }).catch((error) => {
      // Remove failed promise from cache
      this.cache.delete(key);
      throw error;
    });

    // Store promise immediately for deduplication
    this.cache.set(key, {
      data: null as any,
      timestamp: Date.now(),
      promise,
    });

    this.cleanCache();
    return promise;
  }

  /**
   * Set cached data
   */
  set(url: string, params: any, data: any, promise?: Promise<any>): void {
    const key = this.getCacheKey(url, params);
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      promise,
    });
    this.cleanCache();
  }

  /**
   * Clear cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Clear specific cache entry
   */
  clearKey(url: string, params?: any): void {
    const key = this.getCacheKey(url, params);
    this.cache.delete(key);
  }

  /**
   * Clear all cache entries matching a URL pattern
   */
  clearPattern(pattern: string): void {
    const keysToDelete: string[] = [];
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        keysToDelete.push(key);
      }
    }
    keysToDelete.forEach((key) => this.cache.delete(key));
  }
}

// Singleton instance
export const requestCache = new RequestCache();

