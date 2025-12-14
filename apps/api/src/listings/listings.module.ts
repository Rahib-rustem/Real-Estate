import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ListingsService } from './listings.service';
import { ListingsController } from './listings.controller';
import { Listing, Address, Media, Customer, AdminUser } from '@apartments/database';
import { AgenciesModule } from '../agencies/agencies.module';
import { AdminModule } from '../admin/admin.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Listing, Address, Media, Customer, AdminUser]),
    forwardRef(() => AgenciesModule), // Import AgenciesModule to use AgenciesService
    forwardRef(() => AdminModule), // Import AdminModule to use AdminService for super admin checks
  ],
  controllers: [ListingsController],
  providers: [ListingsService],
  exports: [ListingsService],
})
export class ListingsModule {}

