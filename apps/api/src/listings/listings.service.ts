import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, Address, Media } from '@apartments/database';
import {
  CreateListingDto,
  UpdateListingDto,
  ListingResponse,
  ListingFilters,
  PaginatedResponse,
  ListingStatus,
  PropertyCategory,
} from '@apartments/shared';
import { Customer } from '@apartments/database';

@Injectable()
export class ListingsService {
  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Address)
    private addressesRepository: Repository<Address>,
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
  ) {}

  async create(userId: string, dto: CreateListingDto): Promise<ListingResponse> {
    // Create address first
    const address = this.addressesRepository.create({
      ...dto.address,
    });
    const savedAddress = await this.addressesRepository.save(address);

    // Create listing with PENDING status so it appears in moderation queue
    const listing = this.listingsRepository.create({
      ownerId: userId,
      title: dto.title,
      description: dto.description,
      price: dto.price,
      listingType: dto.listingType,
      propertyCategory: dto.propertyCategory,
      addressId: savedAddress.id,
      status: ListingStatus.PENDING,
    });

    const savedListing = await this.listingsRepository.save(listing);

    return this.findOne(savedListing.id);
  }

  async findAll(filters: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100);
    const skip = (page - 1) * limit;

    const queryBuilder = this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner');

    // Apply filters
    if (filters.status) {
      queryBuilder.andWhere('listing.status = :status', { status: filters.status });
    }

    // Filter by property category (skip if 'all' or undefined)
    if (filters.propertyCategory && filters.propertyCategory !== PropertyCategory.ALL) {
      queryBuilder.andWhere('listing.propertyCategory = :propertyCategory', {
        propertyCategory: filters.propertyCategory,
      });
    }

    if (filters.minPrice) {
      queryBuilder.andWhere('listing.price >= :minPrice', { minPrice: filters.minPrice });
    }

    if (filters.maxPrice) {
      queryBuilder.andWhere('listing.price <= :maxPrice', { maxPrice: filters.maxPrice });
    }

    if (filters.city) {
      queryBuilder.andWhere('address.city = :city', { city: filters.city });
    }

    if (filters.region) {
      queryBuilder.andWhere('address.region = :region', { region: filters.region });
    }

    if (filters.country) {
      queryBuilder.andWhere('address.country = :country', { country: filters.country });
    }

    if (filters.search) {
      queryBuilder.andWhere(
        '(listing.title ILIKE :search OR listing.description ILIKE :search)',
        { search: `%${filters.search}%` },
      );
    }

    // Only show published listings for public
    if (!filters.status) {
      queryBuilder.andWhere('listing.status = :publishedStatus', {
        publishedStatus: ListingStatus.PUBLISHED,
      });
    }

    // Sorting
    const sortBy = filters.sortBy || 'createdAt';
    const sortOrder = filters.sortOrder || 'desc';
    queryBuilder.orderBy(`listing.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');

    // Pagination
    queryBuilder.skip(skip).take(limit);

    const [listings, total] = await queryBuilder.getManyAndCount();

    return {
      data: listings.map((listing) => this.toResponse(listing)),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findOne(id: string): Promise<ListingResponse> {
    const listing = await this.listingsRepository.findOne({
      where: { id },
      relations: ['address', 'media', 'owner', 'promotions'],
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    return this.toResponse(listing);
  }

  async update(
    id: string,
    userId: string,
    dto: UpdateListingDto,
  ): Promise<ListingResponse> {
    const listing = await this.listingsRepository.findOne({
      where: { id },
      relations: ['address'],
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Check ownership
    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only update your own listings');
    }

    // Update listing fields
    if (dto.title) listing.title = dto.title;
    if (dto.description) listing.description = dto.description;
    if (dto.price) listing.price = dto.price;
    if (dto.propertyCategory !== undefined) listing.propertyCategory = dto.propertyCategory;

    // Update address if provided
    if (dto.address && listing.address) {
      Object.assign(listing.address, dto.address);
      await this.addressesRepository.save(listing.address);
    }

    const updated = await this.listingsRepository.save(listing);
    return this.findOne(updated.id);
  }

  async submitForApproval(id: string, userId: string): Promise<ListingResponse> {
    const listing = await this.listingsRepository.findOne({ where: { id } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only submit your own listings');
    }

    if (listing.status !== ListingStatus.DRAFT) {
      throw new BadRequestException('Only draft listings can be submitted');
    }

    listing.status = ListingStatus.PENDING;
    const updated = await this.listingsRepository.save(listing);
    return this.findOne(updated.id);
  }

  async approveListing(id: string): Promise<ListingResponse> {
    const listing = await this.listingsRepository.findOne({ where: { id } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.status !== ListingStatus.PENDING) {
      throw new BadRequestException('Only pending listings can be approved');
    }

    // Approve and immediately publish
    listing.status = ListingStatus.PUBLISHED;
    listing.publishedAt = new Date();
    const updated = await this.listingsRepository.save(listing);
    return this.findOne(updated.id);
  }

  async rejectListing(id: string, reason: string): Promise<ListingResponse> {
    const listing = await this.listingsRepository.findOne({ where: { id } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.status !== ListingStatus.PENDING) {
      throw new BadRequestException('Only pending listings can be rejected');
    }

    listing.status = ListingStatus.REJECTED;
    const updated = await this.listingsRepository.save(listing);
    // In a real app, you'd store the rejection reason somewhere
    return this.findOne(updated.id);
  }

  async delete(id: string, userId: string): Promise<void> {
    const listing = await this.listingsRepository.findOne({ where: { id } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only delete your own listings');
    }

    await this.listingsRepository.remove(listing);
  }

  private toResponse(listing: Listing): ListingResponse {
    return {
      ...listing,
      address: listing.address,
      media: listing.media || [],
      promotions: listing.promotions || [],
      owner: listing.owner,
    } as ListingResponse;
  }
}

