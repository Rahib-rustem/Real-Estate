/**
 * Cache types - Redis-backed cache store with keys() support.
 * cache-manager's Cache interface doesn't expose store; Redis store adds it.
 */
import type { Cache } from 'cache-manager';

export interface RedisStoreClient {
  keys(pattern: string): Promise<string[]>;
  del(keys: string | string[]): Promise<number>;
}

export interface RedisCacheStore extends Cache {
  store?: {
    client?: RedisStoreClient;
  };
}
