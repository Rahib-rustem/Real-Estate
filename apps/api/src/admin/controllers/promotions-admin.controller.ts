import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { PromotionsAdminService } from '../services/promotions-admin.service';
import { PromotionService } from '../../listings/services/promotion.service';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard';
import { AdminGuard } from '../guards/admin.guard';
import { PermissionGuard, RequirePermission } from '../guards/permission.guard';
import { PromotionType, PromotionStatus } from '@apartments/shared';
import { UpdatePromotionPricingDto } from '../dto/update-promotion-pricing.dto';
import {
  ExtendPromotionDto,
  CreateFreePromotionDto,
  BulkDeactivatePromotionsDto,
  RenewPromotionDto,
  RefundPromotionDto,
} from '../dto/promotions-admin.dto';

@Controller('admin/promotions')
@UseGuards(JwtAuthGuard, AdminGuard, PermissionGuard)
export class PromotionsAdminController {
  constructor(
    private readonly promotionsAdminService: PromotionsAdminService,
    private readonly promotionService: PromotionService,
  ) {}

  /**
   * GET /admin/promotions
   * Get all promotions with filters and pagination
   */
  @Get()
  @RequirePermission('promotions.read')
  async getAllPromotions(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('status') status?: PromotionStatus,
    @Query('type') type?: PromotionType,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('customerId') customerId?: string,
    @Query('listingId') listingId?: string,
  ) {
    return this.promotionsAdminService.getAllPromotions({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      status,
      type,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      customerId,
      listingId,
    });
  }

  /**
   * GET /admin/promotions/analytics
   * Get promotion analytics (revenue, counts, etc.)
   */
  @Get('analytics')
  @RequirePermission('promotions.read')
  async getAnalytics(@Query('startDate') startDate?: string, @Query('endDate') endDate?: string) {
    return this.promotionsAdminService.getPromotionAnalytics(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  /**
   * GET /admin/promotions/analytics/aggregate
   * Get aggregate stats for promotions (status/type counts + impressions/clicks)
   */
  @Get('analytics/aggregate')
  @RequirePermission('promotions.read')
  async getAggregateAnalytics(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.promotionsAdminService.getPromotionAggregateStats(
      startDate ? new Date(startDate) : undefined,
      endDate ? new Date(endDate) : undefined,
    );
  }

  /**
   * GET /admin/promotions/pricing
   * Get all promotion pricing configuration
   */
  @Get('pricing')
  @RequirePermission('promotions.read')
  async getPromotionPricing() {
    return this.promotionsAdminService.getPromotionPricing();
  }

  /**
   * PUT /admin/promotions/pricing/:type
   * Update pricing for a specific promotion type (persisted to database)
   */
  @Put('pricing/:type')
  @RequirePermission('promotions.write')
  async updatePromotionPricing(
    @Param('type') type: PromotionType,
    @Body() pricing: UpdatePromotionPricingDto,
    @Request() req,
  ) {
    return this.promotionsAdminService.updatePromotionPricing(type, pricing, req.user.id);
  }

  /**
   * GET /admin/promotions/featured
   * Get all featured listings
   */
  @Get('featured')
  @RequirePermission('promotions.read')
  async getFeaturedListings(@Query('limit') limit?: string) {
    return this.promotionsAdminService.getFeaturedListings(limit ? parseInt(limit) : undefined);
  }

  /**
   * DELETE /admin/promotions/:id
   * Deactivate a promotion (admin override)
   */
  @Delete(':id')
  @RequirePermission('promotions.write')
  async deactivatePromotion(@Param('id') promotionId: string, @Request() req) {
    return this.promotionsAdminService.deactivatePromotion(promotionId, req.user.id);
  }

  /**
   * POST /admin/promotions/:id/extend
   * Extend a promotion duration
   */
  @Post(':id/extend')
  @RequirePermission('promotions.write')
  async extendPromotion(
    @Param('id') promotionId: string,
    @Body() body: ExtendPromotionDto,
    @Request() req,
  ) {
    return this.promotionsAdminService.extendPromotion(
      promotionId,
      body.additionalDays,
      req.user.id,
    );
  }

  /**
   * POST /admin/promotions/create-free
   * Create a free promotion for a user (admin gift)
   */
  @Post('create-free')
  @RequirePermission('promotions.write')
  async createFreePromotion(@Body() body: CreateFreePromotionDto, @Request() req) {
    return this.promotionsAdminService.createFreePromotion(
      body.listingId,
      body.type,
      body.durationDays,
      req.user.id,
    );
  }

  /**
   * POST /admin/promotions/bulk-deactivate
   * Deactivate multiple promotions at once
   */
  @Post('bulk-deactivate')
  @RequirePermission('promotions.write')
  async bulkDeactivatePromotions(@Body() body: BulkDeactivatePromotionsDto, @Request() req) {
    return this.promotionsAdminService.bulkDeactivatePromotions(body.promotionIds, req.user.id);
  }

  /**
   * POST /admin/promotions/expire-now
   * Manually trigger promotion expiration (for testing/admin)
   */
  @Post('expire-now')
  @RequirePermission('promotions.write')
  async expirePromotionsNow() {
    await this.promotionService.expirePromotions();
    return {
      message: 'Promotion expiration triggered successfully',
    };
  }

  /**
   * POST /admin/promotions/:id/renew
   * Renew an expired or active promotion (admin operation)
   */
  @Post(':id/renew')
  @RequirePermission('promotions.write')
  async renewPromotion(
    @Param('id') promotionId: string,
    @Body() body: RenewPromotionDto,
    @Request() req,
  ) {
    return this.promotionsAdminService.renewPromotion(
      promotionId,
      body.durationDays || 7,
      req.user.id,
    );
  }

  /**
   * POST /admin/promotions/:id/refund
   * Refund a promotion (cancel and credit back to user's balance)
   */
  @Post(':id/refund')
  @RequirePermission('promotions.write')
  async refundPromotion(
    @Param('id') promotionId: string,
    @Body() body: RefundPromotionDto,
    @Request() req,
  ) {
    return this.promotionsAdminService.refundPromotion(
      promotionId,
      body.refundType,
      body.reason,
      req.user.id,
    );
  }

  /**
   * GET /admin/promotions/refunds
   * Get promotion refund history
   */
  @Get('refunds')
  @RequirePermission('promotions.read')
  async getPromotionRefunds(
    @Query('page') page?: string,
    @Query('limit') limit?: string,
    @Query('promotionId') promotionId?: string,
    @Query('adminUserId') adminUserId?: string,
    @Query('status') status?: string,
  ) {
    return this.promotionsAdminService.getPromotionRefunds({
      page: page ? parseInt(page) : undefined,
      limit: limit ? parseInt(limit) : undefined,
      promotionId,
      adminUserId,
      status,
    });
  }
}
