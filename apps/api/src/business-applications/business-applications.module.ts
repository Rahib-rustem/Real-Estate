import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessApplicationsService } from './business-applications.service';
import { BusinessApplicationsController } from './business-applications.controller';
import { BusinessApplicationsAdminController } from './business-applications-admin.controller';
import { BusinessApplication, Customer, Admin, Role, Permission, Agency, AgencyMember, ResidentialComplex, AdminSetting, Listing } from '@apartments/database';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard } from '../admin/guards/permission.guard';
import { PackagesModule } from '../packages/packages.module';
import { NotificationModule } from '../notifications/notification.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([BusinessApplication, Customer, Admin, Role, Permission, Agency, AgencyMember, ResidentialComplex, AdminSetting, Listing]),
    forwardRef(() => PackagesModule),
    NotificationModule,
    AuditModule,
  ],
  controllers: [BusinessApplicationsController, BusinessApplicationsAdminController],
  providers: [BusinessApplicationsService, AdminGuard, PermissionGuard],
  exports: [BusinessApplicationsService],
})
export class BusinessApplicationsModule {}
