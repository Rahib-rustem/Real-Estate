import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { SettingsAdminService } from '../services/settings-admin.service';
import { UpdateSettingsDto } from '../dto/update-settings.dto';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { Customer, AdminUser } from '@apartments/database';

@Controller('admin/settings')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class SettingsAdminController {
  constructor(private readonly settingsService: SettingsAdminService) {}

  @Get()
  @RequirePermission('settings.manage')
  async getSettings() {
    return this.settingsService.getSettings();
  }

  @Put()
  @RequirePermission('settings.manage')
  async updateSettings(
    @Body() payload: UpdateSettingsDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.settingsService.updateSettings(payload, admin.id);
  }
}
