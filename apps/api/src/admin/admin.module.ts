import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { AdminGuard } from './guards/admin.guard';
import { PermissionGuard } from './guards/permission.guard';
import {
  Listing,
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
} from '@apartments/database';
import { ListingsModule } from '../listings/listings.module';
import { TransactionsAdminService } from './services/transactions-admin.service';
import { TransactionsAdminController } from './controllers/transactions-admin.controller';
import { SupportTicketsAdminService } from './services/support-tickets-admin.service';
import { SupportTicketsAdminController } from './controllers/support-tickets-admin.controller';
import { ContactService } from './services/contact.service';
import { ContactController } from './controllers/contact.controller';
import { CmsAdminService } from './services/cms-admin.service';
import { CmsAdminController } from './controllers/cms-admin.controller';
import { UsersAdminService } from './services/users-admin.service';
import { UsersAdminController } from './controllers/users-admin.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Listing,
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
    ]),
    forwardRef(() => ListingsModule),
  ],
  controllers: [
    AdminController,
    TransactionsAdminController,
    SupportTicketsAdminController,
    ContactController,
    CmsAdminController,
    UsersAdminController,
  ],
  providers: [
    AdminService,
    TransactionsAdminService,
    SupportTicketsAdminService,
    ContactService,
    CmsAdminService,
    UsersAdminService,
    AdminGuard,
    PermissionGuard,
  ],
  exports: [AdminService],
})
export class AdminModule {}
