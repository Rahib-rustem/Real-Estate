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

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const sanitizeOptions = this.reflector.getAllAndOverride<any>(SANITIZE_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Sanitize request body if decorator is present
    if (sanitizeOptions && request.body) {
      this.sanitizeBody(request.body, sanitizeOptions);
    }

    return next.handle().pipe(
      map((data) => {
        // Optionally sanitize response data
        // For now, we only sanitize input
        return data;
      }),
    );
  }

  private sanitizeBody(body: any, options: any): void {
    if (!body || typeof body !== 'object') {
      return;
    }

    const { type = 'text' } = options;

    // Sanitize common fields
    if (body.title) {
      body.title = this.sanitizeService.sanitizeListingContent(body.title);
    }
    if (body.description) {
      body.description = this.sanitizeService.sanitizeListingContent(body.description);
    }
    if (body.contactName) {
      body.contactName = this.sanitizeService.sanitizeName(body.contactName);
    }
    if (body.firstName) {
      body.firstName = this.sanitizeService.sanitizeName(body.firstName);
    }
    if (body.lastName) {
      body.lastName = this.sanitizeService.sanitizeName(body.lastName);
    }
    if (body.address) {
      if (typeof body.address === 'string') {
        body.address = this.sanitizeService.sanitizeAddress(body.address);
      } else if (typeof body.address === 'object') {
        Object.keys(body.address).forEach((key) => {
          if (typeof body.address[key] === 'string') {
            body.address[key] = this.sanitizeService.sanitizeAddress(body.address[key]);
          }
        });
      }
    }

    // Sanitize profile data
    if (body.profileData) {
      if (body.profileData.firstName) {
        body.profileData.firstName = this.sanitizeService.sanitizeName(body.profileData.firstName);
      }
      if (body.profileData.lastName) {
        body.profileData.lastName = this.sanitizeService.sanitizeName(body.profileData.lastName);
      }
    }
  }
}
