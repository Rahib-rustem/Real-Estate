import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { CmsAdminService } from '../services/cms-admin.service';
import { CacheInvalidationService } from '../../common/caching/cache-invalidation.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { PageStatus, BannerStatus } from '@apartments/database';
import {
  CreatePageDto,
  UpdatePageDto,
  CreateBannerDto,
  UpdateBannerDto,
  CreateEmailTemplateDto,
  UpdateEmailTemplateDto,
  CreateSmsTemplateDto,
  UpdateSmsTemplateDto,
} from '../dto/cms-admin.dto';

@Controller('admin/cms')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class CmsAdminController {
  constructor(
    private readonly cmsService: CmsAdminService,
    private readonly cacheInvalidationService: CacheInvalidationService,
  ) {}

  // ==================== CMS PAGES ====================

  @Get('pages')
  @RequirePermission('cms.read')
  async getAllPages(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: PageStatus,
    @Query('search') search?: string,
  ) {
    return this.cmsService.getAllPages({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      search,
    });
  }

  @Get('pages/:id')
  @RequirePermission('cms.read')
  async getPageById(@Param('id') id: string) {
    return this.cmsService.getPageById(id);
  }

  @Post('pages')
  @RequirePermission('cms.write')
  async createPage(@Request() req, @Body() pageData: CreatePageDto) {
    const result = await this.cmsService.createPage(req.user.id, pageData);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Patch('pages/:id')
  @RequirePermission('cms.write')
  async updatePage(@Request() req, @Param('id') id: string, @Body() updateData: UpdatePageDto) {
    const result = await this.cmsService.updatePage(id, updateData as Record<string, unknown>, req.user.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete('pages/:id')
  @RequirePermission('cms.delete')
  async deletePage(@Request() req, @Param('id') id: string) {
    const result = await this.cmsService.deletePage(id, req.user.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Post('pages/:id/views')
  async incrementPageViews(@Param('id') id: string) {
    return this.cmsService.incrementPageViews(id);
  }

  // ==================== BANNERS ====================

  @Get('banners')
  @RequirePermission('cms.read')
  async getAllBanners(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: BannerStatus,
    @Query('position') position?: string,
  ) {
    return this.cmsService.getAllBanners({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      position,
    });
  }

  @Get('banners/position/:position')
  async getActiveBannersByPosition(@Param('position') position: string) {
    return this.cmsService.getActiveBannersByPosition(position);
  }

  @Get('banners/:id')
  @RequirePermission('cms.read')
  async getBannerById(@Param('id') id: string) {
    return this.cmsService.getBannerById(id);
  }

  @Post('banners')
  @RequirePermission('cms.write')
  async createBanner(@Request() req, @Body() bannerData: CreateBannerDto) {
    const result = await this.cmsService.createBanner(req.user.id, bannerData);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Patch('banners/:id')
  @RequirePermission('cms.write')
  async updateBanner(@Request() req, @Param('id') id: string, @Body() updateData: UpdateBannerDto) {
    const result = await this.cmsService.updateBanner(id, updateData as Record<string, unknown>, req.user.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Delete('banners/:id')
  @RequirePermission('cms.delete')
  async deleteBanner(@Request() req, @Param('id') id: string) {
    const result = await this.cmsService.deleteBanner(id, req.user.id);
    await this.cacheInvalidationService.invalidate();
    return result;
  }

  @Post('banners/:id/click')
  async incrementBannerClicks(@Param('id') id: string) {
    return this.cmsService.incrementBannerClicks(id);
  }

  @Post('banners/:id/impression')
  async incrementBannerImpressions(@Param('id') id: string) {
    return this.cmsService.incrementBannerImpressions(id);
  }

  // ==================== EMAIL TEMPLATES ====================

  @Get('email-templates')
  @RequirePermission('cms.read')
  async getAllEmailTemplates(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.cmsService.getAllEmailTemplates({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      type,
      isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
    });
  }

  @Get('email-templates/:id')
  @RequirePermission('cms.read')
  async getEmailTemplateById(@Param('id') id: string) {
    return this.cmsService.getEmailTemplateById(id);
  }

  @Post('email-templates')
  @RequirePermission('cms.write')
  async createEmailTemplate(@Request() req, @Body() templateData: CreateEmailTemplateDto) {
    return this.cmsService.createEmailTemplate(req.user.id, templateData);
  }

  @Patch('email-templates/:id')
  @RequirePermission('cms.write')
  async updateEmailTemplate(
    @Request() req,
    @Param('id') id: string,
    @Body() updateData: UpdateEmailTemplateDto,
  ) {
    return this.cmsService.updateEmailTemplate(
      id,
      updateData as Record<string, unknown>,
      req.user.id,
    );
  }

  @Delete('email-templates/:id')
  @RequirePermission('cms.delete')
  async deleteEmailTemplate(@Request() req, @Param('id') id: string) {
    return this.cmsService.deleteEmailTemplate(id, req.user.id);
  }

  @Post('email-templates/:id/use')
  @RequirePermission('cms.write')
  async incrementEmailTemplateUsage(@Param('id') id: string) {
    return this.cmsService.incrementEmailTemplateUsage(id);
  }

  // ==================== SMS TEMPLATES ====================

  @Get('sms-templates')
  @RequirePermission('cms.read')
  async getAllSmsTemplates(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('type') type?: string,
    @Query('isActive') isActive?: string,
  ) {
    return this.cmsService.getAllSmsTemplates({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      type,
      isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
    });
  }

  @Get('sms-templates/:id')
  @RequirePermission('cms.read')
  async getSmsTemplateById(@Param('id') id: string) {
    return this.cmsService.getSmsTemplateById(id);
  }

  @Post('sms-templates')
  @RequirePermission('cms.write')
  async createSmsTemplate(@Request() req, @Body() templateData: CreateSmsTemplateDto) {
    return this.cmsService.createSmsTemplate(req.user.id, templateData);
  }

  @Patch('sms-templates/:id')
  @RequirePermission('cms.write')
  async updateSmsTemplate(
    @Request() req,
    @Param('id') id: string,
    @Body() updateData: UpdateSmsTemplateDto,
  ) {
    return this.cmsService.updateSmsTemplate(
      id,
      updateData as Record<string, unknown>,
      req.user.id,
    );
  }

  @Delete('sms-templates/:id')
  @RequirePermission('cms.delete')
  async deleteSmsTemplate(@Request() req, @Param('id') id: string) {
    return this.cmsService.deleteSmsTemplate(id, req.user.id);
  }

  @Post('sms-templates/:id/use')
  @RequirePermission('cms.write')
  async incrementSmsTemplateUsage(@Param('id') id: string) {
    return this.cmsService.incrementSmsTemplateUsage(id);
  }

  // ==================== STATISTICS ====================

  @Get('statistics')
  @RequirePermission('cms.read')
  async getCmsStatistics() {
    return this.cmsService.getCmsStatistics();
  }
}
