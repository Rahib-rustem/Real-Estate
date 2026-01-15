import { BadRequestException, Body, Controller, Delete, Get, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { TaxonomyAdminService } from '../services/taxonomy-admin.service';
import { CreateTaxonomyItemDto } from '../dto/create-taxonomy-item.dto';
import { UpdateTaxonomyItemDto } from '../dto/update-taxonomy-item.dto';
import { TaxonomyItemType } from '@apartments/database';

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
  async createItem(@Body() payload: CreateTaxonomyItemDto) {
    return this.taxonomyService.createItem(payload);
  }

  @Put('items/:id')
  @RequirePermission('taxonomy.manage')
  async updateItem(@Param('id') id: string, @Body() payload: UpdateTaxonomyItemDto) {
    return this.taxonomyService.updateItem(id, payload);
  }

  @Delete('items/:id')
  @RequirePermission('taxonomy.manage')
  async deleteItem(@Param('id') id: string) {
    await this.taxonomyService.deleteItem(id);
    return { success: true };
  }
}
