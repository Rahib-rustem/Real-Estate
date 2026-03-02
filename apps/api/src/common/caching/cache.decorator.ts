import { SetMetadata } from '@nestjs/common';

export const CACHE_TTL_KEY = 'cache:ttl';
export const CACHE_KEY_KEY = 'cache:key';

/**
 * Cache decorator to enable response caching
 * @param ttl Time to live in milliseconds
 * @param key Optional custom cache key (defaults to auto-generated key)
 */
export const Cache = (ttl: number, key?: string) => {
  return (target: object, propertyKey: string, descriptor: PropertyDescriptor) => {
    SetMetadata(CACHE_TTL_KEY, ttl)(target, propertyKey, descriptor);
    if (key) {
      SetMetadata(CACHE_KEY_KEY, key)(target, propertyKey, descriptor);
    }
  };
};
