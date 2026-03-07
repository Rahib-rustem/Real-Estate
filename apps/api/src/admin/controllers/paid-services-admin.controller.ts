import { Controller, Get, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { PaidServicesAdminService } from '../services/paid-services-admin.service';

@Controller('admin/paid-services')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class PaidServicesAdminController {
  constructor(private readonly paidServicesService: PaidServicesAdminService) {}

  @Get()
  @RequirePermission('settings.manage')
  async getServiceStatuses() {
    return this.paidServicesService.checkAllServices();
  }
}
