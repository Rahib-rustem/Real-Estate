import { NestFactory } from '@nestjs/core';
import { ValidationPipe, VersioningType } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { IoAdapter } from '@nestjs/platform-socket.io';
import helmet from 'helmet';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import * as Sentry from '@sentry/node';


import { readApiOriginFromEnv } from '@apartments/shared';
import { getErrorMessage } from './common/types/errors.types';
import { apiListenOrigin } from './config/public-urls';
// Initialize Sentry for production error tracking
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
    release: process.env.APP_VERSION || '1.0.0',
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.2 : 1.0,
    // Don't send PII (phone numbers, emails) to Sentry
    beforeSend(event) {
      if (event.request?.headers) {
        delete event.request.headers['authorization'];
        delete event.request.headers['cookie'];
      }
      return event;
    },
  });
  console.log('📊 Sentry error tracking initialized');
}

// Store reference to app for notifications and graceful shutdown
let appInstance: import('@nestjs/common').INestApplication | null = null;
let isShuttingDown = false;

// Catch unhandled promise rejections
process.on('unhandledRejection', async (reason, promise) => {
  console.error('⚠️ Unhandled Promise Rejection:');
  console.error('Reason:', reason);
  console.error('Promise:', promise);

  // Report to Sentry
  if (reason instanceof Error) {
    Sentry.captureException(reason, { tags: { type: 'unhandled_rejection' } });
  } else {
    Sentry.captureMessage(`Unhandled Rejection: ${String(reason)}`, 'error');
  }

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
            source: 'error',
            link: '/system/errors',
          },
        );

        try {
          await notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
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

  // Report to Sentry
  Sentry.captureException(error, { tags: { type: 'uncaught_exception' } });

  // Send notification if app is initialized
  if (appInstance) {
    try {
      const notificationService = appInstance.get('AdminNotificationService');
      const notificationGateway = appInstance.get('NotificationGateway');
      
      if (notificationService && notificationGateway) {
        const notification = await notificationService.notifySystemEvent(
          'Kritik sistem xətası',
          `Uncaught Exception: ${getErrorMessage(error).substring(0, 150)}${getErrorMessage(error).length > 150 ? '...' : ''}`,
          'error',
          {
            error: getErrorMessage(error),
            stack: (error instanceof Error ? error.stack : undefined)?.substring(0, 500),
            type: 'uncaught_exception',
            source: 'error',
            link: '/system/errors',
          },
        );

        try {
          await notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          console.warn('⚠️ WebSocket broadcast failed for uncaught exception notification');
        }
      }
    } catch (notifError) {
      // Ignore notification errors
      console.warn('Failed to send uncaught exception notification');
    }
  }
});

/**
 * Validate critical environment variables in production
 * Logs warnings for missing provider configs so admins know what's not active
 */
function validateProductionEnv(): void {
  const isProduction = process.env.NODE_ENV === 'production';
  if (!isProduction) return;

  const critical: Array<{ name: string; value?: string }> = [
    { name: 'JWT_SECRET', value: process.env.JWT_SECRET },
    { name: 'DATABASE_HOST', value: process.env.DATABASE_HOST },
    { name: 'REDIS_URL', value: process.env.REDIS_URL || process.env.REDIS_HOST },
    { name: 'CORS_ORIGIN', value: process.env.CORS_ORIGIN },
  ];

  const missing = critical.filter((v) => !v.value);
  if (missing.length > 0) {
    console.error(`❌ CRITICAL: Missing required env vars for production: ${missing.map((v) => v.name).join(', ')}`);
    process.exit(1);
  }

  // Warn about provider configs that default to dev/log mode
  const providers: Array<{ name: string; value?: string; devDefault: string }> = [
    { name: 'EMAIL_PROVIDER', value: process.env.EMAIL_PROVIDER, devDefault: 'log' },
    { name: 'SMS_PROVIDER', value: process.env.SMS_PROVIDER, devDefault: 'log' },
    { name: 'PAYMENT_PROVIDER', value: process.env.PAYMENT_PROVIDER, devDefault: 'mock' },
  ];

  for (const p of providers) {
    if (!p.value || p.value === p.devDefault) {
      console.warn(`⚠️  WARNING: ${p.name} is "${p.value || p.devDefault}" in production. Emails/SMS/payments will NOT be sent to real users.`);
    }
  }
}

