import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuditLog, Customer, AdminUser } from '@apartments/database';
import { AuditLogService } from './audit-log.service';

@Module({
  imports: [TypeOrmModule.forFeature([AuditLog, Customer, AdminUser])],
  providers: [AuditLogService],
  exports: [AuditLogService],
})
export class AuditModule {}

