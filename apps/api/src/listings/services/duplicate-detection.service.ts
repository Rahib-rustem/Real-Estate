import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, Not, In, Like } from 'typeorm';
import { Listing, Media } from '@apartments/database';
import { ListingStatus, PropertyCategory } from '@apartments/shared';
import { CreateListingDtoClass } from '../dto/create-listing.dto';
import { DUPLICATE_LIMITS, VALIDATION_MESSAGES } from '../../common/constants/validation.constants';

@Injectable()
export class DuplicateDetectionService {
  constructor(
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
  ) {}

  /**
   * Check for all types of duplicates
   */
  async checkDuplicates(userId: string, dto: CreateListingDtoClass): Promise<void> {
    // Check same user duplicate
    await this.checkSameUserDuplicate(userId, dto);

    // Check phone number limits
    if (dto.contactPhone) {
      await this.checkPhoneNumberLimit(dto.contactPhone);
    }

    // Check rapid creation
    await this.checkRapidCreation(userId);
  }

  /**
   * Check if user has created similar listing recently
   */
  private async checkSameUserDuplicate(
    userId: string,
    dto: CreateListingDtoClass,
  ): Promise<void> {
    const daysAgo = new Date();
    daysAgo.setDate(daysAgo.getDate() - DUPLICATE_LIMITS.DUPLICATE_CHECK_DAYS);

    // Check for exact price + category + city match
    const duplicate = await this.listingRepository.findOne({
      where: {
        ownerId: userId,
        price: dto.price,
        propertyCategory: dto.propertyCategory || PropertyCategory.ALL,
        createdAt: MoreThan(daysAgo),
        status: Not(In([ListingStatus.REJECTED, ListingStatus.ARCHIVED])),
      },
      relations: ['address'],
    });

    if (duplicate && duplicate.address?.city === dto.address.city) {
      throw new BadRequestException({
        message: VALIDATION_MESSAGES.DUPLICATE_LISTING.message,
        messageAz: VALIDATION_MESSAGES.DUPLICATE_LISTING.messageAz,
        field: 'listing',
      });
    }

    // Check for very similar title (fuzzy match)
    if (dto.title) {
      const recentListings = await this.listingRepository.find({
        where: {
          ownerId: userId,
          createdAt: MoreThan(daysAgo),
          status: Not(In([ListingStatus.REJECTED, ListingStatus.ARCHIVED])),
        },
        take: 50, // Check last 50 listings
      });

      for (const listing of recentListings) {
        if (this.areTitlesSimilar(dto.title, listing.title)) {
          throw new BadRequestException({
            message: VALIDATION_MESSAGES.DUPLICATE_LISTING.message,
            messageAz: VALIDATION_MESSAGES.DUPLICATE_LISTING.messageAz,
            field: 'listing',
          });
        }
      }
    }
  }

  /**
   * Check phone number listing limits
   */
  private async checkPhoneNumberLimit(phone: string): Promise<void> {
    // Normalize phone number (remove all non-digits)
    const normalizedPhone = phone.replace(/\D/g, '');

    if (!normalizedPhone) return;

    // Count active listings with this phone number
    const activeCount = await this.listingRepository
      .createQueryBuilder('listing')
      .where("listing.property_details->>'contactPhone' LIKE :phone", {
        phone: `%${normalizedPhone}%`,
      })
      .andWhere('listing.status IN (:...statuses)', {
        statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
      })
      .getCount();

    if (activeCount >= DUPLICATE_LIMITS.MAX_LISTINGS_PER_PHONE) {
      throw new BadRequestException({
        message: VALIDATION_MESSAGES.PHONE_LIMIT_REACHED.message,
        messageAz: VALIDATION_MESSAGES.PHONE_LIMIT_REACHED.messageAz,
        field: 'phone',
      });
    }

    // Check for rapid creation (more than X listings in 1 hour)
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - DUPLICATE_LIMITS.RAPID_CREATION_WINDOW_HOURS);

    const recentCount = await this.listingRepository
      .createQueryBuilder('listing')
      .where("listing.property_details->>'contactPhone' LIKE :phone", {
        phone: `%${normalizedPhone}%`,
      })
      .andWhere('listing.created_at > :since', { since: oneHourAgo })
      .getCount();

