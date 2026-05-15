import { Injectable, Inject, forwardRef, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ResidentialComplex, Listing, EntityStatus } from '@apartments/database';
import { ListingStatus, ListingResponse } from '@apartments/shared';
import { ListingsService } from '../listings/listings.service';
import { AuditLogService } from '../audit/audit-log.service';
import { AuditModule } from '@apartments/database';
import {
  CreateResidentialComplexDto,
  UpdateResidentialComplexDto,
} from './dto/residential-complexes.dto';

@Injectable()
export class ResidentialComplexesService {
  constructor(
    @InjectRepository(ResidentialComplex)
    private residentialComplexesRepository: Repository<ResidentialComplex>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @Inject(forwardRef(() => ListingsService))
    private listingsService: ListingsService,
    private readonly auditLogService: AuditLogService,
  ) {}

  async findAll(onlyActive: boolean = true): Promise<ResidentialComplex[]> {
    const query = this.residentialComplexesRepository.createQueryBuilder('complex');

    if (onlyActive) {
      query.where('complex.status = :status', { status: 'active' });
    }

    const complexes = await query
      .orderBy('complex.listingCount', 'DESC')
      .addOrderBy('complex.createdAt', 'DESC')
      .getMany();

    return complexes;
  }

  async findFeatured(cap?: number): Promise<ResidentialComplex[]> {
    const qb = this.residentialComplexesRepository
      .createQueryBuilder('complex')
      .where('complex.status = :status', { status: 'active' })
      .orderBy('complex.isFeatured', 'DESC')
      .addOrderBy('complex.listingCount', 'DESC')
      .addOrderBy('complex.viewCount', 'DESC');

    if (cap != null && cap > 0) {
      qb.take(cap);
    }
    const complexes = await qb.getMany();

    // Shuffle – each request returns different order; count is dynamic (from DB)
    return [...complexes].sort(() => Math.random() - 0.5);
  }

  async findOne(id: string): Promise<ResidentialComplex | null> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (complex) {
      // Increment view count
      await this.residentialComplexesRepository.update(id, {
        viewCount: complex.viewCount + 1,
      });
      complex.viewCount += 1;
    }

