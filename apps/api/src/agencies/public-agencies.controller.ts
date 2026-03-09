import { Controller, Get, Param, Inject, forwardRef, NotFoundException } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { AgenciesService } from './agencies.service';
import { Public } from '../auth/decorators/public.decorator';
import { ListingsService } from '../listings/listings.service';
import { ListingStatus } from '@apartments/shared';
import { Cache } from '../common/caching/cache.decorator';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Listing } from '@apartments/database';

@ApiTags('public-agencies')
@Controller('agencies')
export class PublicAgenciesController {
  constructor(
    private readonly agenciesService: AgenciesService,
    @Inject(forwardRef(() => ListingsService))
    private readonly listingsService: ListingsService,
    @InjectRepository(Listing)
    private readonly listingsRepository: Repository<Listing>,
  ) {}

  @Get()
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({ summary: 'Get all active agencies (public)' })
  async findAll() {
    return this.agenciesService.findAll(false); // Only active agencies
  }

  @Get('top')
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({ summary: 'Get top agencies by listing count (public)' })
  async getTopAgencies() {
    return this.agenciesService.getTopAgencies(12);
  }

  // MUST be before :id to avoid 'listings' matching as id
  @Get('listings/all')
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({ summary: 'Get all listings from all agency members (public)' })
  async getAllAgencyListings() {
    // Get all active agency member IDs in a single query (optimized)
    const allMemberIds = await this.agenciesService.getAllActiveAgencyMembers();

    if (allMemberIds.length === 0) {
      return { data: [], total: 0, page: 1, limit: 12, totalPages: 0 };
    }

    // Get all published listings from all agency members (dynamic count, no fixed limit)
    // Industry standard: Exclude kompleks listings from agency section (kompleks have their own section)
    const listings = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('owner.agencyMemberships', 'agencyMembership', 'agencyMembership.isActive = :isActive', { isActive: true })
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .where('listing.ownerId IN (:...memberIds)', { memberIds: allMemberIds })
      .andWhere('listing.status = :status', { status: ListingStatus.PUBLISHED })
      .andWhere('listing.residentialComplexId IS NULL') // Exclude kompleks listings
      .andWhere('(listing.expiresAt IS NULL OR listing.expiresAt > NOW())') // Exclude expired listings
      .orderBy('listing.createdAt', 'DESC')
      .getMany();

    // Transform to ListingResponse format
    const allListings = await Promise.all(listings.map((listing) => this.listingsService.toResponse(listing)));

    // Shuffle – each request returns different order when multiple exist
    const shuffled = [...allListings].sort(() => Math.random() - 0.5);

    return {
      data: shuffled,
      total: shuffled.length,
      page: 1,
      limit: shuffled.length,
      totalPages: 1,
    };
  }

  @Get(':id')
  @Public()
  @Cache(43200000) // 12 hours
  @ApiOperation({ summary: 'Get agency by ID (public)' })
  async findOne(@Param('id') id: string) {
    // Validate UUID format - reject non-UUID ids like 'my', 'top', etc.
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      throw new NotFoundException('Agency not found');
    }
    return this.agenciesService.findOne(id);
  }

  @Get(':id/listings')
  @Public()
  @Cache(300000) // Cache for 5 minutes
  @ApiOperation({ summary: 'Get all listings from an agency (all member agents)' })
  async getAgencyListings(@Param('id') id: string) {
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(id)) {
      return { data: [], total: 0, page: 1, limit: 100, totalPages: 0 };
    }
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

    // Get all published listings from all member agents in a single query (optimized)
    // Industry standard: Exclude kompleks listings from agency section (kompleks have their own section)
    const listings = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('owner.agencyMemberships', 'agencyMembership', 'agencyMembership.isActive = :isActive', { isActive: true })
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .where('listing.ownerId IN (:...memberIds)', { memberIds })
      .andWhere('listing.status = :status', { status: ListingStatus.PUBLISHED })
      .andWhere('listing.residentialComplexId IS NULL') // Exclude kompleks listings
      .andWhere('(listing.expiresAt IS NULL OR listing.expiresAt > NOW())') // Exclude expired listings
      .orderBy('listing.createdAt', 'DESC')
      .getMany();

    // Transform to ListingResponse format
    const allListings = await Promise.all(listings.map((listing) => this.listingsService.toResponse(listing)));

    return {
      data: allListings,
      total: allListings.length,
      page: 1,
      limit: 100,
      totalPages: 1,
    };
  }
}
