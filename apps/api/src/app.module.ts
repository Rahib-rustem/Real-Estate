import { Module, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BullModule } from '@nestjs/bullmq';
import type { QueueOptions } from 'bullmq';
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
import { RedisModule } from './common/redis/redis.module';
import { PromotionPricingModule } from './promotion-pricing/promotion-pricing.module';
import { SearchModule } from './common/search/search.module';
import { PaymentsModule } from './payments/payments.module';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD, APP_FILTER, APP_INTERCEPTOR } from '@nestjs/core';
import { PaginationHeadersInterceptor } from './common/interceptors/pagination-headers.interceptor';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedis } from './common/throttler/throttler-redis.storage';
import { REDIS_CLIENT } from './common/redis/redis.module';
import { getBullRootConnection } from './common/redis/redis-connection';
import Redis from 'ioredis';
import { StorageModule } from './common/storage/storage.module';

const logger = new Logger('AppModule');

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
        const isProduction = configService.get('NODE_ENV') === 'production';

        // Connection pool settings optimized for high traffic
        const poolSize = parseInt(configService.get('DB_POOL_SIZE') || (isProduction ? '50' : '20'));

        logger.log(`Initializing database connection pool (size: ${poolSize})`);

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

          // Connection pool configuration for high traffic
          extra: {
            // Maximum number of connections in the pool
            max: poolSize,
            // Minimum number of connections to maintain
            min: Math.max(2, Math.floor(poolSize / 10)),
            // Idle connection timeout (ms) - close idle connections after 30s
            idleTimeoutMillis: 30000,
            // Connection timeout (ms) - fail if can't connect within 10s
            connectionTimeoutMillis: 10000,
            // Statement timeout (ms) - prevent runaway queries (30s default)
            statement_timeout: parseInt(configService.get('DB_STATEMENT_TIMEOUT') || '30000'),
            // Query timeout (ms)
            query_timeout: parseInt(configService.get('DB_QUERY_TIMEOUT') || '30000'),
            // Application name for pg_stat_activity
            application_name: 'apartments-api',
          },

          // Retry connection on failure
          retryAttempts: isProduction ? 10 : 3,
          retryDelay: 3000, // 3 seconds between retries

          // Enable query result caching
          cache: {
            duration: 60000, // 1 minute default cache
          },
        };
      },
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService): QueueOptions => ({
        connection: getBullRootConnection(configService) as QueueOptions['connection'],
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
    RedisModule,
    StorageModule,
    PromotionPricingModule,
    SearchModule,
    PaymentsModule,
    ...(process.env.WORKER_ONLY === '1' ? [] : [ScheduleModule.forRoot()]),
    // Throttler with Redis storage for distributed rate limiting
    ThrottlerModule.forRootAsync({
      imports: [RedisModule],
      inject: [REDIS_CLIENT],
      useFactory: (redisClient: Redis) => {
        logger.log('Initializing Throttler with Redis storage');
        return {
          throttlers: [
            {
              ttl: 60000, // 1 minute
              limit: 100, // 100 requests per minute (default)
            },
          ],
          storage: new ThrottlerStorageRedis(redisClient),
        };
      },
    }),
  ],
  // Global JWT guard is commented out to allow public endpoints
  // Individual routes can use @UseGuards(JwtAuthGuard) or @Public() decorator
  providers: [
    {
      provide: APP_FILTER,
      useClass: AllExceptionsFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: PaginationHeadersInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
  ],
})
export class AppModule {}
