import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Reflector } from '@nestjs/core';
import { CACHE_TTL_KEY, CACHE_KEY_KEY } from './cache.decorator';
import { Inject } from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { Cache } from 'cache-manager';

@Injectable()
export class CacheInterceptor implements NestInterceptor {
  constructor(
    @Inject(CACHE_MANAGER) private cacheManager: Cache,
    private reflector: Reflector,
  ) {}

  async intercept(context: ExecutionContext, next: CallHandler): Promise<Observable<unknown>> {
    const request = context.switchToHttp().getRequest();
    const handler = context.getHandler();
    const controller = context.getClass();

    // Get cache TTL and key from decorators
    const ttl = this.reflector.getAllAndOverride<number>(CACHE_TTL_KEY, [handler, controller]);
    const cacheKey = this.reflector.getAllAndOverride<string>(CACHE_KEY_KEY, [handler, controller]);

    // If no cache decorator, skip caching
    if (!ttl) {
      return next.handle();
    }

    // Skip cache for authenticated requests (admin panel needs fresh data)
    const authHeader = request.headers?.authorization;
    if (authHeader) {
      return next.handle();
    }

    // Generate cache key
    const key = cacheKey || this.generateCacheKey(request);

    // Try to get from cache
    try {
      const cached = await this.cacheManager.get(key);
      if (cached) {
        return of(cached);
      }
    } catch (error) {
      // If cache fails, continue without caching
      console.warn('Cache get failed, continuing without cache:', error);
    }

    // If not cached, execute handler and cache result
    return next.handle().pipe(
      tap(async (response) => {
        try {
          await this.cacheManager.set(key, response, ttl);
        } catch (error) {
          // If cache set fails, log but don't fail the request
          console.warn('Cache set failed:', error);
        }
      }),
    );
  }

  private generateCacheKey(request: {
    method: string;
    path: string;
    query?: unknown;
    params?: unknown;
    body?: unknown;
  }): string {
    const { method, path, query, params, body } = request;
    const queryString = JSON.stringify(query || {});
    const paramsString = JSON.stringify(params || {});
    const bodyString = method === 'GET' ? '' : JSON.stringify(body || {});

    return `cache:${method}:${path}:${queryString}:${paramsString}:${bodyString}`;
  }
}
