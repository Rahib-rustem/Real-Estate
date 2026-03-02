import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { SanitizeService } from './sanitize.service';
import { SANITIZE_KEY } from './sanitize.decorator';

@Injectable()
export class SanitizeInterceptor implements NestInterceptor {
  constructor(
    private readonly sanitizeService: SanitizeService,
    private readonly reflector: Reflector,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context.switchToHttp().getRequest();
    const sanitizeOptions = this.reflector.getAllAndOverride<Record<string, unknown>>(SANITIZE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Sanitize request body if decorator is present
    if (sanitizeOptions && request.body) {
      this.sanitizeBody(request.body, sanitizeOptions as Record<string, unknown>);
    }

    return next.handle().pipe(
      map((data) => {
        // Optionally sanitize response data
        // For now, we only sanitize input
        return data;
      }),
    );
  }

  private sanitizeBody(body: unknown, options: Record<string, unknown>): void {
    if (!body || typeof body !== 'object') {
      return;
    }
    const obj = body as Record<string, unknown>;
    const { type = 'text' } = options as { type?: string };

    // Sanitize common fields
    if (obj.title && typeof obj.title === 'string') {
      obj.title = this.sanitizeService.sanitizeListingContent(obj.title);
    }
    if (obj.description && typeof obj.description === 'string') {
      obj.description = this.sanitizeService.sanitizeListingContent(obj.description);
    }
    if (obj.contactName && typeof obj.contactName === 'string') {
      obj.contactName = this.sanitizeService.sanitizeName(obj.contactName);
    }
    if (obj.firstName && typeof obj.firstName === 'string') {
      obj.firstName = this.sanitizeService.sanitizeName(obj.firstName);
    }
    if (obj.lastName && typeof obj.lastName === 'string') {
      obj.lastName = this.sanitizeService.sanitizeName(obj.lastName);
    }
    if (obj.address) {
      if (typeof obj.address === 'string') {
        obj.address = this.sanitizeService.sanitizeAddress(obj.address);
      } else if (typeof obj.address === 'object' && obj.address !== null) {
        Object.keys(obj.address as Record<string, unknown>).forEach((key) => {
          const addr = obj.address as Record<string, unknown>;
          if (typeof addr[key] === 'string') {
            addr[key] = this.sanitizeService.sanitizeAddress(addr[key] as string);
          }
        });
      }
    }

    // Sanitize profile data
    if (obj.profileData && typeof obj.profileData === 'object' && obj.profileData !== null) {
      const pd = obj.profileData as Record<string, unknown>;
      if (pd.firstName && typeof pd.firstName === 'string') {
        pd.firstName = this.sanitizeService.sanitizeName(pd.firstName);
      }
      if (pd.lastName && typeof pd.lastName === 'string') {
        pd.lastName = this.sanitizeService.sanitizeName(pd.lastName);
      }
    }
  }
}
