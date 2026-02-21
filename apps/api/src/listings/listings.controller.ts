import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Inject,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache as CacheStore } from 'cache-manager';
import {
  ApiTags,
  ApiOperation,
  ApiBearerAuth,
  ApiQuery,
  ApiResponse,
  ApiParam,
  ApiBody,
} from '@nestjs/swagger';
import { Cache } from '../common/caching/cache.decorator';
import { ListingsService } from './listings.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Public } from '../auth/decorators/public.decorator';
import { Customer, AdminUser } from '@apartments/database';
import {
  ListingResponse,
  ListingFilters,
  PaginatedResponse,
  PromotionType,
  PromotionStatus,
} from '@apartments/shared';
import { CreateListingDtoClass } from './dto/create-listing.dto';
import { UpdateListingDtoClass } from './dto/update-listing.dto';
import { PromotionService } from './services/promotion.service';
import { PaymentService } from './services/payment.service';
import { UserTierService } from './services/user-tier.service';
import { ListingPaymentService, LISTING_PAYMENT_CONFIG } from './services/listing-payment.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { AutoBoostService } from './services/auto-boost.service';
import { ListingsCacheService } from './services/listings-cache.service';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(
    private readonly listingsService: ListingsService,
    private readonly promotionService: PromotionService,
    private readonly paymentService: PaymentService,
    private readonly userTierService: UserTierService,
    private readonly expirationService: ListingExpirationService,
    private readonly autoBoostService: AutoBoostService,
    private readonly listingPaymentService: ListingPaymentService,
    private readonly listingsCacheService: ListingsCacheService,
    @Inject(CACHE_MANAGER) private readonly cacheManager: CacheStore,
  ) {}

  /** Clear homepage promotion caches so changes appear immediately */
  private async invalidatePromotionCaches(): Promise<void> {
    try {
      // Access Redis client for pattern-based key deletion
      const store = (this.cacheManager as any).store;
      if (store?.client) {
        const patterns = [
          'cache:GET:*/listings/featured*',
          'cache:GET:*/listings/vip*',
          'cache:GET:*/listings/premium*',
        ];
        for (const pattern of patterns) {
          const keys: string[] = await store.client.keys(pattern);
          if (keys.length > 0) {
            await store.client.del(keys);
          }
        }
      } else {
        // In-memory fallback: delete known key combinations
        const prefixes = ['/api/listings/featured', '/api/listings/vip', '/api/listings/premium'];
        const queryVariants = ['{}', '{"limit":"12"}'];
        for (const prefix of prefixes) {
          for (const q of queryVariants) {
            await this.cacheManager.del(`cache:GET:${prefix}:${q}:{}:`);
          }
        }
      }
    } catch (err) {
      // Non-critical — cache will expire naturally in 5 min
    }
  }

  @Get()
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({
    summary: 'Get all listings (public)',
    description:
      'Retrieves a paginated list of published listings with optional filters. Results are cached for 5 minutes.',
  })
  @ApiQuery({
    name: 'page',
    required: false,
    type: Number,
    description: 'Page number (default: 1)',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Items per page (default: 20, max: 100)',
  })
  @ApiQuery({
    name: 'search',
    required: false,
    type: String,
    description: 'Search term for title or description',
  })
  @ApiQuery({
    name: 'propertyCategory',
    required: false,
    type: String,
    description:
      'Filter by property category: all, apartments, houses, new_construction, commercial, land',
  })
  @ApiQuery({ name: 'city', required: false, type: String, description: 'Filter by city name' })
  @ApiQuery({
    name: 'minPrice',
    required: false,
    type: Number,
    description: 'Minimum price filter',
  })
  @ApiQuery({
    name: 'maxPrice',
    required: false,
    type: Number,
    description: 'Maximum price filter',
  })
  @ApiResponse({ status: 200, description: 'List of listings retrieved successfully' })
  @ApiResponse({ status: 400, description: 'Invalid query parameters' })
  async findAll(@Query() filters: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
    return this.listingsService.findAll(filters);
  }

  @Get('featured')
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({
    summary: 'Get featured/promoted listings for homepage (public)',
    description:
      'Retrieves featured listings with active promotions. Results are cached for 5 minutes.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Maximum number of listings to return (default: 12, max: 50)',
  })
  @ApiResponse({ status: 200, description: 'Featured listings retrieved successfully' })
  async getFeaturedListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getFeaturedListings(maxLimit);
  }

  @Get('vip')
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({
    summary: 'Get VIP listings (FEATURED promotions) for homepage (public)',
    description:
      'Retrieves VIP listings with FEATURED promotions. Results are cached for 5 minutes.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Maximum number of listings to return (default: 12, max: 50)',
  })
  @ApiResponse({ status: 200, description: 'VIP listings retrieved successfully' })
  async getVIPListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getVIPListings(maxLimit);
  }

  @Get('premium')
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({
    summary: 'Get Premium listings (TOP_PLACEMENT promotions) for homepage (public)',
    description:
      'Retrieves Premium listings with TOP_PLACEMENT promotions. Results are cached for 5 minutes.',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Maximum number of listings to return (default: 12, max: 50)',
  })
  @ApiResponse({ status: 200, description: 'Premium listings retrieved successfully' })
  async getPremiumListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getPremiumListings(maxLimit);
  }

  // ============================================
  // LISTING PAYMENT ENDPOINTS (bina.az model)
  // Must be BEFORE :id route to avoid conflicts
  // ============================================

  @Get('listing-pricing')
  @Public()
  @ApiOperation({
    summary: 'Get listing pricing information (public)',
    description: 'Returns current listing prices: 1 free per 30 days, then 3 AZN per listing',
  })
  async getListingPricing() {
    return {
      freeListingPeriodDays: LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS,
      listingPrice: LISTING_PAYMENT_CONFIG.LISTING_PRICE,
      description:
        'İstifadəçilər hər 30 gündə 1 pulsuz elan yerləşdirə bilər. Əlavə elanlar üçün 3 AZN ödəniş tələb olunur.',
      descriptionEn:
        'Users can post 1 free listing every 30 days. Additional listings cost 3 AZN each.',
    };
  }

  @Get('promotions/pricing')
  @Public()
  @ApiOperation({ summary: 'Get base promotion pricing (public, admin-configured, cached)' })
  async getPromotionPricingPublic() {
    return this.promotionService.getAllPromotionPricing();
  }

  @Get('my/listing-payment-status')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Check if user needs to pay for next listing',
    description:
      'Returns payment status: free listing available (1 per 30 days), agency package quota, or payment required (3 AZN)',
  })
  @ApiResponse({ status: 200, description: 'Payment status retrieved successfully' })
  async checkListingPaymentStatus(@CurrentUser() user: Customer | AdminUser) {
    return this.listingPaymentService.checkPaymentRequired(user.id);
  }

  @Get('my/listing-payment-stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get user listing payment statistics',
    description:
      'Returns total listings, paid listings count, last free listing date, next free listing availability',
  })
  async getListingPaymentStats(@CurrentUser() user: Customer | AdminUser) {
    return this.listingPaymentService.getUserListingPaymentStats(user.id);
  }

  @Post('my/process-listing-payment')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Process payment for listing creation',
    description:
      'Process payment before creating a listing. Supports: free (if available), personal_balance, agency_package',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        paymentMethod: {
          type: 'string',
          enum: ['free', 'personal_balance', 'agency_package'],
          description: 'Payment method to use',
        },
      },
      required: ['paymentMethod'],
    },
  })
  async processListingPayment(
    @CurrentUser() user: Customer | AdminUser,
    @Body()
    body: {
      paymentMethod: 'free' | 'personal_balance' | 'agency_package' | 'individual_agent_package';
    },
  ) {
    return this.listingPaymentService.processListingPayment(user.id, body.paymentMethod);
  }

  @Get(':id')
  @Public()
  @Cache(180000) // Cache for 3 minutes
  @ApiOperation({
    summary: 'Get listing by ID (public)',
    description: 'Retrieves a single listing by its ID. Results are cached for 3 minutes.',
  })
  @ApiParam({ name: 'id', type: String, description: 'Listing unique identifier (UUID)' })
  @ApiQuery({
    name: 'skipViewCount',
    required: false,
    type: Boolean,
    description: 'Skip view count increment (for metadata generation)',
  })
  @ApiResponse({ status: 200, description: 'Listing retrieved successfully' })
  @ApiResponse({ status: 404, description: 'Listing not found' })
  async findOne(
    @Param('id') id: string,
    @Query('skipViewCount') skipViewCount?: string,
  ): Promise<ListingResponse> {
    const shouldSkipViewCount = skipViewCount === 'true' || skipViewCount === '1';
    return this.listingsService.findOne(id, shouldSkipViewCount);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new listing' })
  async create(
    @CurrentUser() user: Customer | AdminUser,
    @Body() dto: CreateListingDtoClass,
  ): Promise<ListingResponse> {
    return this.listingsService.create(user.id, dto);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Update a listing',
    description:
      'Updates an existing listing. Only the listing owner or super admin can update a listing. Content is automatically sanitized and moderated.',
  })
  @ApiParam({ name: 'id', type: String, description: 'Listing unique identifier (UUID)' })
  @ApiBody({ type: UpdateListingDtoClass, description: 'Updated listing data' })
  @ApiResponse({ status: 200, description: 'Listing updated successfully' })
  @ApiResponse({ status: 403, description: 'Forbidden - not the listing owner' })
  @ApiResponse({ status: 404, description: 'Listing not found' })
  async update(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body() dto: UpdateListingDtoClass,
  ): Promise<ListingResponse> {
    return this.listingsService.update(id, user.id, dto);
  }

  @Post(':id/submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Submit listing for approval' })
  async submitForApproval(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
  ): Promise<ListingResponse> {
    return this.listingsService.submitForApproval(id, user.id);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete a listing' })
  async delete(@Param('id') id: string, @CurrentUser() user: Customer | AdminUser): Promise<void> {
    await this.listingsService.delete(id, user.id);
    await this.listingsCacheService.invalidate();
  }

  @Get('my/listings')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user listings' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'status', required: false, type: String })
  async getMyListings(
    @CurrentUser() user: Customer | AdminUser,
    @Query() filters: { page?: number; limit?: number; status?: string },
  ): Promise<PaginatedResponse<ListingResponse>> {
    return this.listingsService.findByOwner(user.id, filters);
  }

  @Post(':id/pay')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Pay for a PAYMENT_PENDING listing (deduct balance and publish)' })
  @ApiParam({ name: 'id', type: String, description: 'Listing ID' })
  async payForListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
  ): Promise<ListingResponse> {
    const listing = await this.listingPaymentService.payForListing(id, user.id);
    return this.listingsService.findOne(listing.id);
  }

  @Post(':id/renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Renew an expired listing' })
  async renewListing(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
  ): Promise<ListingResponse> {
    return this.listingsService.renewListing(user.id, id);
  }

  @Get('my/stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user listing statistics and tier limits' })
  async getUserStats(@CurrentUser() user: Customer | AdminUser) {
    return this.userTierService.getUserStats(user.id);
  }

  @Get('my/expiring-soon')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get listings expiring soon' })
  async getExpiringSoon(@CurrentUser() user: Customer | AdminUser) {
    return this.expirationService.getExpiringSoon(user.id);
  }

  @Post(':id/promote')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Promote a listing (uses service balance if available, otherwise external payment)',
  })
  async createPromotionPayment(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body()
    body: { type: PromotionType; paymentMethod?: 'bank_card' | 'portmanat' | 'personal_balance' },
  ) {
    const normalizedType =
      (PromotionType as any)[body.type as any] || (body.type as unknown as PromotionType);

    if (body.paymentMethod === 'personal_balance') {
      // User explicitly chose personal balance — pay from it (throws if insufficient)
      const promotion = await this.promotionService.tryPromoteWithPersonalBalance(
        user.id,
        id,
        normalizedType,
      );
      if (promotion) {
        await this.invalidatePromotionCaches();
        return { promotion, paidWithPersonalBalance: true };
      }
    }

    // No explicit payment method (or service_balance selected) — try service balance first
    if (!body.paymentMethod || body.paymentMethod !== 'personal_balance') {
      const promotion = await this.promotionService.tryPromoteWithServiceBalance(
        user.id,
        id,
        normalizedType,
      );
      if (promotion) {
        await this.invalidatePromotionCaches();
        return { promotion, paidWithServiceBalance: true };
      }

      // If service balance selected but insufficient, try personal balance as fallback
      const personalPromotion = await this.promotionService.tryPromoteWithPersonalBalance(
        user.id,
        id,
        normalizedType,
      );
      if (personalPromotion) {
        await this.invalidatePromotionCaches();
        return { promotion: personalPromotion, paidWithPersonalBalance: true };
      }
    }

    // All balance methods exhausted — fall back to external payment gateway
    return this.paymentService.createPromotionPaymentIntent(user.id, id, normalizedType);
  }

  @Get(':id/promotions/pricing')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get personalized promotion pricing with package discount for a listing',
  })
  async getMyPromotionPricing(@Param('id') id: string, @CurrentUser() user: Customer | AdminUser) {
    const types = [PromotionType.HIGHLIGHT, PromotionType.FEATURED, PromotionType.TOP_PLACEMENT];
    const pricing = await Promise.all(
      types.map(async (type) => {
        const result = await this.promotionService.calculatePromotionPrice(user.id, id, type);
        return { type, ...result };
      }),
    );
    return pricing;
  }

  @Get('my/promotions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all my promotions across all listings' })
  @ApiQuery({ name: 'status', required: false, enum: PromotionStatus })
  async getMyPromotions(
    @CurrentUser() user: Customer | AdminUser,
    @Query('status') status?: PromotionStatus,
  ) {
    return this.promotionService.getUserPromotions(user.id, status);
  }

  @Get('my/transactions')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get user transaction history' })
  async getTransactions(@CurrentUser() user: Customer | AdminUser) {
    return this.paymentService.getUserTransactions(user.id);
  }

  @Get(':id/promotions')
  @Public()
  @ApiOperation({ summary: 'Get active promotions for a listing' })
  async getListingPromotions(@Param('id') id: string) {
    return this.promotionService.getActivePromotions(id);
  }

  @Delete('promotions/:promotionId')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Deactivate a promotion' })
  async deactivatePromotion(
    @Param('promotionId') promotionId: string,
    @CurrentUser() user: Customer | AdminUser,
  ) {
    await this.promotionService.deactivatePromotion(user.id, promotionId);
    return { message: 'Promotion deactivated successfully' };
  }

  @Post(':id/promotions/renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Renew a promotion (uses service balance if available, then personal balance)',
  })
  async renewPromotion(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body()
    body: { type: PromotionType; paymentMethod?: 'bank_card' | 'portmanat' | 'personal_balance' },
  ) {
    const normalizedType =
      (PromotionType as any)[body.type as any] || (body.type as unknown as PromotionType);

    if (body.paymentMethod === 'personal_balance') {
      const promotion = await this.promotionService.tryPromoteWithPersonalBalance(
        user.id,
        id,
        normalizedType,
      );
      if (promotion) {
        await this.invalidatePromotionCaches();
        return { promotion, paidWithPersonalBalance: true };
      }
    }

    // Try service balance first
    const promotion = await this.promotionService.tryPromoteWithServiceBalance(
      user.id,
      id,
      normalizedType,
    );
    if (promotion) {
      await this.invalidatePromotionCaches();
      return { promotion, paidWithServiceBalance: true };
    }

    // Try personal balance as fallback
    const personalPromotion = await this.promotionService.tryPromoteWithPersonalBalance(
      user.id,
      id,
      normalizedType,
    );
    if (personalPromotion) {
      await this.invalidatePromotionCaches();
      return { promotion: personalPromotion, paidWithPersonalBalance: true };
    }

    // Fall back to external payment
    return this.paymentService.createPromotionPaymentIntent(user.id, id, normalizedType);
  }

  @Get(':id/promotions/:promotionId/boost-stats')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get boost statistics for a promotion' })
  async getPromotionBoostStats(@Param('promotionId') promotionId: string) {
    return this.autoBoostService.getBoostStats(promotionId);
  }

  @Post('promotions/:id/impression')
  @Public()
  @ApiOperation({ summary: 'Record promotion impression (when promoted listing is shown)' })
  @ApiParam({ name: 'id', type: String, description: 'Promotion ID' })
  async recordPromotionImpression(@Param('id') promotionId: string) {
    await this.promotionService.incrementImpressions(promotionId);
    return { success: true };
  }

  @Post('promotions/:id/click')
  @Public()
  @ApiOperation({ summary: 'Record promotion click (when user clicks promoted listing)' })
  @ApiParam({ name: 'id', type: String, description: 'Promotion ID' })
  async recordPromotionClick(@Param('id') promotionId: string) {
    await this.promotionService.incrementClicks(promotionId);
    return { success: true };
  }

  @Get('promotions/my/analytics')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get promotion analytics for the current user' })
  async getMyPromotionAnalytics(@CurrentUser() user: Customer | AdminUser) {
    return this.promotionService.getUserPromotionAnalytics(user.id);
  }

  @Post('promotions/bulk-calculate')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Calculate total price for bulk promotions' })
  async calculateBulkPromotionPrice(
    @CurrentUser() user: Customer | AdminUser,
    @Body() body: { items: Array<{ listingId: string; type: PromotionType }> },
  ) {
    return this.promotionService.calculateBulkPromotionPrice(user.id, body.items);
  }

  @Post('promotions/bulk-purchase')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Purchase promotions for multiple listings at once' })
  async bulkPurchasePromotions(
    @CurrentUser() user: Customer | AdminUser,
    @Body()
    body: {
      items: Array<{ listingId: string; type: PromotionType }>;
      paymentSource: 'service_balance' | 'personal_balance';
    },
  ) {
    return this.promotionService.bulkPurchasePromotions(user.id, body.items, body.paymentSource);
  }

  @Post('promotions/schedule')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Schedule a promotion to start at a future date' })
  async schedulePromotion(
    @CurrentUser() user: Customer | AdminUser,
    @Body()
    body: {
      listingId: string;
      type: PromotionType;
      scheduledStartDate: string; // ISO date string
      paymentMethod?: 'service_balance' | 'personal_balance' | 'bank_card';
    },
  ) {
    const startDate = new Date(body.scheduledStartDate);
    if (body.paymentMethod === 'bank_card') {
      return this.paymentService.createScheduledPromotionPaymentIntent(
        user.id,
        body.listingId,
        body.type,
        startDate,
      );
    }
    return this.promotionService.createScheduledPromotion(
      user.id,
      body.listingId,
      body.type,
      startDate,
      body.paymentMethod,
    );
  }

  @Get('promotions/my/scheduled')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all scheduled promotions for the current user' })
  async getMyScheduledPromotions(@CurrentUser() user: Customer | AdminUser) {
    return this.promotionService.getScheduledPromotions(user.id);
  }

  @Delete('promotions/scheduled/:id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Cancel a scheduled promotion (refunds payment)' })
  async cancelScheduledPromotion(
    @CurrentUser() user: Customer | AdminUser,
    @Param('id') promotionId: string,
  ) {
    await this.promotionService.cancelScheduledPromotion(user.id, promotionId);
    return { success: true, message: 'Planlaşdırılmış promosiya ləğv edildi' };
  }

  @Patch('promotions/:id/auto-renew')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle auto-renewal for a promotion' })
  async togglePromotionAutoRenewal(
    @CurrentUser() user: Customer | AdminUser,
    @Param('id') promotionId: string,
    @Body() body: { autoRenew: boolean },
  ) {
    return this.promotionService.toggleAutoRenewal(user.id, promotionId, body.autoRenew);
  }
}
