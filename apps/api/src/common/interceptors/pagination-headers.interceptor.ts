import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Adds X-Total-Count and X-Page-Count headers to paginated responses.
 * Detects responses with { total, totalPages? } or { total, limit }.
 * No business logic change - only adds headers for clients that support them.
 */
@Injectable()
export class PaginationHeadersInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    return next.handle().pipe(
      tap((data: unknown) => {
        if (!data || typeof data !== 'object' || !('total' in data)) {
          return;
        }
        const d = data as { total?: number; totalPages?: number; limit?: number };
        const total = d.total;
        if (typeof total !== 'number') {
          return;
        }
        const response = context.switchToHttp().getResponse();
        response.setHeader('X-Total-Count', String(total));
        const totalPages =
          typeof d.totalPages === 'number'
            ? d.totalPages
            : d.limit && d.limit > 0
              ? Math.ceil(total / d.limit)
              : 1;
        response.setHeader('X-Page-Count', String(Math.max(1, totalPages)));
      }),
    );
  }
}
