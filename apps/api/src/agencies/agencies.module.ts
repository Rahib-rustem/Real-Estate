import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgenciesService } from './agencies.service';
import { AgenciesController } from './agencies.controller';
import { PublicAgenciesController } from './public-agencies.controller';
import { UserJoinRequestsController } from './user-join-requests.controller';
import { Agency, AgencyMember, Customer, Admin, AgencyJoinRequest, Listing } from '@apartments/database';
import { ListingsModule } from '../listings/listings.module';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard } from '../admin/guards/permission.guard';
import { Role, Permission } from '@apartments/database';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agency, AgencyMember, Customer, Admin, AgencyJoinRequest, Role, Permission, Listing]), // Add Admin, Role, Permission, Listing for guards and controllers
    forwardRef(() => ListingsModule), // Import to use ListingsService in PublicAgenciesController
    AuditModule, // Import AuditModule for audit logging
  ],
  controllers: [AgenciesController, PublicAgenciesController, UserJoinRequestsController],
  providers: [AgenciesService, AdminGuard, PermissionGuard], // Add guards
  exports: [AgenciesService],
})
export class AgenciesModule {}
