import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocationsService } from './locations.service';
import { LocationsController } from './locations.controller';
import { City, District, Township, MetroStation, Landmark, Admin, Role, Permission } from '@apartments/database';
import { AdminGuard } from '../admin/guards/admin.guard';
import { PermissionGuard } from '../admin/guards/permission.guard';

@Module({
  imports: [TypeOrmModule.forFeature([City, District, Township, MetroStation, Landmark, Admin, Role, Permission])],
  controllers: [LocationsController],
  providers: [LocationsService, AdminGuard, PermissionGuard],
  exports: [LocationsService],
})
export class LocationsModule {}

