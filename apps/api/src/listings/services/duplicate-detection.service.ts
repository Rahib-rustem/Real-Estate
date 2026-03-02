import { Injectable, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, Not, In } from 'typeorm';
import { Listing, Media } from '@apartments/database';
import { ListingStatus, PropertyCategory } from '@apartments/shared';
import { CreateListingDtoClass } from '../dto/create-listing.dto';
import { DUPLICATE_LIMITS, VALIDATION_MESSAGES } from '../../common/constants/validation.constants';

import { getErrorMessage } from '../../common/types/errors.types';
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
   * Returns rejection reason if duplicate found, null otherwise
   * This allows listing to be created with REJECTED status instead of throwing error
   */
  async checkDuplicates(userId: string, dto: CreateListingDtoClass): Promise<string | null> {
    try {
      // Check same user duplicate
      await this.checkSameUserDuplicate(userId, dto);

      // Check phone number limits
      if (dto.contactPhone) {
        await this.checkPhoneNumberLimit(dto.contactPhone);
        // Check for same phone + similar property data (even with different price)
        await this.checkSimilarPropertyDuplicate(dto.contactPhone, dto);
      }

      // Check rapid creation
      await this.checkRapidCreation(userId);

      return null; // No duplicates found
    } catch (error: unknown) {
      // If duplicate found, return rejection reason instead of throwing
      if (error instanceof BadRequestException) {
        // NestJS BadRequestException stores the object in getResponse()
        try {
          const response = error.getResponse();
          if (response && typeof response === 'object') {
            const responseObj = response as { messageAz?: string; message?: string | { messageAz?: string } };
            // PRIORITY 1: Check for messageAz directly in response (Azerbaijani first!)
            if (responseObj.messageAz) {
              return responseObj.messageAz;
            }
            // PRIORITY 2: Check if message is an object with messageAz
            if (
              responseObj.message &&
              typeof responseObj.message === 'object' &&
              responseObj.message.messageAz
            ) {
              return responseObj.message.messageAz;
            }
            // PRIORITY 3: Only use English message as last resort
            if (responseObj.message && typeof responseObj.message === 'string') {
              return responseObj.message;
            }
          }
        } catch (e) {
          // If getResponse() fails, try getErrorMessage(error)
        }

        // Fallback: try getErrorMessage(error) directly
        const errorMessage = getErrorMessage(error);
        if (errorMessage && typeof errorMessage === 'object' && errorMessage !== null) {
          const messageObj = errorMessage as { messageAz?: string };
          return messageObj.messageAz || getErrorMessage(messageObj);
        } else if (errorMessage && typeof errorMessage === 'string') {
          return errorMessage;
        }
        return 'Oxşar elan tapıldı';
      }
      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Check if user has created similar listing recently
   */
  private async checkSameUserDuplicate(userId: string, dto: CreateListingDtoClass): Promise<void> {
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
   * Check for same phone + similar property data (industry standard: one listing per property per phone)
   */
  private async checkSimilarPropertyDuplicate(
    phone: string,
    dto: CreateListingDtoClass,
  ): Promise<void> {
    // Normalize phone number
    const normalizedPhone = phone.replace(/\D/g, '');
    if (!normalizedPhone) {
      console.log('⚠️ checkSimilarPropertyDuplicate: No normalized phone number');
      return;
    }

    console.log(
      `🔍 checkSimilarPropertyDuplicate: Checking phone ${normalizedPhone} for duplicates`,
    );

    // Industry standard: Check ALL active listings (not just last 30 days)
    // One phone number = One active listing per property
    // Find all active listings with this phone number
    // Optimized: Build phone variants array and use efficient query
    const phoneVariants: string[] = [normalizedPhone]; // Full number: 994556023437
    if (normalizedPhone.length >= 9) {
      phoneVariants.push(normalizedPhone.slice(-9)); // Last 9 digits: 556023437
    }
    if (normalizedPhone.length >= 8) {
      phoneVariants.push(normalizedPhone.slice(-8)); // Last 8 digits: 56023437
    }

    // Build optimized query with dynamic phone matching
    const queryBuilder = this.listingRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .andWhere('listing.status IN (:...statuses)', {
        statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
      });

    // Build phone matching conditions dynamically
    const phoneParams: Record<string, string> = {};
    const phoneConditions = phoneVariants
      .map((variant, index) => {
        const paramName = `phone${index + 1}`;
        phoneParams[paramName] = `%${variant}%`;
        return `listing.property_details->>'contactPhone' LIKE :${paramName}`;
      })
      .join(' OR ');

    queryBuilder.andWhere(`(${phoneConditions})`, phoneParams);

    const existingListings = await queryBuilder.getMany();

    console.log(
      `🔍 Found ${existingListings.length} existing listings with phone ${normalizedPhone}`,
    );

    // Pre-compute new details once (optimization: avoid repeated object creation)
    const newDetails = {
      roomCount: dto.roomCount,
      area: dto.area,
      city: dto.address?.city?.toLowerCase().trim(),
      district: ((dto as CreateListingDtoClass & { district?: string }).district || dto.address?.district)?.toLowerCase().trim(),
      category: dto.propertyCategory,
    };

    // Check each existing listing for similarity
    for (const existing of existingListings) {
      const existingDetails = (existing.propertyDetails as { roomCount?: number; area?: number; contactPhone?: string } | null) ?? {};

      console.log(`🔍 Comparing with existing listing ${existing.id}:`, {
        existing: {
          roomCount: existingDetails?.roomCount,
          area: existingDetails?.area,
          city: existing.address?.city,
          district: existing.address?.district,
          category: existing.propertyCategory,
        },
        new: {
          roomCount: newDetails.roomCount,
          area: newDetails.area,
          city: newDetails.city,
          district: newDetails.district,
          category: newDetails.category,
        },
      });

      // Check if property details are similar
      let similarityScore = 0;
      let matchingFields = 0;

      // 1. Room count must match exactly
      if (existingDetails?.roomCount && newDetails.roomCount) {
        if (existingDetails.roomCount === newDetails.roomCount) {
          similarityScore += 1;
          matchingFields++;
        }
      } else if (!existingDetails?.roomCount && !newDetails.roomCount) {
        similarityScore += 1;
        matchingFields++;
      }

      // 2. Area must be within 5% (similar property)
      if (existingDetails?.area && newDetails.area) {
        const areaDiff = Math.abs(existingDetails.area - newDetails.area);
        const areaThreshold = Math.max(existingDetails.area, newDetails.area) * 0.05; // 5%
        if (areaDiff <= areaThreshold) {
          similarityScore += 1;
          matchingFields++;
        }
      } else if (!existingDetails?.area && !newDetails.area) {
        similarityScore += 1;
        matchingFields++;
      }

      // 3. City must match (optimized: already normalized in newDetails)
      const existingCity = existing.address?.city?.toLowerCase().trim();
      if (existingCity && newDetails.city) {
        if (existingCity === newDetails.city) {
          similarityScore += 1;
          matchingFields++;
        }
      }

      // 4. District should match (optimized: already normalized in newDetails)
      if (existing.address?.district && newDetails.district) {
        const existingDistrict = existing.address.district.toLowerCase().trim();
        if (
          existingDistrict === newDetails.district ||
          existingDistrict.includes(newDetails.district) ||
          newDetails.district.includes(existingDistrict)
        ) {
          similarityScore += 0.8; // Partial match
          matchingFields++;
        }
      }

      // 5. Category must match
      if (existing.propertyCategory === newDetails.category) {
        similarityScore += 1;
        matchingFields++;
      }

      // Critical fields: same property = same room count, area (~5%), city, AND district (location)
      // Different district = different property — do not treat as duplicate even if same phone.
      const roomCountMatch =
        existingDetails?.roomCount &&
        newDetails.roomCount &&
        existingDetails.roomCount === newDetails.roomCount;
      const areaMatch =
        existingDetails?.area &&
        newDetails.area &&
        Math.abs(existingDetails.area - newDetails.area) <=
          Math.max(existingDetails.area, newDetails.area) * 0.05;
      const cityMatch = existing.address?.city?.toLowerCase().trim() === newDetails.city;
      const existingDistrict = existing.address?.district?.toLowerCase().trim() || '';
      const newDistrict = newDetails.district || '';
      const districtMatch =
        existingDistrict === newDistrict ||
        (existingDistrict &&
          newDistrict &&
          (existingDistrict.includes(newDistrict) || newDistrict.includes(existingDistrict)));
      const bothDistrictsEmpty = !existingDistrict && !newDistrict;

      const criticalFieldsMatch =
        roomCountMatch && areaMatch && cityMatch && (districtMatch || bothDistrictsEmpty);

      console.log(`🔍 Similarity check result for listing ${existing.id}:`, {
        similarityScore,
        matchingFields,
        roomCountMatch,
        areaMatch,
        cityMatch,
        districtMatch: districtMatch || bothDistrictsEmpty,
        isDuplicate: criticalFieldsMatch,
      });

      // Only treat as duplicate when same property: room + area + city + district (or both districts empty).
      // This avoids blocking different properties (different location/images) that share the same phone.
      if (criticalFieldsMatch) {
        console.log(
          `❌ DUPLICATE DETECTED! Listing ${existing.id} matches new listing (same property: room+area+city+district)`,
        );
        throw new BadRequestException({
          message:
            'A similar listing with this phone number already exists. Please edit your existing listing or use promotions to boost it.',
          messageAz:
            'Bu telefon nömrəsi ilə artıq oxşar elan var. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yuxarıda göstərmək üçün promosiyondan istifadə edin.',
          field: 'listing',
        });
      }
    }

    console.log(`✅ No duplicates found for phone ${normalizedPhone}`);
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
   * This should be called when images are uploaded, before listing approval
   */
  async checkDuplicateImages(
    imageHashes: string[],
    phoneNumber?: string,
    excludeListingId?: string, // Exclude current listing from duplicate check
  ): Promise<{
    hasDuplicates: boolean;
    duplicateHashes: string[];
    duplicateListings?: Listing[];
  }> {
    if (!imageHashes || imageHashes.length === 0) {
      console.log('⚠️ checkDuplicateImages: No image hashes provided');
      return { hasDuplicates: false, duplicateHashes: [] };
    }

    console.log(
      `🔍 checkDuplicateImages: Checking ${imageHashes.length} hashes, phone: ${phoneNumber || 'N/A'}, excludeListingId: ${excludeListingId || 'N/A'}`,
    );

    // Industry standard: Check ALL active listings (not just last 30 days)
    // Same images = Same property = Duplicate listing
    // Find all media with matching hashes from active listings
    let query = this.mediaRepository
      .createQueryBuilder('media')
      .leftJoinAndSelect('media.listing', 'listing')
      .where('media.imageHash IN (:...hashes)', { hashes: imageHashes })
      .andWhere('listing.status IN (:...statuses)', {
        statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
      });

    // Exclude current listing if provided
    if (excludeListingId) {
      query = query.andWhere('listing.id != :excludeListingId', { excludeListingId });
    }

    const duplicates = await query.getMany();

    console.log(
      `🔍 Found ${duplicates.length} media records with matching hashes (excluding listing ${excludeListingId || 'none'})`,
    );

    const duplicateHashes = duplicates.map((m) => m.imageHash).filter((h) => h) as string[];
    console.log(`🔍 Unique duplicate hashes: ${duplicateHashes.length}`);

    // If same phone number, get the listings that use these images
    let duplicateListings: Listing[] = [];
    if (phoneNumber && duplicates.length > 0) {
      const normalizedPhone = phoneNumber.replace(/\D/g, '');
      console.log(`🔍 Normalized phone: ${normalizedPhone}`);
      const listingIds = duplicates.map((m) => m.listingId).filter((id) => id) as string[];
      console.log(`🔍 Listing IDs with duplicate images: ${listingIds.join(', ')}`);

      if (listingIds.length > 0) {
        let listingQuery = this.listingRepository
          .createQueryBuilder('listing')
          .where('listing.id IN (:...ids)', { ids: listingIds })
          .andWhere("listing.property_details->>'contactPhone' LIKE :phone", {
            phone: `%${normalizedPhone}%`,
          })
          .andWhere('listing.status IN (:...statuses)', {
            statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
          });

        // Exclude current listing if provided
        if (excludeListingId) {
          listingQuery = listingQuery.andWhere('listing.id != :excludeListingId', {
            excludeListingId,
          });
        }

        duplicateListings = await listingQuery.getMany();

        console.log(
          `🔍 Found ${duplicateListings.length} listings with same phone and duplicate images (excluding ${excludeListingId || 'none'})`,
        );
        duplicateListings.forEach((listing) => {
          const listingPhone = (listing.propertyDetails as { contactPhone?: string } | null)?.contactPhone;
          console.log(`  - Listing ${listing.id}: phone=${listingPhone}, status=${listing.status}`);
        });
      }
    } else if (duplicates.length > 0) {
      // Even without phone number, if we have duplicate hashes, we should report them
      // Bina.az rule: Same images = Duplicate listing (regardless of phone number)
      const listingIds = duplicates.map((m) => m.listingId).filter((id) => id) as string[];
      let listingQuery = this.listingRepository
        .createQueryBuilder('listing')
        .where('listing.id IN (:...ids)', { ids: listingIds })
        .andWhere('listing.status IN (:...statuses)', {
          statuses: [ListingStatus.PUBLISHED, ListingStatus.PENDING, ListingStatus.APPROVED],
        });

      // Exclude current listing if provided
      if (excludeListingId) {
        listingQuery = listingQuery.andWhere('listing.id != :excludeListingId', {
          excludeListingId,
        });
      }

      duplicateListings = await listingQuery.getMany();
      console.log(
        `🔍 Found ${duplicateListings.length} listings with duplicate images (no phone filter, excluding ${excludeListingId || 'none'})`,
      );

      // If phone number was provided but no matches found, log warning
      // This might indicate phone number format mismatch or missing hashes in existing listings
      if (phoneNumber && duplicateListings.length === 0 && duplicates.length > 0) {
        console.warn(
          `⚠️ Found ${duplicates.length} duplicate image hashes but no matching listings with phone ${phoneNumber}`,
        );
        console.warn(
          `⚠️ This might indicate existing listing images don't have hashes yet. Listing IDs with duplicate images: ${listingIds.join(', ')}`,
        );
      }
    }

    const result = {
      hasDuplicates: duplicateHashes.length > 0,
      duplicateHashes: [...new Set(duplicateHashes)],
      duplicateListings,
    };

    console.log(
      `🔍 checkDuplicateImages result: hasDuplicates=${result.hasDuplicates}, duplicateListings=${result.duplicateListings?.length || 0}`,
    );

    return result;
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
    return similarListings.filter((similar) => {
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
