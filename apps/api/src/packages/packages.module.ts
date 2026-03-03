import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import {
  Package,
  UserPackage,
  ServiceBalance,
  ListingBalance,
  IndividualAgentListingBalance,
  BalanceAdjustment,
  PersonalAccount,
  PersonalAccountTransaction,
  Admin,
  Agency,
  AgencyMember,
  ResidentialComplex,
  Customer,
} from '@apartments/database';
import { PackagesService } from './packages.service';
import { BalanceService } from './balance.service';
import { UserPackageService } from './user-package.service';
import { PersonalAccountService } from './personal-account.service';
import { InvoiceService } from './invoice.service';
import { PackagesController } from './packages.controller';
import { AdminPackagesController } from './admin-packages.controller';
import { PersonalAccountController } from './personal-account.controller';
import { AdminPersonalAccountController } from './admin-personal-account.controller';
import { AdminModule } from '../admin/admin.module';
import { NotificationModule } from '../notifications/notification.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Package,
      UserPackage,
      ServiceBalance,
      ListingBalance,
      IndividualAgentListingBalance,
      BalanceAdjustment,
      PersonalAccount,
      PersonalAccountTransaction,
      Admin,
      Agency,
      AgencyMember,
      ResidentialComplex,
      Customer,
    ]),
    ScheduleModule.forRoot(),
    AuditModule,
    forwardRef(() => AdminModule), // Import AdminModule to get AdminGuard
    forwardRef(() => NotificationModule), // Import NotificationModule for package expiry notifications
  ],
  controllers: [
    PackagesController,
    AdminPackagesController,
    PersonalAccountController,
    AdminPersonalAccountController,
  ],
  providers: [
    PackagesService,
    BalanceService,
    UserPackageService,
    PersonalAccountService,
    InvoiceService,
  ],
  exports: [
    PackagesService,
    BalanceService,
    UserPackageService,
    PersonalAccountService,
    InvoiceService,
  ],
})
export class PackagesModule {}
