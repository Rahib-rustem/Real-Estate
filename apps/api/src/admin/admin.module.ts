import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AdminGuard } from './guards/admin.guard';
import { PermissionGuard } from './guards/permission.guard';
import {
  Listing,
  Address,
  AuditLog,
  Admin,
  Role,
  Permission,
  Customer,
  AdminUser,
  ListingValidationEntity,
  TransactionEntity,
  Refund,
  TransactionDispute,
  SupportTicket,
  TicketMessage,
  TicketCategory,
  ResponseTemplate,
  CmsPage,
  Banner,
  EmailTemplate,
  SmsTemplate,
  UserActivityLog,
  UserSuspension,
  UserCommunication,
  Promotion,
  PromotionPricing,
  PromotionRefund,
  BalanceAdjustment,
  ServiceBalance,
  ListingBalance,
  Agency,
  Media,
  AdminSetting,
  TaxonomyItem,
} from '@apartments/database';
import { ListingsModule } from '../listings/listings.module';
import { NotificationModule } from '../notifications/notification.module';
import { AuditModule } from '../audit/audit.module';
import { TransactionsAdminService } from './services/transactions-admin.service';
import { TransactionsAdminController } from './controllers/transactions-admin.controller';
import { SupportTicketsAdminService } from './services/support-tickets-admin.service';
import { SupportTicketsAdminController } from './controllers/support-tickets-admin.controller';
import { ContactService } from './services/contact.service';
import { ContactController } from './controllers/contact.controller';
import { CmsAdminService } from './services/cms-admin.service';
import { CmsAdminController } from './controllers/cms-admin.controller';
import { PublicCmsController } from './controllers/public-cms.controller';
import { UsersAdminService } from './services/users-admin.service';
import { UsersAdminController } from './controllers/users-admin.controller';
import { PromotionsAdminService } from './services/promotions-admin.service';
import { PromotionsAdminController } from './controllers/promotions-admin.controller';
import { NotificationsAdminController } from './controllers/notifications-admin.controller';
import { ListingsAdminController } from './controllers/listings-admin.controller';
import { SettingsAdminController } from './controllers/settings-admin.controller';
import { TaxonomyAdminController } from './controllers/taxonomy-admin.controller';
import { BalanceAdminController } from './controllers/balance-admin.controller';
import { BalanceAdminService } from './services/balance-admin.service';
import { SettingsAdminService } from './services/settings-admin.service';
import { TaxonomyAdminService } from './services/taxonomy-admin.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Listing,
      Address,
      AuditLog,
      Admin,
      Role,
      Permission,
      Customer,
      AdminUser,
      ListingValidationEntity,
      TransactionEntity,
      Refund,
      TransactionDispute,
      SupportTicket,
      TicketMessage,
      TicketCategory,
      ResponseTemplate,
      CmsPage,
      Banner,
      EmailTemplate,
      SmsTemplate,
      UserActivityLog,
      UserSuspension,
      UserCommunication,
      Promotion,
      PromotionPricing,
      PromotionRefund,
      BalanceAdjustment,
      ServiceBalance,
      ListingBalance,
      Agency,
      Media,
      AdminSetting,
      TaxonomyItem,
    ]),
    forwardRef(() => ListingsModule),
    NotificationModule,
    AuditModule,
  ],
  controllers: [
    AdminController,
    TransactionsAdminController,
    SupportTicketsAdminController,
    ContactController,
    CmsAdminController,
    PublicCmsController,
    UsersAdminController,
    PromotionsAdminController,
    NotificationsAdminController,
    ListingsAdminController,
    SettingsAdminController,
    TaxonomyAdminController,
    BalanceAdminController,
  ],
  providers: [
    AdminService,
    TransactionsAdminService,
    SupportTicketsAdminService,
    ContactService,
    CmsAdminService,
    UsersAdminService,
    PromotionsAdminService,
    SettingsAdminService,
    TaxonomyAdminService,
    BalanceAdminService,
    AdminGuard,
    PermissionGuard,
  ],
  exports: [AdminService, AdminGuard, PermissionGuard],
})
export class AdminModule {}
