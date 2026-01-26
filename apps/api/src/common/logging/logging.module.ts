import { Module, NestModule, MiddlewareConsumer } from '@nestjs/common';
import { LoggerService } from './logger.service';
import { CorrelationIdMiddleware } from './correlation-id.middleware';

/**
 * Logging Module - Provides structured logging with Winston
 * 
 * Features:
 * - JSON structured logs in production
 * - Pretty console logs in development
 * - Correlation ID tracking
 * - File logging in production
 * - Context-aware logging
 */
@Module({
  providers: [
    LoggerService,
    {
      provide: 'Logger',
      useExisting: LoggerService,
    },
  ],
  exports: [LoggerService, 'Logger'],
})
export class LoggingModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(CorrelationIdMiddleware).forRoutes('*');
  }
}
