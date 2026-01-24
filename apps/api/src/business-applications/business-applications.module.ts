import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BusinessApplicationsService } from './business-applications.service';
import { BusinessApplicationsController } from './business-applications.controller';
import { BusinessApplicationsAdminController } from './business-applications-admin.controller';
import { BusinessApplication, Customer, Admin, Role, Permission } from '@apartments/database';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard } from '../admin/guards/permission.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([BusinessApplication, Customer, Admin, Role, Permission]),
  ],
  controllers: [BusinessApplicationsController, BusinessApplicationsAdminController],
  providers: [BusinessApplicationsService, AdminGuard, PermissionGuard],
  exports: [BusinessApplicationsService],
})
export class BusinessApplicationsModule {}
