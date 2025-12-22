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
} from '@apartments/shared';
import { CreateListingDtoClass } from './dto/create-listing.dto';
import { UpdateListingDtoClass } from './dto/update-listing.dto';

@ApiTags('listings')
@Controller('listings')
export class ListingsController {
  constructor(private readonly listingsService: ListingsService) {}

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
}

