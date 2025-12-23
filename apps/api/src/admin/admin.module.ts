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
} from '@apartments/database';
import { ListingsModule } from '../listings/listings.module';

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
    ]),
    forwardRef(() => ListingsModule),
  ],
  controllers: [AdminController],
  providers: [AdminService, AdminGuard, PermissionGuard],
  exports: [AdminService],
})
export class AdminModule {}
