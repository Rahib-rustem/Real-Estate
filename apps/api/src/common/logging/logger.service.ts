import { Injectable, LoggerService as NestLoggerService } from '@nestjs/common';
import * as winston from 'winston';
import { randomUUID } from 'crypto';

export interface LogContext {
  correlationId?: string;
  userId?: string;
  requestId?: string;
  [key: string]: unknown;
}

@Injectable()
export class LoggerService implements NestLoggerService {
  private logger: winston.Logger;
  private correlationId: string;

  constructor() {
    this.correlationId = randomUUID();

    this.logger = winston.createLogger({
      level: process.env.LOG_LEVEL || 'info',
      format: winston.format.combine(
        winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
        winston.format.errors({ stack: true }),
        winston.format.json(),
      ),
      defaultMeta: {
        service: 'apartments-api',
        environment: process.env.NODE_ENV || 'development',
      },
      transports: [
        // Console transport with pretty printing for development
        new winston.transports.Console({
          format: process.env.NODE_ENV === 'production'
            ? winston.format.json()
            : winston.format.combine(
                winston.format.colorize(),
                winston.format.printf(({ timestamp, level, message, correlationId, userId, ...meta }) => {
                  const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
                  const correlationStr = correlationId ? `[${correlationId}]` : '';
                  const userStr = userId ? `[User: ${userId}]` : '';
                  return `${timestamp} ${level} ${correlationStr} ${userStr} ${message} ${metaStr}`;
                }),
              ),
        }),
        // File transport for errors
        ...(process.env.NODE_ENV === 'production'
          ? [
              new winston.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                maxsize: 5242880, // 5MB
                maxFiles: 5,
              }),
              new winston.transports.File({
                filename: 'logs/combined.log',
                maxsize: 5242880, // 5MB
                maxFiles: 5,
              }),
            ]
          : []),
      ],
    });
  }

  setCorrelationId(id: string): void {
    this.correlationId = id;
  }

  getCorrelationId(): string {
    return this.correlationId;
  }

  private logWithContext(level: string, message: string, context?: LogContext): void {
    const logData: Record<string, unknown> = {
      message,
      correlationId: context?.correlationId || this.correlationId,
      ...context,
    };

    this.logger.log(level, message, logData);
  }

  log(message: string, context?: LogContext): void {
    this.logWithContext('info', message, context);
  }

  error(message: string, trace?: string, context?: LogContext): void {
    this.logger.error(message, {
      ...context,
      correlationId: context?.correlationId || this.correlationId,
      trace,
    });
  }

  warn(message: string, context?: LogContext): void {
    this.logWithContext('warn', message, context);
  }

  debug(message: string, context?: LogContext): void {
    this.logWithContext('debug', message, context);
  }

  verbose(message: string, context?: LogContext): void {
    this.logWithContext('verbose', message, context);
  }
}
