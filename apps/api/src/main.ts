// Polyfills for deprecated Node.js functions used by dependencies
import * as util from 'util';

// Add polyfill for util.isNullOrUndefined (removed in Node.js 12+, but used by nsfwjs)
if (!(util as any).isNullOrUndefined) {
  (util as any).isNullOrUndefined = function (val: any): boolean {
    return val === null || val === undefined;
  };
}

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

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
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  // Global exception filter to catch all errors
  app.useGlobalFilters(new AllExceptionsFilter());

  const port = process.env.PORT || 9002;
  await app.listen(port);

  console.log(`🚀 API server running on http://localhost:${port}`);
  console.log(`📚 API docs available at http://localhost:${port}/api/docs`);
}

bootstrap();
