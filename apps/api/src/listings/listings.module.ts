import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import {
  Listing,
  Address,
  Media,
  Customer,
  AdminUser,
  Promotion,
  UserTierEntity,
  ListingValidationEntity,
  TransactionEntity,
  TransactionDispute,
  MetroStation,
  Landmark,
  AgencyMember,
  PaymentWebhookEvent,
  Refund,
} from '@apartments/database';
import { AgenciesModule } from '../agencies/agencies.module';
import { AdminModule } from '../admin/admin.module';
import { ResidentialComplexesModule } from '../residential-complexes/residential-complexes.module';
import { NotificationModule } from '../notifications/notification.module';
import { PackagesModule } from '../packages/packages.module';
import { AuditModule } from '../audit/audit.module';

// Import all new services
import { ListingValidationService } from './services/listing-validation.service';
import { UserTierService } from './services/user-tier.service';
import { DuplicateDetectionService } from './services/duplicate-detection.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { PromotionService } from './services/promotion.service';
import { PaymentService } from './services/payment.service';
import { PaymentWebhookService } from './services/payment-webhook.service';
import { PaymentWebhookProcessorService } from './services/payment-webhook-processor.service';
import { WebhooksController } from './webhooks.controller';
import { NSFWDetectionService } from './services/nsfw-detection.service';
import { ProfanityDetectionService } from './services/profanity-detection.service';
import { AutoBoostService } from './services/auto-boost.service';
import { ImageValidationService } from './services/image-validation.service';
import { TextModerationService } from './services/text-moderation.service';
import { VideoModerationService } from './services/video-moderation.service';
import { FreeModerationService } from './services/free-moderation.service';
import { CloudImageModerationService } from './services/cloud-image-moderation.service';
import { EnhancedVideoModerationService } from './services/enhanced-video-moderation.service';
import { ListingPaymentService } from './services/listing-payment.service';
import { ListingsCacheService } from './services/listings-cache.service';
import { SanitizeModule } from '../common/sanitization/sanitize.module';
import { RedisModule } from '../common/redis/redis.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Listing,
      Address,
      Media,
      Customer,
      AdminUser,
      Promotion,
      UserTierEntity,
      ListingValidationEntity,
      TransactionEntity,
      TransactionDispute,
      MetroStation,
      Landmark,
      AgencyMember,
      PaymentWebhookEvent,
      Refund,
    ]),
    // ScheduleModule is now globally registered in AppModule
    forwardRef(() => AgenciesModule), // Import AgenciesModule to use AgenciesService
    forwardRef(() => AdminModule), // Import AdminModule to use AdminService for super admin checks
    forwardRef(() => ResidentialComplexesModule), // Import ResidentialComplexesModule to use ResidentialComplexesService
    forwardRef(() => NotificationModule), // Import NotificationModule to send notifications and WebSocket gateway
    forwardRef(() => PackagesModule), // Import PackagesModule to use UserPackageService for discounts
    AuditModule, // Import AuditModule for audit logging
    SanitizeModule, // Import SanitizeModule for input sanitization
    RedisModule, // Import RedisModule for view count batching
  ],
  controllers: [ListingsController, WebhooksController],
  providers: [
    ListingsService,
    ListingValidationService,
    UserTierService,
    DuplicateDetectionService,
    ListingExpirationService,
    PromotionService,
    PaymentService,
    PaymentWebhookService,
    PaymentWebhookProcessorService,
    NSFWDetectionService,
    ProfanityDetectionService,
    AutoBoostService,
    ImageValidationService,
    TextModerationService,
    VideoModerationService,
    FreeModerationService,
    CloudImageModerationService,
    EnhancedVideoModerationService,
    ListingPaymentService,
    ListingsCacheService,
  ],
  exports: [
    ListingsService,
    ListingValidationService,
    UserTierService,
    DuplicateDetectionService,
    ListingExpirationService,
    PromotionService,
    PaymentService,
    PaymentWebhookService,
    PaymentWebhookProcessorService,
    NSFWDetectionService,
    ProfanityDetectionService,
    AutoBoostService,
    ImageValidationService,
    TextModerationService,
    VideoModerationService,
    FreeModerationService,
    CloudImageModerationService,
    EnhancedVideoModerationService,
    ListingPaymentService,
    ListingsCacheService,
  ],
})
export class ListingsModule {}
