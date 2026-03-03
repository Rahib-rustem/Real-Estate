import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { TaxonomyAdminService } from '../services/taxonomy-admin.service';
import { CreateTaxonomyItemDto } from '../dto/create-taxonomy-item.dto';
import { UpdateTaxonomyItemDto } from '../dto/update-taxonomy-item.dto';
import { TaxonomyItemType, Customer, AdminUser } from '@apartments/database';
import { CurrentUser } from '../../auth/decorators/current-user.decorator';

@Controller('admin/taxonomy')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class TaxonomyAdminController {
  constructor(private readonly taxonomyService: TaxonomyAdminService) {}

  @Get('items')
  @RequirePermission('taxonomy.manage')
  async getItems(@Query('type') type: TaxonomyItemType) {
    if (!type || !Object.values(TaxonomyItemType).includes(type)) {
      throw new BadRequestException('Invalid taxonomy type');
    }
    return { items: await this.taxonomyService.getItems(type) };
  }

  @Post('items')
  @RequirePermission('taxonomy.manage')
  async createItem(
    @Body() payload: CreateTaxonomyItemDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.taxonomyService.createItem(payload, admin.id);
  }

  @Put('items/:id')
  @RequirePermission('taxonomy.manage')
  async updateItem(
    @Param('id') id: string,
    @Body() payload: UpdateTaxonomyItemDto,
    @CurrentUser() admin: Customer | AdminUser,
  ) {
    return this.taxonomyService.updateItem(id, payload, admin.id);
  }

  @Delete('items/:id')
  @RequirePermission('taxonomy.manage')
  async deleteItem(@Param('id') id: string, @CurrentUser() admin: Customer | AdminUser) {
    await this.taxonomyService.deleteItem(id, admin.id);
    return { success: true };
  }
}
