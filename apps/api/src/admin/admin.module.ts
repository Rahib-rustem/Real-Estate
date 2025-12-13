import { Module } from '@nestjs/common';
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
} from '@apartments/database';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, AuditLog, Admin, Role, Permission, Customer, AdminUser]),
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard, PermissionGuard],
  exports: [AdminService],
})
export class AdminModule {}
