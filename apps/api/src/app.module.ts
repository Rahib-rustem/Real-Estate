import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import { AppDataSource } from '@apartments/database';
import { AuthModule } from './auth/auth.module';
import { CustomersModule } from './users/users.module';
import { ListingsModule } from './listings/listings.module';
import { MediaModule } from './media/media.module';
import { PromotionsModule } from './promotions/promotions.module';
import { AdminModule } from './admin/admin.module';
import { AgenciesModule } from './agencies/agencies.module';
import { LocationsModule } from './locations/locations.module';
import { I18nModule } from './common/i18n/i18n.module';
import { FavoritesModule } from './favorites/favorites.module';
import { NotificationModule } from './notifications/notification.module';
import { ResidentialComplexesModule } from './residential-complexes/residential-complexes.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { SystemModule } from './system/system.module';
import { PackagesModule } from './packages/packages.module';
import { AuditModule } from './audit/audit.module';
import { HealthModule } from './health/health.module';
import { BusinessApplicationsModule } from './business-applications/business-applications.module';
import { SanitizeModule } from './common/sanitization/sanitize.module';
import { LoggingModule } from './common/logging/logging.module';
import { CacheModule } from './common/caching/cache.module';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { throttlerConfig } from './common/throttler/throttler.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
    }),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => {
        // Read environment variables at runtime to ensure correct values
        return {
          type: 'postgres',
          host: configService.get('DATABASE_HOST') || configService.get('DB_HOST') || 'localhost',
          port: parseInt(configService.get('DATABASE_PORT') || configService.get('DB_PORT') || '5433'),
          username: configService.get('DATABASE_USER') || configService.get('DB_USER') || 'apartments',
          password: configService.get('DATABASE_PASSWORD') || configService.get('DB_PASSWORD') || 'apartments_dev',
          database: configService.get('DATABASE_NAME') || configService.get('DB_NAME') || 'apartments_db',
          entities: AppDataSource.options.entities,
          migrations: AppDataSource.options.migrations,
          synchronize: false,
          autoLoadEntities: true,
          logging: configService.get('NODE_ENV') === 'development',
        };
      },
    }),
    BullModule.forRootAsync({
      useFactory: () => ({
        connection: {
          host: process.env.REDIS_HOST || 'localhost',
          port: parseInt(process.env.REDIS_PORT || '6379'),
        },
      }),
    }),
    AuthModule,
    CustomersModule,
    ListingsModule,
    MediaModule,
    PromotionsModule,
    AdminModule,
    AgenciesModule,
    LocationsModule,
    I18nModule,
    FavoritesModule,
    NotificationModule,
    ResidentialComplexesModule,
    NewsletterModule,
    SystemModule,
    PackagesModule,
    AuditModule,
    HealthModule,
    BusinessApplicationsModule,
    SanitizeModule,
    LoggingModule,
    CacheModule,
    ThrottlerModule.forRoot(throttlerConfig),
  ],
  // Global JWT guard is commented out to allow public endpoints
  // Individual routes can use @UseGuards(JwtAuthGuard) or @Public() decorator
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    // {
    //   provide: APP_GUARD,
    //   useClass: JwtAuthGuard,
    // },
  ],
})
export class AppModule {}
