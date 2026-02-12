import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { LoggerService } from './logger.service';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    // Get or generate: X-Request-ID (industry standard) > X-Correlation-ID > random UUID
    const requestId =
      (req.headers['x-request-id'] as string) ||
      (req.headers['x-correlation-id'] as string) ||
      randomUUID();

    // Set correlation ID in logger
    this.logger.setCorrelationId(requestId);

    // Add to request object for downstream use
    (req as any).correlationId = requestId;
    (req as any).requestId = requestId;

    // Add to response headers for tracing (exposed via CORS exposedHeaders)
    res.setHeader('X-Request-ID', requestId);
    res.setHeader('X-Correlation-ID', requestId);

    // Log request
    this.logger.log(`${req.method} ${req.path}`, {
      correlationId: requestId,
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    next();
  }
}
