import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { ModuleRef } from '@nestjs/core';
import * as Sentry from '@sentry/node';
import { AdminNotificationService } from '../../notifications/admin-notification.service';
import { NotificationGateway } from '../../notifications/notification.gateway';

@Catch()
@Injectable()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);
  private notificationService: AdminNotificationService | null = null;
  private notificationGateway: NotificationGateway | null = null;

  constructor(private moduleRef: ModuleRef) {}

  private async getNotificationServices() {
    if (!this.notificationService) {
      try {
        this.notificationService = this.moduleRef.get(AdminNotificationService, { strict: false });
        this.notificationGateway = this.moduleRef.get(NotificationGateway, { strict: false });
      } catch (error) {
        // Services not available, skip notification
        this.logger.debug('Notification services not available');
      }
    }
    return {
      notificationService: this.notificationService,
      notificationGateway: this.notificationGateway,
    };
  }

  async catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    this.logger.error('Unhandled exception:', exception);
    if (exception instanceof Error) {
      this.logger.error('Exception stack:', exception.stack);
    }

    const status =
      exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : exception instanceof Error
          ? exception.message
          : 'Internal server error';

    // Extract message, messageAz, messageRu from the exception response
    let messageText: string;
    let messageAz: string | undefined;
    let messageRu: string | undefined;

    if (typeof message === 'string') {
      messageText = message;
    } else if (message && typeof message === 'object') {
      const messageObj = message as { message?: string; messageAz?: string; messageRu?: string };
      messageText = messageObj.message || messageObj.messageAz || JSON.stringify(message);
      messageAz = messageObj.messageAz;
      messageRu = messageObj.messageRu;
    } else {
      messageText = JSON.stringify(message);
    }

    const responseBody: Record<string, unknown> = {
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message: messageText,
      error: exception instanceof Error ? exception.name : 'Error',
    };

    // Include messageAz/messageRu if they exist
    if (messageAz) {
      responseBody.messageAz = messageAz;
    }
    if (messageRu) {
      responseBody.messageRu = messageRu;
    }

    // Report to Sentry for server errors (skip 4xx client errors)
    if (status >= 500 && exception instanceof Error) {
      Sentry.captureException(exception, {
        tags: {
          path: request.url,
          method: request.method,
          statusCode: status,
        },
        extra: {
          body: request.body,
          query: request.query,
          params: request.params,
        },
        user: {
          id: (request as unknown as { user?: { id: string } }).user?.id,
        },
      });
    }

    // Send notification for critical errors (500+)
    if (status >= 500) {
      try {
        const { notificationService, notificationGateway } = await this.getNotificationServices();

        if (notificationService && notificationGateway) {
          const errorMessage = exception instanceof Error ? exception.message : String(exception);
          const errorPath = request.url;

          // Only notify for critical server errors, not client errors
          const notification = await notificationService.notifySystemEvent(
            'Sistem xətası',
            `${errorPath} üçün kritik xəta: ${errorMessage.substring(0, 100)}${errorMessage.length > 100 ? '...' : ''}`,
            'error',
            {
              path: errorPath,
              method: request.method,
              error: errorMessage,
              statusCode: status,
              source: 'error',
              link: '/system/errors',
            },
          );

          try {
            await notificationGateway.broadcastNotification(notification);
          } catch (wsError: unknown) {
            this.logger.warn(
              `⚠️ WebSocket broadcast failed for error notification:`,
              wsError instanceof Error ? wsError.message : String(wsError),
            );
          }
        }
      } catch (notifError: unknown) {
        // Don't fail request if notification fails
        this.logger.warn(
          'Failed to send error notification:',
          notifError instanceof Error ? notifError.message : String(notifError),
        );
      }
    }

    // Ensure CORS headers on error response so browser doesn't report "CORS error" when server returns 5xx
    // Only reflect origin if it matches the configured allowlist to prevent CORS bypass
    const origin = request.headers.origin;
    if (origin) {
      const isProduction = process.env.NODE_ENV === 'production';
      const allowedOrigins = isProduction
        ? (process.env.CORS_ORIGIN || '')
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean)
        : (
            process.env.CORS_ORIGIN_DEV ||
            'http://localhost:9000,http://localhost:9001,http://localhost:9004,http://localhost:9005'
          )
            .split(',')
            .map((o) => o.trim())
            .filter(Boolean);
      const isAllowed = !isProduction || allowedOrigins.includes(origin);
      if (isAllowed) {
        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Access-Control-Allow-Credentials', 'true');
      }
    }
    response.status(status).json(responseBody);
  }
}
