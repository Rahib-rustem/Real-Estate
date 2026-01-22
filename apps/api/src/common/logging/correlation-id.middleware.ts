import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { LoggerService } from './logger.service';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  constructor(private readonly logger: LoggerService) {}

  use(req: Request, res: Response, next: NextFunction) {
    // Get or generate correlation ID
    const correlationId = (req.headers['x-correlation-id'] as string) || randomUUID();

    // Set correlation ID in logger
    this.logger.setCorrelationId(correlationId);

    // Add correlation ID to request object
    (req as any).correlationId = correlationId;

    // Add correlation ID to response headers
    res.setHeader('X-Correlation-ID', correlationId);

    // Log request
    this.logger.log(`${req.method} ${req.path}`, {
      correlationId,
      method: req.method,
      path: req.path,
      ip: req.ip,
      userAgent: req.get('user-agent'),
    });

    next();
  }
}