async function bootstrap() {
  validateProductionEnv();

  const isProduction = process.env.NODE_ENV === 'production';
  const corsOriginsList = isProduction
    ? (process.env.CORS_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean)
    : (process.env.CORS_ORIGIN_DEV || '')
        .split(',')
        .map((o) => o.trim())
        .filter(Boolean);

  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn', 'log'],
    rawBody: true, // Enable raw body for webhook signature verification
    cors: {
      origin: isProduction ? (corsOriginsList.length ? corsOriginsList : false) : true,
      credentials: true,
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Accept-Language',
        'X-Request-ID',
        'Tus-Resumable',
        'Upload-Length',
        'Upload-Metadata',
        'Upload-Offset',
        'Upload-Checksum',
        'Upload-Concat',
        'Upload-Defer-Length',
      ],
      exposedHeaders: [
        'X-Request-ID',
        'X-Correlation-ID',
        'X-Total-Count',
        'X-Page-Count',
        'Upload-Offset',
        'Upload-Length',
        'Tus-Resumable',
        'Tus-Version',
        'Tus-Extension',
        'Tus-Max-Size',
        'Location',
        'X-Media-Id',
        'X-RateLimit-Remaining',
      ],
      maxAge: 86400,
    },
  });
  appInstance = app; // Store for error handlers

  // Note: rawBody is enabled via NestFactory options above
  // For webhook endpoints, we need to ensure raw body is preserved

  // Security headers with Helmet
  // Configured for production security while allowing necessary features
  app.use(
    helmet({
      // Content Security Policy - strict in production
      contentSecurityPolicy: isProduction ? {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // Allow inline styles for Swagger
          scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'"], // Swagger needs these
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: ["'self'", 'wss:', 'ws:'], // WebSocket connections
        },
      } : false, // Disable CSP in development for easier debugging
      // Strict Transport Security (HTTPS only)
      hsts: isProduction ? {
        maxAge: 31536000, // 1 year
        includeSubDomains: true,
        preload: true,
      } : false,
      // Prevent clickjacking
      frameguard: { action: 'deny' },
      // Disable X-Powered-By header
      hidePoweredBy: true,
      // Prevent MIME type sniffing
      noSniff: true,
      // XSS filter
      xssFilter: true,
      // Referrer Policy
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
      // Cross-Origin Resource Policy
      crossOriginResourcePolicy: { policy: 'cross-origin' }, // Allow cross-origin for API
    }),
  );

  // Request size limits to prevent DoS attacks
  app.use(json({ limit: '10mb' })); // JSON body limit
  app.use(urlencoded({ extended: true, limit: '10mb' })); // URL-encoded body limit

  // Enable WebSocket adapter
  app.useWebSocketAdapter(new IoAdapter(app));

  if (isProduction && corsOriginsList.length === 0) {
    console.warn('⚠️  WARNING: CORS_ORIGIN not set in production. CORS is disabled. Set CORS_ORIGIN environment variable.');
  }

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // API prefix and versioning (v1 - no business logic change)
  app.setGlobalPrefix('api');
  app.enableVersioning({
    type: VersioningType.URI,
    prefix: 'v',
    defaultVersion: '1', // Requests without version in URL route to v1
  });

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
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  // Global exception filter is registered via APP_FILTER in AppModule
  // app.useGlobalFilters(new AllExceptionsFilter()); // Removed - using APP_FILTER instead

  const port = process.env.PORT || process.env.API_PORT || 9002;
  const apiHost = process.env.API_HOST || '0.0.0.0';
  const apiBaseUrl =
    readApiOriginFromEnv(process.env) ||
    apiListenOrigin(apiHost, Number(port));
  
  await app.listen(port, apiHost);

  console.log(`🚀 API server running on ${apiBaseUrl}`);
  console.log(`📚 API docs available at ${apiBaseUrl}/api/docs`);
  console.log(`📌 API v1 base: ${apiBaseUrl}/api/v1`);
}

/**
 * Graceful shutdown handler
 * Ensures in-flight requests complete before shutting down
 */
async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    console.log(`⚠️ Shutdown already in progress, ignoring ${signal}`);
    return;
  }

  isShuttingDown = true;
  console.log(`\n🛑 Received ${signal}, starting graceful shutdown...`);

  // Set a timeout for force shutdown (30 seconds)
  const forceShutdownTimeout = setTimeout(() => {
    console.error('❌ Graceful shutdown timeout, forcing exit');
    process.exit(1);
  }, 30000);

  try {
    if (appInstance) {
      // Stop accepting new connections
      console.log('⏳ Closing HTTP server (no new connections)...');

      // Close the NestJS application (drains connections, closes database pools)
      await appInstance.close();
      console.log('✅ Application closed successfully');
    }

    clearTimeout(forceShutdownTimeout);
    console.log('👋 Graceful shutdown complete');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error during graceful shutdown:', error);
    clearTimeout(forceShutdownTimeout);
    process.exit(1);
  }
}

// Register shutdown handlers for various signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM')); // Docker/Kubernetes termination
process.on('SIGINT', () => gracefulShutdown('SIGINT'));   // Ctrl+C in terminal

// Handle process.exit() calls
process.on('beforeExit', async (code) => {
  if (!isShuttingDown && code === 0) {
    console.log('⚠️ beforeExit with code 0, initiating graceful shutdown');
    await gracefulShutdown('beforeExit');
  }
});

bootstrap().catch((error) => {
  console.error('❌ Failed to start application:', error);
  process.exit(1);
});