    if (recentCount >= DUPLICATE_LIMITS.RAPID_CREATION_LIMIT) {
      throw new BadRequestException({
        message: VALIDATION_MESSAGES.RAPID_CREATION.message,
        messageAz: VALIDATION_MESSAGES.RAPID_CREATION.messageAz,
        field: 'user',
      });
    }
  }

  /**
   * Check for rapid listing creation by user
   */
  private async checkRapidCreation(userId: string): Promise<void> {
    const oneHourAgo = new Date();
    oneHourAgo.setHours(oneHourAgo.getHours() - DUPLICATE_LIMITS.RAPID_CREATION_WINDOW_HOURS);

    const recentCount = await this.listingRepository.count({
      where: {
        ownerId: userId,
        createdAt: MoreThan(oneHourAgo),
      },
    });

    if (recentCount >= DUPLICATE_LIMITS.RAPID_CREATION_LIMIT) {
      throw new BadRequestException({
        message: VALIDATION_MESSAGES.RAPID_CREATION.message,
        messageAz: VALIDATION_MESSAGES.RAPID_CREATION.messageAz,
        field: 'user',
      });
    }
  }

  /**
   * Check for duplicate images (using image hash)
   */
  async checkDuplicateImages(imageHashes: string[]): Promise<{
    hasDuplicates: boolean;
    duplicateHashes: string[];
  }> {
    if (!imageHashes || imageHashes.length === 0) {
      return { hasDuplicates: false, duplicateHashes: [] };
    }

    // Check last 30 days for duplicate images
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const duplicates = await this.mediaRepository.find({
      where: {
        imageHash: In(imageHashes),
        createdAt: MoreThan(thirtyDaysAgo),
      },
      take: 10,
    });

    const duplicateHashes = duplicates.map(m => m.imageHash).filter(h => h) as string[];

    return {
      hasDuplicates: duplicateHashes.length > 0,
      duplicateHashes: [...new Set(duplicateHashes)], // Remove duplicates
    };
  }

  /**
   * Helper: Check if two titles are similar (fuzzy matching)
   */
  private areTitlesSimilar(title1: string, title2: string): boolean {
    const normalized1 = this.normalizeText(title1);
    const normalized2 = this.normalizeText(title2);

    // Exact match
    if (normalized1 === normalized2) {
      return true;
    }

    // Calculate similarity ratio (Levenshtein distance)
    const similarity = this.calculateSimilarity(normalized1, normalized2);

    // If similarity is > 85%, consider them similar
    return similarity > 0.85;
  }

  /**
   * Normalize text for comparison
   */
  private normalizeText(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-zəöüçşğı0-9\s]/g, '') // Remove special characters
      .replace(/\s+/g, ' '); // Normalize whitespace
  }

  /**
   * Calculate text similarity using Levenshtein distance
   */
  private calculateSimilarity(str1: string, str2: string): number {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;

    if (longer.length === 0) {
      return 1.0;
    }

    const editDistance = this.levenshteinDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
  }

  /**
   * Calculate Levenshtein distance
   */
  private levenshteinDistance(str1: string, str2: string): number {
    const matrix: number[][] = [];

    for (let i = 0; i <= str2.length; i++) {
      matrix[i] = [i];
    }

    for (let j = 0; j <= str1.length; j++) {
      matrix[0][j] = j;
    }

    for (let i = 1; i <= str2.length; i++) {
      for (let j = 1; j <= str1.length; j++) {
        if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1, // substitution
            matrix[i][j - 1] + 1, // insertion
            matrix[i - 1][j] + 1, // deletion
          );
        }
      }
    }

    return matrix[str2.length][str1.length];
  }

  /**
   * Get duplicate listings for admin review
   */
  async getPotentialDuplicates(listingId: string): Promise<Listing[]> {
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
      relations: ['address'],
    });

    if (!listing) {
      return [];
    }

    // Find similar listings by same user
    const similarListings = await this.listingRepository.find({
      where: {
        ownerId: listing.ownerId,
        id: Not(listingId),
        status: Not(In([ListingStatus.REJECTED, ListingStatus.ARCHIVED])),
      },
      relations: ['address'],
      order: { createdAt: 'DESC' },
      take: 20,
    });

    // Filter by similarity
    return similarListings.filter(similar => {
      // Check price similarity (within 10%)
      const priceDiff = Math.abs(Number(similar.price) - Number(listing.price));
      const priceThreshold = Number(listing.price) * 0.1;

      if (priceDiff > priceThreshold) {
        return false;
      }

      // Check title similarity
      if (this.areTitlesSimilar(similar.title, listing.title)) {
        return true;
      }

      // Check category + city match
      if (
        similar.propertyCategory === listing.propertyCategory &&
        similar.address?.city === listing.address?.city
      ) {
        return true;
      }

      return false;
    });
  }
}
