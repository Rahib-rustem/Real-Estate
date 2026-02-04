import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Request, Response } from 'express';
import { ModuleRef } from '@nestjs/core';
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
    return { notificationService: this.notificationService, notificationGateway: this.notificationGateway };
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
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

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
      const messageObj = message as any;
      messageText = messageObj.message || messageObj.messageAz || JSON.stringify(message);
      messageAz = messageObj.messageAz;
      messageRu = messageObj.messageRu;
    } else {
      messageText = JSON.stringify(message);
    }

    const responseBody: any = {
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
              link: '/system/errors',
            },
          );

          try {
            await notificationGateway.broadcastNotification(notification);
          } catch (wsError: any) {
            this.logger.warn(`⚠️ WebSocket broadcast failed for error notification:`, wsError.message);
          }
        }
      } catch (notifError: any) {
        // Don't fail request if notification fails
        this.logger.warn('Failed to send error notification:', notifError);
      }
    }

    response.status(status).json(responseBody);
  }
}
