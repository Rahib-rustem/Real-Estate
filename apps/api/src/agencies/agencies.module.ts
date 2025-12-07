import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AgenciesService } from './agencies.service';
import { AgenciesController } from './agencies.controller';
import { PublicAgenciesController } from './public-agencies.controller';
import { UserJoinRequestsController } from './user-join-requests.controller';
import { Agency, AgencyMember, Customer, Admin, AgencyJoinRequest } from '@apartments/database';
import { ListingsModule } from '../listings/listings.module';
import { AdminGuard } from '../admin/guards/admin.guard';

@Module({
  imports: [
    TypeOrmModule.forFeature([Agency, AgencyMember, Customer, Admin, AgencyJoinRequest]), // Add Admin for AdminGuard, AgencyJoinRequest for join requests
    forwardRef(() => ListingsModule), // Import to use ListingsService in PublicAgenciesController
  ],
  controllers: [AgenciesController, PublicAgenciesController, UserJoinRequestsController],
  providers: [AgenciesService, AdminGuard], // Add AdminGuard provider
  exports: [AgenciesService],
})
export class AgenciesModule {}

