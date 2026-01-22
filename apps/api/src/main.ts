import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

// Store reference to app for notifications (will be set after bootstrap)
let appInstance: any = null;

// Catch unhandled promise rejections
process.on('unhandledRejection', async (reason, promise) => {
  console.error('⚠️ Unhandled Promise Rejection:');
  console.error('Reason:', reason);
  console.error('Promise:', promise);

  // Send notification if app is initialized
  if (appInstance) {
    try {
      const notificationService = appInstance.get('AdminNotificationService', { strict: false });
      const notificationGateway = appInstance.get('NotificationGateway', { strict: false });
      
      if (notificationService && notificationGateway) {
        const errorMessage = reason instanceof Error ? reason.message : String(reason);
        const notification = await notificationService.notifySystemEvent(
          'Kritik sistem xətası',
          `Unhandled Promise Rejection: ${errorMessage.substring(0, 150)}${errorMessage.length > 150 ? '...' : ''}`,
          'error',
          {
            error: errorMessage,
            type: 'unhandled_rejection',
            link: '/system/errors',
          },
        );

        try {
          await notificationGateway.broadcastNotification(notification);
        } catch (wsError: any) {
          console.warn('⚠️ WebSocket broadcast failed for unhandled rejection notification');
        }
      }
    } catch (error) {
      // Ignore notification errors - app might not be fully initialized
      console.warn('Failed to send unhandled rejection notification (app may not be initialized)');
    }
  }
});

// Catch uncaught exceptions
process.on('uncaughtException', async (error) => {
  console.error('⚠️ Uncaught Exception:');
  console.error(error);

  // Send notification if app is initialized
  if (appInstance) {
    try {
      const notificationService = appInstance.get('AdminNotificationService');
      const notificationGateway = appInstance.get('NotificationGateway');
      
      if (notificationService && notificationGateway) {
        const notification = await notificationService.notifySystemEvent(
          'Kritik sistem xətası',
          `Uncaught Exception: ${error.message.substring(0, 150)}${error.message.length > 150 ? '...' : ''}`,
          'error',
          {
            error: error.message,
            stack: error.stack?.substring(0, 500),
            type: 'uncaught_exception',
            link: '/system/errors',
          },
        );

        try {
          await notificationGateway.broadcastNotification(notification);
        } catch (wsError: any) {
          console.warn('⚠️ WebSocket broadcast failed for uncaught exception notification');
        }
      }
    } catch (notifError) {
      // Ignore notification errors
      console.warn('Failed to send uncaught exception notification');
    }
  }
});

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { 
    logger: ['error', 'warn', 'log'],
    rawBody: true, // Enable raw body for webhook signature verification
  });
  appInstance = app; // Store for error handlers

  // Note: rawBody is enabled via NestFactory options above
  // For webhook endpoints, we need to ensure raw body is preserved

  // Enable WebSocket adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  // Enable CORS
  app.enableCors({
    origin: process.env.CORS_ORIGIN?.split(',') || [
      'http://localhost:9000',
      'http://localhost:9001',
      'http://localhost:9004',
      'http://localhost:9005',
    ],
    credentials: true,
  });

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // API prefix
  app.setGlobalPrefix('api');

  // Swagger/OpenAPI documentation
  const config = new DocumentBuilder()
    .setTitle('Apartments API')
    .setDescription('The Apartments Sales Platform API')
    .setVersion('1.0')
    .addBearerAuth()
    .addTag('auth', 'Authentication endpoints')
    .addTag('users', 'User management')
    .addTag('listings', 'Listing management')
    .addTag('media', 'Media upload and management')
    .addTag('promotions', 'Promotion management')
    .addTag('admin', 'Admin operations')
    .addTag('webhooks', 'Webhook endpoints')
    .addTag('health', 'Health check endpoints')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Global exception filter is registered via APP_FILTER in AppModule
  // app.useGlobalFilters(new AllExceptionsFilter()); // Removed - using APP_FILTER instead

  const port = process.env.PORT || 9002;
  await app.listen(port, '0.0.0.0');

  console.log(`🚀 API server running on http://localhost:${port}`);
  console.log(`📚 API docs available at http://localhost:${port}/api/docs`);
}

bootstrap().catch((error) => {
  console.error('❌ Failed to start application:', error);
  process.exit(1);
});
