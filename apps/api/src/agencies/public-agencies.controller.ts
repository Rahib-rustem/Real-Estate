import { Controller, Get, Param, Inject, forwardRef } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { Public } from '../auth/decorators/public.decorator';
import { ListingsService } from '../listings/listings.service';
import { ListingStatus } from '@apartments/shared';

@ApiTags('public-agencies')
@Controller('agencies')
export class PublicAgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
    @Inject(forwardRef(() => ListingsService))
    private readonly listingsService: ListingsService,
  ) {}

  @Get()
  @Public()
  @ApiOperation({ summary: 'Get all active agencies (public)' })
  async findAll() {
    return this.agenciesService.findAll(false); // Only active agencies
  }

  @Get('top')
  @Public()
  @ApiOperation({ summary: 'Get top agencies by listing count (public)' })
  async getTopAgencies() {
    return this.agenciesService.getTopAgencies(12);
  }

  @Get(':id')
  @Public()
  @ApiOperation({ summary: 'Get agency by ID (public)' })
  async findOne(@Param('id') id: string) {
    return this.agenciesService.findOne(id);
  }

  @Get('listings/all')
  @Public()
  @ApiOperation({ summary: 'Get all listings from all agency members (public)' })
  async getAllAgencyListings() {
    // Get all active agencies
    const agencies = await this.agenciesService.findAll(false);

    // Get all members from all agencies
    const allMemberIds: string[] = [];
    for (const agency of agencies) {
      const members = await this.agenciesService.getAgencyMembers(agency.id);
      allMemberIds.push(...members.map((m) => m.customerId));
    }

    if (allMemberIds.length === 0) {
      return { data: [], total: 0, page: 1, limit: 100, totalPages: 0 };
    }

    // Get all published listings from all agency members
    // Bina.az rule: Exclude kompleks listings from agency section (kompleks have their own section)
    const allListings = [];
    for (const memberId of allMemberIds) {
      const response = await this.listingsService.findAll({
        ownerId: memberId,
        status: ListingStatus.PUBLISHED,
        page: 1,
        limit: 1000,
        residentialComplexId: null, // Exclude kompleks listings - they belong to kompleks section, not agency section
      });
      allListings.push(...response.data);
    }

    // Sort by most recent
    allListings.sort((a, b) => {
      const dateA = new Date(b.createdAt).getTime();
      const dateB = new Date(a.createdAt).getTime();
      return dateA - dateB;
    });

    return {
      data: allListings.slice(0, 12), // Return max 12 listings
      total: allListings.length,
      page: 1,
      limit: 12,
      totalPages: 1,
    };
  }

  @Get(':id/listings')
  @Public()
  @ApiOperation({ summary: 'Get all listings from an agency (all member agents)' })
  async getAgencyListings(@Param('id') id: string) {
    const agency = await this.agenciesService.findOne(id);
    if (!agency || !agency.isActive) {
      return { data: [], total: 0, page: 1, limit: 100, totalPages: 0 };
    }

    // Get all active members of the agency
    const members = await this.agenciesService.getAgencyMembers(id);
    const memberIds = members.map((m) => m.customerId);

    if (memberIds.length === 0) {
      return { data: [], total: 0, page: 1, limit: 100, totalPages: 0 };
    }

    // Get all published listings from all member agents
    // Bina.az rule: Exclude kompleks listings from agency section (kompleks have their own section)
    // Note: We need to modify getListings to support multiple ownerIds
    // For now, we'll fetch listings for each member and combine
    const allListings = [];
    for (const memberId of memberIds) {
      const response = await this.listingsService.findAll({
        ownerId: memberId,
        status: ListingStatus.PUBLISHED,
        page: 1,
        limit: 1000,
        residentialComplexId: null, // Exclude kompleks listings - they belong to kompleks section, not agency section
      });
      allListings.push(...response.data);
    }

    return {
      data: allListings,
      total: allListings.length,
      page: 1,
      limit: 100,
      totalPages: 1,
    };
  }
}
