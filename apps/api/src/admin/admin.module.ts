import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminService } from './admin.service';
import { AdminController } from './admin.controller';
import { Listing, AuditLog, Admin, Role, Permission } from '@apartments/database';

@Module({
  imports: [TypeOrmModule.forFeature([Listing, AuditLog, Admin, Role, Permission])],
  controllers: [AdminController],
  providers: [AdminService],
  exports: [AdminService],
})
export class AdminModule {}