    return complex;
  }

  async getById(id: string): Promise<ResidentialComplex | null> {
    return this.residentialComplexesRepository.findOne({ where: { id } });
  }

  async getByOwner(ownerId: string): Promise<ResidentialComplex | null> {
    return this.residentialComplexesRepository.findOne({ where: { ownerId } });
  }

  async getComplexListings(complexId: string): Promise<ListingResponse[]> {
    // Use query builder to load all necessary relations (same as ListingsService.findAll)
    const listings = await this.listingsRepository
      .createQueryBuilder('listing')
      .where('listing.residentialComplexId = :complexId', { complexId })
      .andWhere('listing.status = :status', { status: ListingStatus.PUBLISHED })
      // Match public ListingsService.findAll: hide past-due rows even if cron has not run yet
      .andWhere('(listing.expiresAt IS NULL OR listing.expiresAt > NOW())')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect(
        'owner.agencyMemberships',
        'agencyMembership',
        'agencyMembership.isActive = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .orderBy('listing.createdAt', 'DESC')
      .getMany();

    // Convert to ListingResponse using ListingsService.toResponse
    const listingResponses = await Promise.all(
      listings.map((listing) => this.listingsService.toResponse(listing)),
    );

    return listingResponses;
  }

  async updateListingCount(complexId: string): Promise<void> {
    const count = await this.listingsRepository.count({
      where: {
        residentialComplexId: complexId,
        status: ListingStatus.PUBLISHED,
      },
    });

    await this.residentialComplexesRepository.update(complexId, {
      listingCount: count,
    });
  }

  async getComplexTrialInfo(complexId: string): Promise<{
    trialActive: boolean;
    trialExpired: boolean;
    trialStarted: boolean;
    trialStartAt?: Date;
    trialEndAt?: Date;
    trialListingQuota?: number;
    trialListingUsed?: number;
  } | null> {
    const complex = await this.residentialComplexesRepository.findOne({ where: { id: complexId } });
    if (!complex) return null;

    const now = new Date();
    const hasTrial = !!complex.trialStartAt && !!complex.trialEndAt;
    if (!hasTrial) {
      return {
        trialActive: false,
        trialExpired: false,
        trialStarted: false,
      };
    }

    const expired = complex.trialEndAt!.getTime() < now.getTime();
    const trialListingUsed = Number(
      (complex as ResidentialComplex & { trialListingUsed?: number }).trialListingUsed ?? 0,
    );
    return {
      trialActive: !expired && complex.trialIsActive === true,
      trialExpired: expired,
      trialStarted: true,
      trialStartAt: complex.trialStartAt || undefined,
      trialEndAt: complex.trialEndAt || undefined,
      trialListingQuota: complex.trialListingQuota || undefined,
      trialListingUsed,
    };
  }

  /** Increment trial listing slots consumed (never decremented when listing is deleted). */
  async incrementTrialListingUsed(complexId: string): Promise<void> {
    await this.residentialComplexesRepository.increment({ id: complexId }, 'trialListingUsed', 1);
  }

  async getComplexActiveListingCount(complexId: string): Promise<number> {
    return this.listingsRepository.count({
      where: {
        residentialComplexId: complexId,
        status: In([
          ListingStatus.PENDING,
          ListingStatus.APPROVED,
          ListingStatus.PUBLISHED,
          ListingStatus.PAYMENT_PENDING,
        ]),
      },
    });
  }

  // Admin CRUD operations
  async create(data: CreateResidentialComplexDto, adminId?: string): Promise<ResidentialComplex> {
    const complex = this.residentialComplexesRepository.create({
      ...data,
      listingCount: 0,
      viewCount: 0,
    } as Partial<ResidentialComplex>);

    const saved = await this.residentialComplexesRepository.save(complex);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.RESIDENTIAL_COMPLEXES,
        action: 'created',
        entityType: 'residential_complex',
        entityId: saved.id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async update(
    id: string,
    data: UpdateResidentialComplexDto,
    adminId?: string,
  ): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new NotFoundException('Complex not found');
    }

    // Sanitize: only allow updatable fields, exclude relations and read-only
    const allowed = [
      'name',
      'nameAz',
      'nameRu',
      'description',
      'descriptionAz',
      'descriptionRu',
      'developerName',
      'developerDescription',
      'developerDescriptionAz',
      'developerDescriptionRu',
      'logoUrl',
      'coverImageUrl',
      'images',
      'city',
      'district',
      'address',
      'lat',
      'lng',
      'totalBuildings',
      'totalApartments',
      'totalFloors',
      'elevatorsPerBlock',
      'apartmentsPerFloor',
      'apartmentTypes',
      'finishType',
      'completionYear',
      'status',
      'amenities',
      'features',
      'priceRangeMin',
      'priceRangeMax',
      'financing',
      'contactEmail',
      'contactPhone',
      'mainOfficeAddress',
      'salesOfficeAddress',
      'workingHours',
      'landmarkNearby',
      'locationDescription',
      'locationDescriptionAz',
      'locationDescriptionRu',
    ];
    const sanitized: Record<string, unknown> = {};
    for (const key of allowed) {
      if (data[key] !== undefined) sanitized[key] = data[key];
    }

    // Coerce totalFloors: DB expects number, form may send string "27" or "27-30"
    if (sanitized.totalFloors !== undefined) {
      const v = sanitized.totalFloors;
      if (typeof v === 'string') {
        const num = parseInt(String(v).split('-')[0].trim(), 10);
        sanitized.totalFloors = isNaN(num) ? undefined : num;
      }
    }

    Object.assign(complex, sanitized);

    // Keep entityStatus, ownerId, listingCount, viewCount unchanged on admin save.

    const saved = await this.residentialComplexesRepository.save(complex);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.RESIDENTIAL_COMPLEXES,
        action: 'updated',
        entityType: 'residential_complex',
        entityId: id,
        entityName: saved.name,
      });
    }
    return saved;
  }

  async delete(id: string, adminId?: string): Promise<void> {
    const complex = await this.residentialComplexesRepository.findOne({ where: { id } });
    if (!complex) throw new NotFoundException('Complex not found');
    const name = complex.name;
    await this.residentialComplexesRepository.delete(id);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.RESIDENTIAL_COMPLEXES,
        action: 'deleted',
        entityType: 'residential_complex',
        entityId: id,
        entityName: name,
      });
    }
  }

  async toggleFeatured(id: string, adminId?: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.isFeatured = !complex.isFeatured;
    const saved = await this.residentialComplexesRepository.save(complex);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.RESIDENTIAL_COMPLEXES,
        action: 'updated',
        entityType: 'residential_complex',
        entityId: id,
        entityName: complex.name,
        actionDescription: `Featured toggled to ${saved.isFeatured}`,
      });
    }
    return saved;
  }

  async updateStatus(id: string, status: string, adminId?: string): Promise<ResidentialComplex> {
    const complex = await this.residentialComplexesRepository.findOne({
      where: { id },
    });

    if (!complex) {
      throw new Error('Complex not found');
    }

    complex.status = status as ResidentialComplex['status'];
    const saved = await this.residentialComplexesRepository.save(complex);
    if (adminId) {
      await this.auditLogService.logAdminAction({
        adminId,
        module: AuditModule.RESIDENTIAL_COMPLEXES,
        action: 'updated',
        entityType: 'residential_complex',
        entityId: id,
        entityName: complex.name,
        actionDescription: `Status changed to ${status}`,
      });
    }
    return saved;
  }

  /**
   * Find kompleks by address matching, description pattern, or coordinates
   * Used for automatic listing association (bina.az style matching)
   *
   * Matching priority:
   * 1. Exact name match in title/description (highest confidence)
   * 2. Coordinate match within radius (high confidence)
   * 3. Address match with scoring (medium confidence)
   */
  async findMatchingKompleks(
    address: { city?: string; district?: string; street?: string },
    description?: string,
    coordinates?: { lat?: number; lng?: number },
  ): Promise<ResidentialComplex | null> {
    // Get all active kompleks
    const complexes = await this.residentialComplexesRepository.find({
      where: { status: 'active' },
    });

    if (complexes.length === 0) {
      return null;
    }

    // Method 1: Name matching in title/description (HIGHEST PRIORITY - bina.az style)
    // If user mentions complex name, it's almost certainly that complex
    if (description) {
      const textToSearch = description.toLowerCase();

      for (const complex of complexes) {
        // Get all name variations
        const names = [complex.name, complex.nameAz, complex.nameRu]
          .filter(Boolean)
          .map((n) => n!.toLowerCase().trim());

        for (const name of names) {
          if (name.length < 3) continue; // Skip very short names to avoid false positives

          // Exact word boundary match (more reliable)
          // Handles: "Port Baku Residence", "Port Baku", "Порт Баку"
          const nameWords = name.split(/\s+/);
          const significantWords = nameWords.filter((w) => w.length >= 3);

          if (significantWords.length >= 2) {
            // For multi-word names, check if all significant words appear
            const allWordsFound = significantWords.every((word) => textToSearch.includes(word));
            if (allWordsFound) {
              console.log(`✅ Matched complex "${complex.name}" by name in description`);
              return complex;
            }
          } else if (significantWords.length === 1 && significantWords[0].length >= 5) {
            // For single long word names, require exact match
            if (textToSearch.includes(significantWords[0])) {
              console.log(
                `✅ Matched complex "${complex.name}" by single-word name in description`,
              );
              return complex;
            }
          }
        }
      }
    }

    // Method 2: Coordinate-based matching (HIGH CONFIDENCE)
    // If listing is within the complex boundary, it's likely that complex
    if (coordinates?.lat && coordinates?.lng) {
      let closestComplex: ResidentialComplex | null = null;
      let closestDistance = Infinity;
      // Increased radius to 300m for better coverage of large complexes
      const MAX_DISTANCE_KM = 0.3;

      for (const complex of complexes) {
        if (complex.lat && complex.lng) {
          const distance = this.calculateDistance(
            coordinates.lat,
            coordinates.lng,
            complex.lat,
            complex.lng,
          );

          if (distance < MAX_DISTANCE_KM && distance < closestDistance) {
            closestDistance = distance;
            closestComplex = complex;
          }
        }
      }

      if (closestComplex) {
        console.log(
          `✅ Matched complex "${closestComplex.name}" by coordinates (${(closestDistance * 1000).toFixed(0)}m)`,
        );
        return closestComplex;
      }
    }

    // Method 3: Address matching with scoring (MEDIUM CONFIDENCE)
    // Uses fuzzy matching for Azerbaijani address variations
    if (address.city || address.district || address.street) {
      let bestMatch: ResidentialComplex | null = null;
      let bestScore = 0;
      const MIN_SCORE_THRESHOLD = 2; // Require at least city + district match

      for (const complex of complexes) {
        let score = 0;

        // City match (required for address matching)
        if (address.city && complex.city) {
          if (this.normalizeCity(address.city) === this.normalizeCity(complex.city)) {
            score += 1;
          } else {
            continue; // Skip if city doesn't match
          }
        }

        // District match with fuzzy matching
        if (address.district && complex.district) {
          if (this.matchDistrict(address.district, complex.district)) {
            score += 1;
          }
        }

        // Street/address match with fuzzy matching
        if (address.street && complex.address) {
          const streetScore = this.matchStreet(address.street, complex.address);
          if (streetScore > 0) {
            score += streetScore; // Can be 1 or 2 depending on match quality
          }
        }

        if (score > bestScore && score >= MIN_SCORE_THRESHOLD) {
          bestScore = score;
          bestMatch = complex;
        }
      }

      if (bestMatch) {
        console.log(`✅ Matched complex "${bestMatch.name}" by address (score: ${bestScore})`);
        return bestMatch;
      }
    }

    return null;
  }

  /**
   * Normalize city name for comparison
   * Handles: "Bakı", "Baki", "Баку", "Baku"
   */
  private normalizeCity(city: string): string {
    return city
      .toLowerCase()
      .trim()
      .replace(/ı/g, 'i')
      .replace(/ə/g, 'e')
      .replace(/ö/g, 'o')
      .replace(/ü/g, 'u')
      .replace(/ş/g, 's')
      .replace(/ç/g, 'c')
      .replace(/ğ/g, 'g');
  }

  /**
   * Match district names with Azerbaijani variations
   * Handles: "Yasamal", "Yasamal r.", "Yasamal rayonu", "Ясамал"
   */
  private matchDistrict(listingDistrict: string, complexDistrict: string): boolean {
    // Normalize both districts
    const normalize = (d: string) => {
      return (
        d
          .toLowerCase()
          .trim()
          // Remove common suffixes
          .replace(/\s*(rayonu|r\.|ray\.|rayon|район)\s*$/i, '')
          // Normalize Azerbaijani characters
          .replace(/ı/g, 'i')
          .replace(/ə/g, 'e')
          .replace(/ö/g, 'o')
          .replace(/ü/g, 'u')
          .replace(/ş/g, 's')
          .replace(/ç/g, 'c')
          .replace(/ğ/g, 'g')
          .trim()
      );
    };

    const normalizedListing = normalize(listingDistrict);
    const normalizedComplex = normalize(complexDistrict);

    // Exact match after normalization
    if (normalizedListing === normalizedComplex) {
      return true;
    }

    // One contains the other (for partial matches)
    if (
      normalizedListing.includes(normalizedComplex) ||
      normalizedComplex.includes(normalizedListing)
    ) {
      return true;
    }

    return false;
  }

  /**
   * Match street addresses with Azerbaijani variations
   * Returns score: 0 = no match, 1 = partial match, 2 = strong match
   * Handles: "Nizami küç.", "Nizami küçəsi", "ул. Низами", etc.
   */
  private matchStreet(listingStreet: string, complexAddress: string): number {
    // Normalize addresses
    const normalize = (s: string) => {
      return (
        s
          .toLowerCase()
          .trim()
          // Remove common street type suffixes
          .replace(
            /\s*(küçəsi|küç\.|küçesi|küçə|kuc\.|prospekti|pr\.|pros\.|улица|ул\.|проспект|пр\.)\s*/gi,
            ' ',
          )
          // Remove building/apartment numbers for matching
          .replace(/\s*\d+[a-z]?\s*(mənzil|m\.|mn\.|blok|korpus|bina)?\s*\d*\s*/gi, ' ')
          // Normalize Azerbaijani characters
          .replace(/ı/g, 'i')
          .replace(/ə/g, 'e')
          .replace(/ö/g, 'o')
          .replace(/ü/g, 'u')
          .replace(/ş/g, 's')
          .replace(/ç/g, 'c')
          .replace(/ğ/g, 'g')
          // Clean up extra spaces
          .replace(/\s+/g, ' ')
          .trim()
      );
    };

    const normalizedListing = normalize(listingStreet);
    const normalizedComplex = normalize(complexAddress);

    // Exact match after normalization
    if (normalizedListing === normalizedComplex) {
      return 2; // Strong match
    }

    // Extract significant words (3+ characters)
    const listingWords = normalizedListing.split(' ').filter((w) => w.length >= 3);
    const complexWords = normalizedComplex.split(' ').filter((w) => w.length >= 3);

    if (listingWords.length === 0 || complexWords.length === 0) {
      return 0;
    }

    // Check if main street name matches
    // Usually the street name is the longest significant word
    const mainListingWord = listingWords.reduce((a, b) => (a.length >= b.length ? a : b));
    const mainComplexWord = complexWords.reduce((a, b) => (a.length >= b.length ? a : b));

    if (mainListingWord === mainComplexWord && mainListingWord.length >= 4) {
      return 2; // Strong match - main street name matches
    }

    // Partial match - one contains the other
    if (
      normalizedListing.includes(normalizedComplex) ||
      normalizedComplex.includes(normalizedListing)
    ) {
      return 1; // Partial match
    }

    // Check if any significant words match
    const matchingWords = listingWords.filter((lw) =>
      complexWords.some((cw) => lw === cw || lw.includes(cw) || cw.includes(lw)),
    );

    if (matchingWords.length > 0) {
      return 1; // Partial match
    }

    return 0;
  }

  /**
   * Calculate distance between two coordinates using Haversine formula
   * Returns distance in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radius of the Earth in kilometers
    const dLat = this.deg2rad(lat2 - lat1);
    const dLon = this.deg2rad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.deg2rad(lat1)) *
        Math.cos(this.deg2rad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c; // Distance in km
    return distance;
  }

  private deg2rad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}
