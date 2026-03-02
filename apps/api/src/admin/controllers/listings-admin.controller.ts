import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { ListingsService } from '../../listings/listings.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';
import { AdminUser } from '@apartments/database';
import { BulkDeleteListingsDto } from '../dto/listings-admin.dto';

@ApiTags('admin-listings')
@Controller('admin/listings')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
@ApiBearerAuth()
export class ListingsAdminController {
  constructor(private readonly listingsService: ListingsService) {}

  @Post('bulk-delete')
  @RequirePermission('listings.delete')
  @ApiOperation({ summary: 'Bulk delete listings (admin only)' })
  async bulkDelete(
    @CurrentUser() user: AdminUser,
    @Body() body: BulkDeleteListingsDto,
  ): Promise<{ deleted: number }> {
    return this.listingsService.bulkDelete(body.ids, user.id);
  }
}
