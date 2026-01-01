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
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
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
} from '@apartments/shared';
import { CreateListingDtoClass } from './dto/create-listing.dto';
import { UpdateListingDtoClass } from './dto/update-listing.dto';
import { PromotionService } from './services/promotion.service';
import { PaymentService } from './services/payment.service';
import { UserTierService } from './services/user-tier.service';
import { ListingExpirationService } from './services/listing-expiration.service';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(
    private readonly listingsService: ListingsService,
    private readonly promotionService: PromotionService,
    private readonly paymentService: PaymentService,
    private readonly userTierService: UserTierService,
    private readonly expirationService: ListingExpirationService,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all listings (public)' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'propertyCategory', required: false, type: String, description: 'Filter by property category: all, apartments, houses, new_construction, commercial, land' })
  @ApiQuery({ name: 'city', required: false, type: String })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  async findAll(@Query() filters: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
    return this.listingsService.findAll(filters);
  }

  @Get('featured')
  @Public()
  @ApiOperation({ summary: 'Get featured/promoted listings for homepage (public)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Maximum number of listings to return (default: 12)' })
  async getFeaturedListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getFeaturedListings(maxLimit);
  }

  @Get('vip')
  @Public()
  @ApiOperation({ summary: 'Get VIP listings (TOP_PLACEMENT promotions) for homepage (public)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Maximum number of listings to return (default: 12)' })
  async getVIPListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getVIPListings(maxLimit);
  }

  @Get('premium')
  @Public()
  @ApiOperation({ summary: 'Get Premium listings (FEATURED promotions) for homepage (public)' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Maximum number of listings to return (default: 12)' })
  async getPremiumListings(@Query('limit') limit?: string): Promise<ListingResponse[]> {
    const maxLimit = limit ? parseInt(limit, 10) : 12;
    return this.listingsService.getPremiumListings(maxLimit);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get listing by ID (public)' })
  @ApiQuery({ name: 'skipViewCount', required: false, type: Boolean, description: 'Skip view count increment (for metadata generation)' })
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
  @ApiOperation({ summary: 'Update a listing' })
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
    return this.listingsService.delete(id, user.id);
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
  @ApiOperation({ summary: 'Create payment for listing promotion' })
  async createPromotionPayment(
    @Param('id') id: string,
    @CurrentUser() user: Customer | AdminUser,
    @Body() body: { type: PromotionType },
  ) {
    return this.paymentService.createPromotionPaymentIntent(user.id, id, body.type);
  }

  @Get('promotions/pricing')
  @Public()
  @ApiOperation({ summary: 'Get promotion pricing' })
  async getPromotionPricing() {
    return this.promotionService.getAllPromotionPricing();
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
}

