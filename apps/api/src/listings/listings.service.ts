import {
  Injectable,
  Logger,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  Inject,
  forwardRef,
} from '@nestjs/common';
import { SanitizeService } from '../common/sanitization/sanitize.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import {
  Listing,
  Address,
  Media,
  Customer,
  AdminUser,
  MetroStation,
  Landmark,
  PackageType,
} from '@apartments/database';
import { AgenciesService } from '../agencies/agencies.service';
import { AdminService } from '../admin/admin.service';
import {
  CreateListingDto,
  UpdateListingDto,
  ListingResponse,
  ListingFilters,
  PaginatedResponse,
  ListingStatus,
  PropertyCategory,
  ValidationSeverity,
  PromotionType,
  UserTier,
  PropertyDetails,
} from '@apartments/shared';
import { CreateListingDtoClass } from './dto/create-listing.dto';
import { ListingValidationService } from './services/listing-validation.service';
import { UserTierService } from './services/user-tier.service';
import { DuplicateDetectionService } from './services/duplicate-detection.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { PromotionService } from './services/promotion.service';
import { FreeModerationService } from './services/free-moderation.service';
import { ResidentialComplexesService } from '../residential-complexes/residential-complexes.service';
import { NotificationService } from '../notifications/notification.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { AuditLogService } from '../audit/audit-log.service';
import { AuditModule as AuditModuleEnum, AuditAction, ActorType } from '@apartments/database';
import { BalanceService } from '../packages/balance.service';
import { PersonalAccountService } from '../packages/personal-account.service';
import { UserPackageService } from '../packages/user-package.service';
import { Request } from 'express';

// Listing payment configuration (matching bina.az)
const LISTING_PAYMENT_CONFIG = {
  FREE_LISTING_PERIOD_DAYS: 30,
  LISTING_PRICE: 3,
};
import { RedisService } from '../common/redis/redis.service';
import { Cron, CronExpression } from '@nestjs/schedule';
import { apiServerOrigin } from '../config/public-urls';
import { getErrorMessage } from '../common/types/errors.types';

@Injectable()
export class ListingsService {
  private readonly logger = new Logger(ListingsService.name);

  constructor(
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Address)
    private addressesRepository: Repository<Address>,
    @InjectRepository(Media)
    private mediaRepository: Repository<Media>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
    @InjectRepository(AdminUser)
    private adminUsersRepository: Repository<AdminUser>,
    @InjectRepository(MetroStation)
    private metroStationsRepository: Repository<MetroStation>,
    @InjectRepository(Landmark)
    private landmarksRepository: Repository<Landmark>,
    private readonly validationService: ListingValidationService,
    private readonly userTierService: UserTierService,
    private readonly duplicateDetectionService: DuplicateDetectionService,
    private readonly expirationService: ListingExpirationService,
    private readonly promotionService: PromotionService,
    private readonly freeModerationService: FreeModerationService,
    @Inject(forwardRef(() => AgenciesService))
    private agenciesService: AgenciesService,
    @Inject(forwardRef(() => AdminService))
    private adminService: AdminService,
    @Inject(forwardRef(() => ResidentialComplexesService))
    private residentialComplexesService: ResidentialComplexesService,
    private readonly notificationService: NotificationService,
    @Inject(forwardRef(() => AdminNotificationService))
    private readonly adminNotificationService: AdminNotificationService,
    @Inject(forwardRef(() => NotificationGateway))
    private readonly notificationGateway: NotificationGateway,
    private readonly auditLogService: AuditLogService,
    private readonly sanitizeService: SanitizeService,
    private readonly balanceService: BalanceService,
    private readonly redisService: RedisService,
    private readonly personalAccountService: PersonalAccountService,
    @Inject(forwardRef(() => UserPackageService))
    private readonly userPackageService: UserPackageService,
  ) {}

  /**
   * Calculate distance between two coordinates using Haversine formula
   * @param lat1 Latitude of first point
   * @param lon1 Longitude of first point
   * @param lat2 Latitude of second point
   * @param lon2 Longitude of second point
   * @returns Distance in kilometers
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  /**
   * Check if this is the user's first listing
   * First listing ALWAYS requires manual approval regardless of tier
   */
  private async isFirstListing(userId: string): Promise<boolean> {
    const count = await this.listingsRepository.count({
      where: { ownerId: userId },
    });
    return count === 0;
  }

  /**
   * Check if individual user has a free listing available
   * Users get 1 free listing per 30 days (bina.az model)
   */
  private async checkFreeListingAvailable(customer: Customer): Promise<boolean> {
    // If user never used a free listing, they have one available
    if (!customer.lastFreeListingAt) {
      return true;
    }

    // Check if 30 days have passed since last free listing
    const daysSinceLastFree = this.daysBetween(customer.lastFreeListingAt, new Date());
    return daysSinceLastFree >= LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS;
  }

  /**
   * Get the date when user's next free listing will be available
   */
  private async getNextFreeListingDate(userId: string): Promise<Date | null> {
    const customer = await this.customersRepository.findOne({ where: { id: userId } });
    if (!customer || !customer.lastFreeListingAt) {
      return null; // User has a free listing available now
    }

    const nextFreeDate = new Date(
      customer.lastFreeListingAt.getTime() +
        LISTING_PAYMENT_CONFIG.FREE_LISTING_PERIOD_DAYS * 24 * 60 * 60 * 1000,
    );

    if (nextFreeDate <= new Date()) {
      return null; // User has a free listing available now
    }

    return nextFreeDate;
  }

  /**
   * Calculate days between two dates
   */
  private daysBetween(date1: Date, date2: Date): number {
    const oneDay = 24 * 60 * 60 * 1000;
    return Math.floor((date2.getTime() - date1.getTime()) / oneDay);
  }

  async create(userId: string, dto: CreateListingDtoClass): Promise<ListingResponse> {
    // Sanitize user input to prevent XSS attacks
    if (dto.title) {
      dto.title = this.sanitizeService.sanitizeListingContent(dto.title);
    }
    if (dto.description) {
      dto.description = this.sanitizeService.sanitizeListingContent(dto.description);
    }
    if (dto.contactName) {
      dto.contactName = this.sanitizeService.sanitizeName(dto.contactName);
    }
    if (dto.contactEmail) {
      // Email is validated by class-validator, but sanitize to be safe
      dto.contactEmail = this.sanitizeService.sanitizeText(dto.contactEmail);
    }
    if (dto.address && typeof dto.address === 'object') {
      Object.keys(dto.address).forEach((key) => {
        if (typeof dto.address[key] === 'string') {
          dto.address[key] = this.sanitizeService.sanitizeAddress(dto.address[key]);
        }
      });
    }

    // If user has an active residential complex, force ownerType and residentialComplexId (bina.az: complex listings always from kompleks)
    const userComplex = await this.residentialComplexesService.getByOwner(userId);
    if (userComplex) {
      dto.ownerType = 'residential_complex';
      dto.residentialComplexId = userComplex.id;
    }

    // STEP 1: Resolve payment method first (agency package / individual agent package / trial / etc.)
    // STEP 1.5: Check listing payment (bina.az model)
    // Priority: 1. Agency package quota, 2. Fərdi agent package quota, 3. Free listing, 4. Personal account balance
    const userAgency = await this.agenciesService.getCustomerAgency(userId);
    let paymentMethod:
      | 'agency_package'
      | 'individual_agent_package'
      | 'trial'
      | 'free'
      | 'personal_balance'
      | null = null;

    if (userAgency) {
      const listingBalance = await this.balanceService.getListingBalance(userAgency.id);
      const hasPackageQuota =
        !!listingBalance && listingBalance.quota > 0 && listingBalance.used < listingBalance.quota;
      const hasActivePackage = !!listingBalance && listingBalance.quota > 0;

      if (hasPackageQuota) {
        paymentMethod = 'agency_package';
        // Ensure listing is marked as agent listing so agency info is displayed
        dto.ownerType = 'agent';
      } else {
        const trialInfo = await this.agenciesService.getAgencyTrialInfo(userAgency.id);
        if (trialInfo?.trialExpired && !hasActivePackage) {
          throw new ForbiddenException({
            message: 'Agency trial expired. Please purchase a package to create new listings.',
            messageAz: 'Agentlik sınaq müddəti bitib. Yeni elan yaratmaq üçün paket alın.',
          });
        }

        if (trialInfo?.trialStarted === false && !hasActivePackage) {
          throw new ForbiddenException({
            message: 'Agency trial has not started. Publish your agency page to begin the trial.',
            messageAz:
              'Agentlik sınaq müddəti başlamayıb. Sınağı başlatmaq üçün agentlik səhifəsini dərc edin.',
          });
        }

        if (trialInfo?.trialActive && trialInfo.trialListingQuota) {
          const used = trialInfo.trialListingUsed ?? 0;
          if (used >= trialInfo.trialListingQuota) {
            throw new ForbiddenException({
              message: 'Agency trial listing limit reached. Please purchase a package to continue.',
              messageAz: 'Agentlik sınaq elan limiti bitib. Davam etmək üçün paket alın.',
            });
          }
          paymentMethod = 'trial';
          // Ensure listing is marked as agent listing so agency info is displayed
          dto.ownerType = 'agent';
        }
      }
    }

    // If not using agency package, check Fərdi agent (individual agent) package quota
    if (!paymentMethod && (await this.balanceService.hasIndividualAgentListingQuota(userId))) {
      paymentMethod = 'individual_agent_package';
      // Ensure listing is marked as agent listing
      dto.ownerType = 'agent';
    }

    // When creating under residential complex (owner), set paymentMethod to trial if complex trial has quota.
    // MUST check BEFORE free listing — otherwise free listing consumes first and trial count never updates.
    if (!paymentMethod && dto.residentialComplexId) {
      const complex = await this.residentialComplexesService.getById(dto.residentialComplexId);
      if (complex?.ownerId === userId) {
        const trialInfo = await this.residentialComplexesService.getComplexTrialInfo(
          dto.residentialComplexId,
        );
        if (
          trialInfo?.trialActive &&
          trialInfo.trialListingQuota &&
          (trialInfo.trialListingUsed ?? 0) < trialInfo.trialListingQuota
        ) {
          paymentMethod = 'trial';
        }
      }
    }

    // If not using agency, individual agent, or complex trial, check individual payment options
    if (!paymentMethod) {
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (customer) {
        // Check if free listing is available (1 free per 30 days)
        const hasFreeListingAvailable = await this.checkFreeListingAvailable(customer);

        if (hasFreeListingAvailable) {
          paymentMethod = 'free';
        } else {
          // Check personal account balance
          const account = await this.personalAccountService.getOrCreateAccount(userId);
          if (Number(account.balance) >= LISTING_PAYMENT_CONFIG.LISTING_PRICE) {
            paymentMethod = 'personal_balance';
          }
        }
      }
    }

    // bina.az-style: allow creating listing without payment. Payment is required after approval.
    // If no payment method now, listing will go to PAYMENT_PENDING after approval and user will be notified.
    console.log(
      `📦 Listing payment method: ${paymentMethod ?? 'deferred (after approval)'} for user ${userId}`,
    );

    // STEP 1b: Check user tier limits (weekly/active) only when creating as individual.
    // When creating via agency package, individual agent package, or trial, package/trial quota is the limit — skip tier limits.
    if (
      paymentMethod !== 'agency_package' &&
      paymentMethod !== 'individual_agent_package' &&
      paymentMethod !== 'trial'
    ) {
      await this.userTierService.enforceLimits(userId);
    }

    // STEP 2: FREE AI Content Moderation (NEW!)
    console.log('🔍 Running FREE AI content moderation...');
    try {
      const moderationResult = await this.freeModerationService.moderateListing({
        title: dto.title,
        description: dto.description,
        mediaUrls: Array.isArray((dto as unknown as { mediaUrls?: string[] }).mediaUrls)
          ? (dto as unknown as { mediaUrls: string[] }).mediaUrls
          : [],
        videoUrls: Array.isArray((dto as unknown as { videoUrls?: string[] }).videoUrls)
          ? (dto as unknown as { videoUrls: string[] }).videoUrls
          : [],
      });

      // Auto-reject if content is inappropriate
      if (!moderationResult.approved) {
        console.log(`❌ Listing AUTO-REJECTED by AI: ${moderationResult.rejectionReason}`);

        // Increment user's rejected count
        await this.userTierService.incrementRejectedCount(userId);

        // Throw exception with rejection reason - listing will not be created
        throw new BadRequestException(moderationResult.rejectionReason);
      }

      console.log('✅ Listing passed AI content moderation');
    } catch (error) {
      // If it's a BadRequestException (content rejected), re-throw it
      if (error instanceof BadRequestException) {
        throw error;
      }
      // If moderation service fails, log error but continue (fail-open design)
      console.error(
        '⚠️ AI moderation service error (allowing listing):',
        error instanceof Error ? error.message : String(error),
      );
    }

    // STEP 3: Check for duplicates (industry standard: one listing per property per phone)
    // Returns rejection reason if duplicate found, null otherwise
    console.log(`🔍 Checking for duplicates for user ${userId}, phone: ${dto.contactPhone}`);
    const duplicateRejectionReason = await this.duplicateDetectionService.checkDuplicates(
      userId,
      dto,
    );
    console.log(`🔍 Duplicate check result: ${duplicateRejectionReason || 'No duplicates found'}`);

    // STEP 3: Run validation
    const validationResult = await this.validationService.validateListing(dto);

    // Log validation results for debugging
    console.log(`🔍 [ListingsService] Validation results:`, {
      isValid: validationResult.isValid,
      severity: validationResult.severity,
      errorCount: validationResult.errors.length,
      warningCount: validationResult.warnings.length,
      score: validationResult.score,
      errors: validationResult.errors.map((e) => `${e.field}: ${e.messageAz}`),
    });

    // STEP 4: Determine listing status based on validation and duplicate check
    let listingStatus = ListingStatus.PENDING;
    let rejectionReason: string | null = null;

    console.log(
      `📊 Status determination: duplicateRejectionReason=${duplicateRejectionReason || 'null'}, validationResult.isValid=${validationResult.isValid}, severity=${validationResult.severity}`,
    );

    // If duplicate found, auto-reject immediately
    if (duplicateRejectionReason) {
      listingStatus = ListingStatus.REJECTED;
      rejectionReason = duplicateRejectionReason;
      console.log(
        `🔴 DUPLICATE DETECTED! Setting status to REJECTED with reason: ${rejectionReason}`,
      );
      // Increment user's rejected count
      await this.userTierService.incrementRejectedCount(userId);
    } else if (
      !validationResult.isValid &&
      validationResult.severity === ValidationSeverity.CRITICAL
    ) {
      // Auto-reject if critical errors found
      listingStatus = ListingStatus.REJECTED;
      rejectionReason = validationResult.errors.map((e) => `${e.field}: ${e.messageAz}`).join('; ');
      console.log(
        `🔴 VALIDATION FAILED! Setting status to REJECTED with reason: ${rejectionReason}`,
      );
      // Increment user's rejected count
      await this.userTierService.incrementRejectedCount(userId);
    } else {
      // Check if user requires manual approval
      const requiresManualApproval = await this.userTierService.requiresManualApproval(userId);
      const isFirstListing = await this.isFirstListing(userId);
      const userTier = await this.userTierService.getUserTier(userId);

      console.log(`📋 User requires manual approval: ${requiresManualApproval}`);
      console.log(`📋 Is first listing: ${isFirstListing}`);
      console.log(`📋 User tier: ${userTier}`);

      // CRITICAL FIX #1: First listing ALWAYS requires manual approval
      if (isFirstListing) {
        listingStatus = ListingStatus.PENDING;
        console.log(`⏳ PENDING: First listing always requires manual approval (security measure)`);
      }
      // CRITICAL FIX #2: NEW tier users ALWAYS require approval (safety check)
      else if (userTier === UserTier.NEW) {
        listingStatus = ListingStatus.PENDING;
        console.log(`⏳ PENDING: NEW tier users always require manual approval (safety check)`);
      }
      // If validation passed and no manual approval required, auto-approve or PAYMENT_PENDING
      else if (validationResult.isValid && !requiresManualApproval) {
        if (paymentMethod) {
          listingStatus = ListingStatus.PUBLISHED;
          console.log(`✅ AUTO-APPROVED: Setting status to PUBLISHED`);
        } else {
          listingStatus = ListingStatus.PAYMENT_PENDING;
          console.log(`⏳ AUTO-APPROVED but no payment: Setting status to PAYMENT_PENDING`);
        }
      } else {
        console.log(
          `⏳ PENDING: Setting status to PENDING (requiresManualApproval=${requiresManualApproval}, isValid=${validationResult.isValid})`,
        );
      }
    }

    // bina.az: auto-approved but no payment method → wait for payment (user gets notification)
    if (listingStatus === ListingStatus.PUBLISHED && !paymentMethod) {
      listingStatus = ListingStatus.PAYMENT_PENDING;
      console.log(
        `⏳ Auto-approved but no payment: setting PAYMENT_PENDING (user will be notified to pay)`,
      );
    }

    console.log(
      `📊 Final listing status: ${listingStatus}, rejectionReason: ${rejectionReason || 'N/A'}`,
    );

    // STEP 5: Calculate expiration date
    const expiresAt = await this.expirationService.setExpirationDate(userId);

    // Validate that logged-in users can only use their own mobile number
    if (userId && dto.contactPhone) {
      // Normalize mobile numbers (remove all non-digits)
      const normalizedProvidedPhone = dto.contactPhone.replace(/\D/g, '');

      // Try to find user as Customer first
      let userMobileNumber: string | null = null;
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (customer) {
        userMobileNumber = customer.mobileNumber.replace(/\D/g, '');
      } else {
        // If not a customer, try AdminUser
        const adminUser = await this.adminUsersRepository.findOne({ where: { id: userId } });
        if (adminUser) {
          userMobileNumber = adminUser.mobileNumber.replace(/\D/g, '');
        }
      }

      // If user exists and has a mobile number, validate it matches
      if (userMobileNumber && normalizedProvidedPhone !== userMobileNumber) {
        throw new BadRequestException(
          'Giriş etdiyiniz üçün yalnız öz mobil nömrənizi istifadə edə bilərsiniz. Logged-in users can only use their own mobile number.',
        );
      }
    }

    // Extract property details from DTO
    const propertyDetails: Partial<PropertyDetails> = {};
    if (dto.roomCount !== undefined) propertyDetails.roomCount = dto.roomCount;
    if (dto.area !== undefined) propertyDetails.area = dto.area;
    if (dto.landAreaSot !== undefined) propertyDetails.landAreaSot = dto.landAreaSot;
    if (dto.floor !== undefined) propertyDetails.floor = dto.floor;
    if (dto.totalFloors !== undefined) propertyDetails.totalFloors = dto.totalFloors;
    if (dto.renovationStatus !== undefined) propertyDetails.renovationStatus = dto.renovationStatus;
    if (dto.hasTitleDeed !== undefined) propertyDetails.hasTitleDeed = dto.hasTitleDeed;
    if (dto.hasMortgage !== undefined) propertyDetails.hasMortgage = dto.hasMortgage;
    if (dto.rentalType !== undefined && dto.rentalType !== null)
      propertyDetails.rentalType = dto.rentalType;
    if (dto.officeType !== undefined) propertyDetails.officeType = dto.officeType;
    const dtoExt = dto;
    if (dtoExt.commercialType !== undefined) propertyDetails.commercialType = dtoExt.commercialType;
    if (dtoExt.buildingType !== undefined) propertyDetails.buildingType = dtoExt.buildingType;
    if (dto.contactName !== undefined) propertyDetails.contactName = dto.contactName;
    if (dto.contactEmail !== undefined) propertyDetails.contactEmail = dto.contactEmail;
    if (dto.contactPhone !== undefined) propertyDetails.contactPhone = dto.contactPhone;
    if (dto.additionalInfo !== undefined) propertyDetails.additionalInfo = dto.additionalInfo;

    // Create address - handle district from either address.district or root level
    const addressData: {
      city: string;
      street?: string;
      district?: string;
      lat?: number;
      lng?: number;
    } = {
      city: dto.address?.city || '',
      street: dto.address?.street || '',
    };
    // Handle district from address object or root level (frontend sends it at root)
    const district = dtoExt.district || dto.address?.district;
    if (district) {
      addressData.district = district;
    }
    if (dto.address?.lat) addressData.lat = dto.address.lat;
    if (dto.address?.lng) addressData.lng = dto.address.lng;

    const address = this.addressesRepository.create(addressData);
    const savedAddressResult = await this.addressesRepository.save(address);
    const savedAddress = Array.isArray(savedAddressResult)
      ? savedAddressResult[0]
      : savedAddressResult;

    // STEP 5.4: Auto-generate title if not provided
    let listingTitle = dto.title?.trim() || '';
    if (!listingTitle) {
      listingTitle = this.generateListingTitle(dto, savedAddress);
    }

    // STEP 5.5: Auto-detect kompleks association — ONLY for approved residential complex owners
    // We no longer auto-link regular users' listings to kompleks by location/description.
    // A listing is linked to kompleks ONLY when the user is an approved residential complex owner
    // (userComplex from business application). This prevents regular users' listings from
    // incorrectly showing as "Whitestone Estate Yaşayış kompleksi" etc.
    let detectedKompleksId: string | null = null;
    if (!dto.residentialComplexId && !userAgency && userComplex) {
      try {
        const matchingKompleks = await this.residentialComplexesService.findMatchingKompleks(
          {
            city: savedAddress.city || addressData.city,
            district: savedAddress.district || addressData.district,
            street: savedAddress.street || addressData.street,
          },
          dto.description || dto.title || '',
          savedAddress.lat && savedAddress.lng
            ? { lat: savedAddress.lat, lng: savedAddress.lng }
            : dto.address?.lat && dto.address?.lng
              ? { lat: dto.address.lat, lng: dto.address.lng }
              : undefined,
        );

        if (matchingKompleks) {
          detectedKompleksId = matchingKompleks.id;
          console.log(`✅ Auto-detected kompleks: ${matchingKompleks.name} for listing`);
        }
      } catch (error) {
        // Log error but don't fail listing creation
        console.error('Error auto-detecting kompleks:', error);
      }
    }

    const resolvedComplexId = dto.residentialComplexId || detectedKompleksId || null;

    if (resolvedComplexId) {
      const complex = await this.residentialComplexesService.getById(resolvedComplexId);
      if (complex?.ownerId === userId) {
        const trialInfo =
          await this.residentialComplexesService.getComplexTrialInfo(resolvedComplexId);
        const activePackage = await this.userPackageService.getActivePackage(
          userId,
          PackageType.RESIDENTIAL_COMPLEX,
          resolvedComplexId,
        );

        if (trialInfo?.trialExpired && !activePackage) {
          throw new ForbiddenException({
            message:
              'Residential complex trial expired. Please purchase a package to create new listings.',
            messageAz: 'Kompleks sınaq müddəti bitib. Yeni elan yaratmaq üçün paket alın.',
          });
        }

        if (trialInfo?.trialStarted === false && !activePackage) {
          throw new ForbiddenException({
            message:
              'Residential complex trial has not started. Publish your brand page to begin the trial.',
            messageAz:
              'Kompleks sınaq müddəti başlamayıb. Sınağı başlatmaq üçün səhifəni dərc edin.',
          });
        }

        if (!paymentMethod && trialInfo?.trialActive && trialInfo.trialListingQuota) {
          const used = trialInfo.trialListingUsed ?? 0;
          if (used >= trialInfo.trialListingQuota) {
            throw new ForbiddenException({
              message:
                'Residential complex trial listing limit reached. Please purchase a package to continue.',
              messageAz: 'Kompleks sınaq elan limiti bitib. Davam etmək üçün paket alın.',
            });
          }
          paymentMethod = 'trial';
        }
      }
    }

    // Create listing with validation data
    const listingData: Parameters<typeof this.listingsRepository.create>[0] = {
      ownerId: userId,
      title: listingTitle,
      description: dto.description || '',
      price: dto.price,
      listingType: dto.listingType,
      propertyCategory: dto.propertyCategory,
      ownerType: dto.ownerType || 'owner',
      addressId: savedAddress.id,
      status: listingStatus,
      expiresAt,
      publishedAt: listingStatus === ListingStatus.PUBLISHED ? new Date() : null,
      autoValidated: true,
      validationScore: validationResult.score,
      rejectionReason,
      flaggedForReview: validationResult.warnings.length > 0,
      // Use explicitly provided kompleks ID, or auto-detected one, or null
      residentialComplexId: resolvedComplexId,
    };

    // Add property details if any
    if (Object.keys(propertyDetails).length > 0) {
      listingData.propertyDetails = propertyDetails;
    }

    const listing = this.listingsRepository.create(listingData);
    const savedListingResult = await this.listingsRepository.save(listing);
    const savedListing = Array.isArray(savedListingResult)
      ? savedListingResult[0]
      : savedListingResult;

    // Consume trial slot only for non-rejected listings (don't waste quota on bad content)
    if (paymentMethod === 'trial' && listingStatus !== ListingStatus.REJECTED) {
      if (userAgency) {
        await this.agenciesService.incrementTrialListingUsed(userAgency.id);
      } else if (resolvedComplexId) {
        await this.residentialComplexesService.incrementTrialListingUsed(resolvedComplexId);
      }
    }

    // Ensure rejectionReason is saved if listing was rejected
    if (listingStatus === ListingStatus.REJECTED && rejectionReason) {
      console.log(`🔴 Saving rejection reason for listing ${savedListing.id}:`, rejectionReason);
      savedListing.rejectionReason = rejectionReason;
      const updatedListing = await this.listingsRepository.save(savedListing);
      console.log(
        `✅ Rejection reason saved. Listing status: ${updatedListing.status}, rejectionReason: ${updatedListing.rejectionReason}`,
      );
    } else {
      console.log(
        `ℹ️ Listing ${savedListing.id} status: ${listingStatus}, rejectionReason: ${rejectionReason || 'N/A'}`,
      );
    }

    // Process payment only when listing is auto-approved (PUBLISHED). PENDING listings pay at approval time.
    if (listingStatus === ListingStatus.PUBLISHED && paymentMethod) {
      try {
        if (paymentMethod === 'trial') {
          console.log(`✅ Trial listing created for listing ${savedListing.id}`);
        } else if (paymentMethod === 'agency_package' && userAgency) {
          await this.balanceService.useListingQuota(userAgency.id);
          console.log(`✅ Used agency listing quota for listing ${savedListing.id}`);
        } else if (paymentMethod === 'individual_agent_package') {
          await this.balanceService.useIndividualAgentListingQuota(userId);
          console.log(`✅ Used Fərdi agent listing quota for listing ${savedListing.id}`);
        } else if (paymentMethod === 'free') {
          await this.customersRepository.update(userId, {
            lastFreeListingAt: new Date(),
          });
          console.log(`✅ Used free listing for user ${userId}, listing ${savedListing.id}`);
        } else if (paymentMethod === 'personal_balance') {
          await this.personalAccountService.deduct(
            userId,
            LISTING_PAYMENT_CONFIG.LISTING_PRICE,
            `Elan yerləşdirmə haqqı (${savedListing.id.substring(0, 8)}...)`,
            'listing',
            savedListing.id,
          );
          await this.customersRepository.increment({ id: userId }, 'paidListingsCount', 1);
          console.log(
            `✅ Charged ${LISTING_PAYMENT_CONFIG.LISTING_PRICE} AZN from balance for listing ${savedListing.id}`,
          );
        }
      } catch (paymentError) {
        console.error(`❌ Payment processing error for listing ${savedListing.id}:`, paymentError);
        savedListing.flaggedForReview = true;
        await this.listingsRepository.save(savedListing);
      }
    }

    // STEP 6: Check for image duplicates if images already exist
    // This handles cases where images are uploaded before listing creation
    // Note: Most images are uploaded AFTER listing creation, so the main check happens in MediaProcessor
    if (savedListing.status !== ListingStatus.REJECTED) {
      try {
        const listingWithMedia = await this.listingsRepository.findOne({
          where: { id: savedListing.id },
          relations: ['media'],
        });

        if (listingWithMedia && listingWithMedia.media && listingWithMedia.media.length > 0) {
          const imageHashes = listingWithMedia.media
            .map((m) => m.imageHash)
            .filter((h): h is string => !!h);

          if (imageHashes.length > 0) {
            const propertyDetails = listingWithMedia.propertyDetails as PropertyDetails | undefined;
            const phoneNumber = propertyDetails?.contactPhone ?? dto.contactPhone;

            const duplicateCheck = await this.duplicateDetectionService.checkDuplicateImages(
              imageHashes,
              phoneNumber,
              listingWithMedia.id, // Exclude current listing
            );

            // Filter out the current listing from duplicates (it will have the same images)
            // Note: This is now redundant since checkDuplicateImages excludes it, but keeping for safety
            const otherDuplicateListings =
              duplicateCheck.duplicateListings?.filter(
                (dupListing) => dupListing.id !== listingWithMedia.id,
              ) || [];

            // If duplicate images found with same phone number in OTHER listings, reject
            if (duplicateCheck.hasDuplicates && otherDuplicateListings.length > 0) {
              console.log(
                `🔴 IMAGE DUPLICATE DETECTED in create! Rejecting listing ${savedListing.id}`,
              );
              listingWithMedia.status = ListingStatus.REJECTED;
              listingWithMedia.rejectionReason =
                'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.';
              await this.listingsRepository.save(listingWithMedia);
              await this.userTierService.incrementRejectedCount(userId);

              // Refund payment if listing was already paid for (PUBLISHED → REJECTED)
              if (paymentMethod === 'personal_balance') {
                try {
                  await this.personalAccountService.refund(
                    userId,
                    LISTING_PAYMENT_CONFIG.LISTING_PRICE,
                    `Elan imtina edildi - geri qaytarma (${savedListing.id.substring(0, 8)}...)`,
                    'listing',
                    savedListing.id,
                  );
                  console.log(
                    `💰 Refunded ${LISTING_PAYMENT_CONFIG.LISTING_PRICE} AZN for rejected listing ${savedListing.id}`,
                  );
                } catch (refundError) {
                  console.error(
                    `❌ Failed to refund for rejected listing ${savedListing.id}:`,
                    refundError,
                  );
                }
              } else if (paymentMethod === 'agency_package' && userAgency) {
                try {
                  await this.balanceService.releaseListingQuota(userAgency.id);
                  console.log(
                    `💰 Released agency listing quota for rejected listing ${savedListing.id}`,
                  );
                } catch (refundError) {
                  console.error(
                    `❌ Failed to release agency quota for rejected listing ${savedListing.id}:`,
                    refundError,
                  );
                }
              } else if (paymentMethod === 'individual_agent_package') {
                try {
                  await this.balanceService.releaseIndividualAgentListingQuota(userId);
                  console.log(
                    `💰 Released individual agent listing quota for rejected listing ${savedListing.id}`,
                  );
                } catch (refundError) {
                  console.error(
                    `❌ Failed to release individual agent quota for rejected listing ${savedListing.id}:`,
                    refundError,
                  );
                }
              } else if (paymentMethod === 'free') {
                try {
                  // TypeORM DeepPartial doesn't include null; column is nullable
                  await this.customersRepository.update(userId, {
                    lastFreeListingAt: null,
                  } as never);
                  console.log(`💰 Restored free listing for rejected listing ${savedListing.id}`);
                } catch (refundError) {
                  console.error(
                    `❌ Failed to restore free listing for rejected listing ${savedListing.id}:`,
                    refundError,
                  );
                }
              }

              // Update status variables for notification/logging
              listingStatus = ListingStatus.REJECTED;
              rejectionReason = listingWithMedia.rejectionReason;

              // Send notification
              try {
                await this.notificationService.sendListingRejectedNotification(
                  listingWithMedia.id,
                  listingWithMedia.rejectionReason,
                );
              } catch (error) {
                console.error('Error sending rejection notification:', error);
              }
            }
          }
        }
      } catch (error) {
        // Log error but don't fail listing creation
        console.error('Error checking image duplicates in create:', error);
      }
    }

    // STEP 6.5: Save validation result to database
    await this.validationService.saveValidationResult(
      savedListing.id,
      'rule_based',
      validationResult,
    );

    // Update customer's userType if they created an agent listing
    // If user creates a listing with ownerType='agent', update their account userType to 'agent'
    if (dto.ownerType === 'agent') {
      try {
        const customer = await this.customersRepository.findOne({ where: { id: userId } });
        if (customer && customer.userType !== 'agent') {
          customer.userType = 'agent';
          await this.customersRepository.save(customer);
        }
      } catch (error) {
        // Log error but don't fail the listing creation
        console.error('Error updating customer userType:', error);
      }
    }

    // Save contact information (name and email) to user profile if not already set
    if (userId && (dto.contactName || dto.contactEmail)) {
      try {
        const customer = await this.customersRepository.findOne({ where: { id: userId } });
        if (customer) {
          let shouldUpdate = false;
          const updatedProfileData = { ...customer.profileData };

          // Save contact name if provided and user doesn't have a name
          if (dto.contactName && !updatedProfileData?.firstName && !updatedProfileData?.lastName) {
            const nameParts = dto.contactName.trim().split(/\s+/);
            if (nameParts.length > 0) {
              updatedProfileData.firstName = nameParts[0];
              if (nameParts.length > 1) {
                updatedProfileData.lastName = nameParts.slice(1).join(' ');
              }
              shouldUpdate = true;
            }
          }

          // Save email if provided and user doesn't have an email
          if (dto.contactEmail && !updatedProfileData?.email) {
            updatedProfileData.email = dto.contactEmail.trim();
            shouldUpdate = true;
          }

          if (shouldUpdate) {
            customer.profileData = updatedProfileData;
            await this.customersRepository.save(customer);
          }
        }
      } catch (error) {
        // Log error but don't fail the listing creation
        console.error('Error updating customer profile:', error);
      }
    }

    // STEP 7: Increment user's listings count
    await this.userTierService.incrementListingsCount(userId);

    // STEP 8: If listing is associated with a kompleks, update kompleks listing count
    const finalKompleksId = dto.residentialComplexId || detectedKompleksId;
    if (finalKompleksId) {
      try {
        await this.residentialComplexesService.updateListingCount(finalKompleksId);
      } catch (error) {
        // Log error but don't fail listing creation
        console.error('Error updating kompleks listing count:', error);
      }
    }

    // STEP 9: Send notification if listing was auto-rejected (duplicate or validation failure)
    if (listingStatus === ListingStatus.REJECTED && rejectionReason) {
      try {
        await this.notificationService.sendListingRejectedNotification(
          savedListing.id,
          rejectionReason,
        );
        console.log(`✅ Rejection notification sent for listing ${savedListing.id}`);
      } catch (error) {
        // Log error but don't fail listing creation
        console.error('Error sending rejection notification:', error);
      }

      // Create admin notification for rejected listing
      try {
        const notification = await this.adminNotificationService.createNotification({
          type: 'warning',
          category: 'moderation',
          title: 'Elan avtomatik imtina edildi',
          message: `"${savedListing.title || 'Başlıqsız elan'}" adlı elan avtomatik imtina edildi: ${rejectionReason}`,
          link: `/listings/${savedListing.id}`,
          metadata: {
            listingId: savedListing.id,
            ownerId: userId,
            action: 'listing.auto_rejected',
            reason: rejectionReason,
          },
        });
        await this.notificationGateway.broadcastNotification(notification);
        console.log(`✅ Admin notification created for rejected listing ${savedListing.id}`);
      } catch (error) {
        console.error('❌ Error creating admin notification for rejected listing:', error);
      }

      // Log to audit log - ensure it's saved properly
      try {
        await this.auditLogService.logListingRejection(
          userId,
          savedListing.id,
          savedListing.title || 'Başlıqsız elan',
          rejectionReason,
          {
            metadata: {
              autoRejected: true,
              duplicateDetected: !!duplicateRejectionReason,
              ownerId: userId,
              ownerPhone: dto.contactPhone || 'N/A',
            },
          },
        );
        console.log(`✅ Audit log created for rejected listing ${savedListing.id}`);
      } catch (error) {
        console.error('❌ Error logging rejection to audit log:', error);
        // Don't throw - we want the listing to be created even if audit log fails
      }
    } else if (listingStatus === ListingStatus.PUBLISHED) {
      // Log auto-approval to audit log
      try {
        const requiresManualApproval = await this.userTierService.requiresManualApproval(userId);
        await this.auditLogService.logListingApproval(
          userId,
          savedListing.id,
          savedListing.title || 'Başlıqsız elan',
          {
            metadata: {
              autoApproved: true,
              validationScore: validationResult?.score || 0,
              ownerId: userId,
              ownerPhone: dto.contactPhone || 'N/A',
              requiresManualApproval: requiresManualApproval || false,
            },
          },
        );
        console.log(`✅ Audit log created for auto-approved listing ${savedListing.id}`);
      } catch (error) {
        console.error('❌ Error logging auto-approval to audit log:', error);
      }
    } else if (listingStatus === ListingStatus.PENDING) {
      // Log listing creation (pending approval)
      try {
        const requiresManualApproval = await this.userTierService.requiresManualApproval(userId);
        const auditLog = await this.auditLogService.logCreate(
          AuditModuleEnum.LISTINGS,
          ActorType.CUSTOMER,
          userId,
          'listing',
          savedListing.id,
          {
            status: 'pending',
            listingTitle: savedListing.title || 'Başlıqsız elan',
            ownerId: userId,
            ownerPhone: dto.contactPhone || 'N/A',
            requiresManualApproval: requiresManualApproval || false,
          },
          {
            entityName: savedListing.title || 'Başlıqsız elan',
            metadata: {
              status: 'pending',
              ownerId: userId,
              ownerPhone: dto.contactPhone || 'N/A',
              requiresManualApproval: requiresManualApproval || false,
            },
          },
        );
        console.log(
          `✅ Audit log created for pending listing ${savedListing.id}:`,
          auditLog?.id || 'created',
        );
      } catch (error: unknown) {
        console.error('❌ Error logging listing creation to audit log:', error);
        console.error('Error details:', getErrorMessage(error));
        // Try to log a minimal audit log entry
        try {
          await this.auditLogService.log({
            module: AuditModuleEnum.LISTINGS,
            actorType: ActorType.CUSTOMER,
            actorId: userId,
            action: AuditAction.CREATED,
            entityType: 'listing',
            entityId: savedListing.id,
            entityName: savedListing.title || 'Başlıqsız elan',
            success: false,
            errorMessage: `Failed to create full audit log: ${getErrorMessage(error)}`,
          });
          console.log(
            `⚠️ Minimal audit log created for listing ${savedListing.id} (full log failed)`,
          );
        } catch (minimalError) {
          console.error('❌ Failed to create even minimal audit log:', minimalError);
        }
      }

      // Create admin notification for new listing
      try {
        console.log(`📢 Creating admin notification for pending listing ${savedListing.id}...`);
        const notification = await this.adminNotificationService.notifyNewListing(
          savedListing.id,
          savedListing.title || 'Başlıqsız elan',
          userId,
        );

        console.log(
          `✅ Admin notification created: ${notification.id} for listing ${savedListing.id}`,
        );

        // Broadcast notification via WebSocket to all connected admins
        try {
          await this.notificationGateway.broadcastNotification(notification);
          console.log(`📡 Notification broadcasted via WebSocket for listing ${savedListing.id}`);
        } catch (wsError: unknown) {
          console.warn(
            `⚠️ WebSocket broadcast failed (notification still saved):`,
            getErrorMessage(wsError),
          );
          // Don't fail - notification is saved in DB, admins will see it on refresh
        }
      } catch (error: unknown) {
        console.error('❌ Error creating admin notification:', error);
        console.error('Error details:', getErrorMessage(error));
        // Don't fail listing creation if notification fails
      }

      // If listing is PAYMENT_PENDING (auto-approved but no payment), notify user to pay
      if (savedListing.status === ListingStatus.PAYMENT_PENDING) {
        try {
          await this.notificationService.sendListingPaymentRequiredNotification(
            savedListing.id,
            LISTING_PAYMENT_CONFIG.LISTING_PRICE,
          );
        } catch (e) {
          console.error('Error sending payment required notification:', e);
        }
      }
    }

    return this.findOne(savedListing.id);
  }

  /**
   * Resolve approval: either publish (deduct payment) or set PAYMENT_PENDING and notify user.
   * Called when admin approves a PENDING listing (bina.az flow).
   */
  async resolveApproval(listingId: string): Promise<Listing> {
    const listing = await this.listingsRepository.findOne({
      where: { id: listingId },
      relations: ['owner'],
    });
    if (!listing || !listing.owner) {
      throw new NotFoundException('Listing not found');
    }
    if (listing.status !== ListingStatus.PENDING) {
      return listing;
    }

    const userId = listing.ownerId;
    const userAgency = await this.agenciesService.getCustomerAgency(userId);
    let paymentMethod:
      | 'agency_package'
      | 'individual_agent_package'
      | 'trial'
      | 'free'
      | 'personal_balance'
      | null = null;

    if (userAgency) {
      const listingBalance = await this.balanceService.getListingBalance(userAgency.id);
      const hasPackageQuota =
        !!listingBalance && listingBalance.quota > 0 && listingBalance.used < listingBalance.quota;
      const hasActivePackage = !!listingBalance && listingBalance.quota > 0;
      if (hasPackageQuota) {
        paymentMethod = 'agency_package';
      } else {
        const trialInfo = await this.agenciesService.getAgencyTrialInfo(userAgency.id);
        const trialWindowValid = trialInfo?.trialEndAt && listing.createdAt <= trialInfo.trialEndAt;
        if ((trialInfo?.trialActive || trialWindowValid) && trialInfo?.trialListingQuota) {
          paymentMethod = 'trial';
        } else if (trialInfo?.trialExpired && !hasActivePackage) {
          paymentMethod = null;
        }
      }
    }
    if (!paymentMethod && listing.residentialComplexId) {
      const complex = await this.residentialComplexesService.getById(listing.residentialComplexId);
      if (complex?.ownerId === userId) {
        const trialInfo = await this.residentialComplexesService.getComplexTrialInfo(
          listing.residentialComplexId,
        );
        const activePackage = await this.userPackageService.getActivePackage(
          userId,
          PackageType.RESIDENTIAL_COMPLEX,
          listing.residentialComplexId,
        );
        const trialWindowValid = trialInfo?.trialEndAt && listing.createdAt <= trialInfo.trialEndAt;
        if ((trialInfo?.trialActive || trialWindowValid) && trialInfo?.trialListingQuota) {
          paymentMethod = 'trial';
        } else if (trialInfo?.trialExpired && !activePackage) {
          paymentMethod = null;
        }
      }
    }

    if (!paymentMethod && (await this.balanceService.hasIndividualAgentListingQuota(userId))) {
      paymentMethod = 'individual_agent_package';
    }

    if (!paymentMethod) {
      const customer = await this.customersRepository.findOne({ where: { id: userId } });
      if (customer) {
        const hasFree = await this.checkFreeListingAvailable(customer);
        if (hasFree) paymentMethod = 'free';
        else {
          const account = await this.personalAccountService.getOrCreateAccount(userId);
          if (Number(account.balance) >= LISTING_PAYMENT_CONFIG.LISTING_PRICE)
            paymentMethod = 'personal_balance';
        }
      }
    }

    if (paymentMethod) {
      try {
        if (paymentMethod === 'trial') {
          // No payment required for trial listings
        } else if (paymentMethod === 'agency_package' && userAgency) {
          await this.balanceService.useListingQuota(userAgency.id);
        } else if (paymentMethod === 'individual_agent_package') {
          await this.balanceService.useIndividualAgentListingQuota(userId);
        } else if (paymentMethod === 'free') {
          await this.customersRepository.update(userId, { lastFreeListingAt: new Date() });
        } else if (paymentMethod === 'personal_balance') {
          await this.personalAccountService.deduct(
            userId,
            LISTING_PAYMENT_CONFIG.LISTING_PRICE,
            `Elan yerləşdirmə haqqı (${listingId.substring(0, 8)}...)`,
            'listing',
            listingId,
          );
          await this.customersRepository.increment({ id: userId }, 'paidListingsCount', 1);
        }
        listing.expiresAt = await this.expirationService.setExpirationDate(userId);
        listing.status = ListingStatus.PUBLISHED;
        listing.publishedAt = new Date();
        const updated = await this.listingsRepository.save(listing);
        try {
          await this.notificationService.sendListingApprovedNotification(listingId);
        } catch (e) {
          console.error('Error sending approved notification:', e);
        }
        return updated;
      } catch (err) {
        console.error('Payment failed on approval, setting PAYMENT_PENDING:', err);
        listing.status = ListingStatus.PAYMENT_PENDING;
        listing.publishedAt = null;
        const updated = await this.listingsRepository.save(listing);
        try {
          await this.notificationService.sendListingPaymentRequiredNotification(
            listingId,
            LISTING_PAYMENT_CONFIG.LISTING_PRICE,
          );
        } catch (e) {
          console.error('Error sending payment required notification:', e);
        }
        return updated;
      }
    }

    listing.status = ListingStatus.PAYMENT_PENDING;
    listing.publishedAt = null;
    const updated = await this.listingsRepository.save(listing);
    try {
      await this.notificationService.sendListingPaymentRequiredNotification(
        listingId,
        LISTING_PAYMENT_CONFIG.LISTING_PRICE,
      );
    } catch (e) {
      console.error('Error sending payment required notification:', e);
    }
    return updated;
  }

  /**
   * Renew an expired listing
   */
  async renewListing(userId: string, listingId: string): Promise<ListingResponse> {
    const renewed = await this.expirationService.renewListing(userId, listingId);
    return this.findOne(renewed.id);
  }

  /**
   * Get user statistics and tier info
   */
  async getUserStats(userId: string) {
    return this.userTierService.getUserStats(userId);
  }

  /**
   * Get expiring soon listings for user
   */
  async getExpiringSoon(userId: string) {
    return this.expirationService.getExpiringSoon(userId);
  }

  async findAll(filters: ListingFilters): Promise<PaginatedResponse<ListingResponse>> {
    try {
      const page = filters.page || 1;
      const limit = Math.min(filters.limit || 20, 100);
      const skip = (page - 1) * limit;
      // Parse vippedOnly boolean (can come as string from query params)
      const vippedOnly = filters.vippedOnly === true || String(filters.vippedOnly) === 'true';

      const queryBuilder = this.listingsRepository
        .createQueryBuilder('listing')
        .leftJoinAndSelect('listing.address', 'address')
        .leftJoinAndSelect('listing.media', 'media')
        .leftJoinAndSelect('listing.owner', 'owner')
        .leftJoinAndSelect('listing.promotions', 'promotions')
        .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
        .leftJoinAndSelect(
          'owner.agencyMemberships',
          'agencyMembership',
          'agencyMembership.isActive = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect('agencyMembership.agency', 'agency');

      // Apply filters
      if (filters.status) {
        queryBuilder.andWhere('listing.status = :status', { status: filters.status });
      }

      // Filter by listing type
      if (filters.listingType) {
        queryBuilder.andWhere('listing.listingType = :listingType', {
          listingType: filters.listingType,
        });
      }

      // Filter by property category (bina.az style)
      // - NEW_CONSTRUCTION: Show only new construction apartments (Yeni tikili)
      // - APARTMENTS: Show only old apartments (Köhnə tikili)
      // - No category or ALL: Show both APARTMENTS and NEW_CONSTRUCTION (Mənzil = both)
      if (filters.propertyCategory && filters.propertyCategory !== PropertyCategory.ALL) {
        if (filters.propertyCategory === PropertyCategory.NEW_CONSTRUCTION) {
          // Yeni tikili - only new construction
          queryBuilder.andWhere('listing.propertyCategory = :newConstruction', {
            newConstruction: PropertyCategory.NEW_CONSTRUCTION,
          });
        } else if (filters.propertyCategory === PropertyCategory.APARTMENTS) {
          // Köhnə tikili - only old apartments
          // Note: When APARTMENTS is explicitly selected, show only old apartments
          // When no category is selected (default), show both (handled in else block)
          queryBuilder.andWhere('listing.propertyCategory = :apartments', {
            apartments: PropertyCategory.APARTMENTS,
          });
        } else if (filters.propertyCategory === PropertyCategory.COMMERCIAL) {
          // COMMERCIAL category - filter by commercialType if specified
          queryBuilder.andWhere('listing.propertyCategory = :propertyCategory', {
            propertyCategory: filters.propertyCategory,
          });
          // Filter by commercialType (office, garage, object) if specified
          // This ensures "Ofis", "Qaraj", and "Obyekt" show correct listings
          // Ofis = commercialType='office', Qaraj = commercialType='garage', Obyekt = commercialType='object'
          if (filters.commercialType) {
            queryBuilder.andWhere("listing.property_details->>'commercialType' = :commercialType", {
              commercialType: filters.commercialType,
            });
          } else {
            // COMMERCIAL category requires commercialType - if not provided, return empty results
            queryBuilder.andWhere('1 = 0'); // Return no results for invalid filter state
          }
        } else {
          // Other categories (HOUSES, LAND)
          queryBuilder.andWhere('listing.propertyCategory = :propertyCategory', {
            propertyCategory: filters.propertyCategory,
          });
        }
      } else {
        // No category selected or ALL - show ALL categories (bina.az behavior)
        // When user hasn't selected any filter, show all property types:
        // - Yeni tikili (NEW_CONSTRUCTION)
        // - Köhnə tikili (APARTMENTS)
        // - Həyət evi/Bağ evi (HOUSES)
        // - Ofis, Qaraj, Obyekt (COMMERCIAL with different commercialType)
        // - Torpaq (LAND)
        // Don't filter by category - show everything
      }

      if (filters.minPrice) {
        queryBuilder.andWhere('listing.price >= :minPrice', { minPrice: filters.minPrice });
      }

      if (filters.maxPrice) {
        queryBuilder.andWhere('listing.price <= :maxPrice', { maxPrice: filters.maxPrice });
      }

      // Filter by city (single or multiple)
      if (filters.city) {
        queryBuilder.andWhere('address.city = :city', { city: filters.city });
      } else if (filters.cities && filters.cities.length > 0) {
        const normalizeCity = (value: string) =>
          value
            .toLowerCase()
            .replace(/ə/g, 'e')
            .replace(/ğ/g, 'g')
            .replace(/ı/g, 'i')
            .replace(/ö/g, 'o')
            .replace(/ü/g, 'u')
            .replace(/ş/g, 's')
            .replace(/ç/g, 'c');

        const normalizedCities = filters.cities.map(normalizeCity);

        queryBuilder.andWhere(
          `translate(lower(address.city), 'əğıöüşç', 'egiousc') IN (:...cities)`,
          { cities: normalizedCities },
        );
      }

      // Filter by district (support multiple comma-separated: "Əhmədli, Nəsimi" → OR match)
      if (filters.district) {
        const districts = filters.district
          .split(',')
          .map((d) => d.trim())
          .filter(Boolean);
        if (districts.length > 0) {
          const conditions = districts
            .map((_, i) => `address.district ILIKE :district${i}`)
            .join(' OR ');
          const params = Object.fromEntries(districts.map((d, i) => [`district${i}`, `%${d}%`]));
          queryBuilder.andWhere(`(${conditions})`, params);
        }
      }

      if (filters.search) {
        // Use PostgreSQL full-text search with tsvector (GIN-indexed, much faster than ILIKE)
        // plainto_tsquery handles user input safely (no special syntax needed)
        queryBuilder.andWhere(`listing.search_vector @@ plainto_tsquery('simple', :search)`, {
          search: filters.search,
        });
      }

      // Bounding box geo filter for map search
      if (
        filters.swLat !== undefined &&
        filters.swLng !== undefined &&
        filters.neLat !== undefined &&
        filters.neLng !== undefined
      ) {
        queryBuilder.andWhere(
          'address.lat BETWEEN :swLat AND :neLat AND address.lng BETWEEN :swLng AND :neLng',
          {
            swLat: filters.swLat,
            neLat: filters.neLat,
            swLng: filters.swLng,
            neLng: filters.neLng,
          },
        );
      }

      if (filters.ownerId) {
        queryBuilder.andWhere('listing.ownerId = :ownerId', { ownerId: filters.ownerId });
      }

      // Property details filters (from JSONB property_details column - use snake_case for database column)
      // Handle room count filtering - single or multiple
      const hasMinRoomCount =
        (filters as ListingFilters & { minRoomCount?: number }).minRoomCount !== undefined;
      const hasRoomCounts = filters.roomCounts && filters.roomCounts.length > 0;

      if (filters.roomCount !== undefined && !hasMinRoomCount) {
        // Single room count (and no "5+")
        queryBuilder.andWhere("listing.property_details->>'roomCount' = :roomCount", {
          roomCount: filters.roomCount.toString(),
        });
      } else if (hasRoomCounts || hasMinRoomCount) {
        // Multiple room counts or "5+" - build OR condition
        const conditions: string[] = [];
        const params: Record<string, string | number | string[]> = {};

        if (hasRoomCounts) {
          conditions.push("listing.property_details->>'roomCount' IN (:...roomCounts)");
          params.roomCounts = filters.roomCounts!.map((rc) => rc.toString());
        }

        if (hasMinRoomCount) {
          conditions.push(
            "CAST(listing.property_details->>'roomCount' AS INTEGER) >= :minRoomCount",
          );
          params.minRoomCount = (
            filters as ListingFilters & { minRoomCount?: number }
          ).minRoomCount;
        }

        // Combine with OR
        if (conditions.length > 0) {
          queryBuilder.andWhere(`(${conditions.join(' OR ')})`, params);
        }
      }

      if (filters.minArea !== undefined) {
        queryBuilder.andWhere("CAST(listing.property_details->>'area' AS DECIMAL) >= :minArea", {
          minArea: filters.minArea,
        });
      }

      if (filters.maxArea !== undefined) {
        queryBuilder.andWhere("CAST(listing.property_details->>'area' AS DECIMAL) <= :maxArea", {
          maxArea: filters.maxArea,
        });
      }

      if (filters.minLandAreaSot !== undefined) {
        queryBuilder.andWhere(
          "CAST(listing.property_details->>'landAreaSot' AS DECIMAL) >= :minLandAreaSot",
          {
            minLandAreaSot: filters.minLandAreaSot,
          },
        );
      }

      if (filters.maxLandAreaSot !== undefined) {
        queryBuilder.andWhere(
          "CAST(listing.property_details->>'landAreaSot' AS DECIMAL) <= :maxLandAreaSot",
          {
            maxLandAreaSot: filters.maxLandAreaSot,
          },
        );
      }

      if (filters.minFloor !== undefined) {
        queryBuilder.andWhere("CAST(listing.property_details->>'floor' AS INTEGER) >= :minFloor", {
          minFloor: filters.minFloor,
        });
      }

      if (filters.maxFloor !== undefined) {
        queryBuilder.andWhere("CAST(listing.property_details->>'floor' AS INTEGER) <= :maxFloor", {
          maxFloor: filters.maxFloor,
        });
      }

      if (filters.renovationStatus) {
        // Handle both explicit 'renovated' and NULL/undefined cases
        // If filtering for 'renovated', also include listings where renovationStatus is NULL (defaults to renovated)
        if (filters.renovationStatus === 'renovated') {
          queryBuilder.andWhere(
            "(listing.property_details->>'renovationStatus' = :renovationStatus OR listing.property_details->>'renovationStatus' IS NULL)",
            {
              renovationStatus: filters.renovationStatus,
            },
          );
        } else {
          // For 'not_renovated', only match explicit values
          queryBuilder.andWhere(
            "listing.property_details->>'renovationStatus' = :renovationStatus",
            {
              renovationStatus: filters.renovationStatus,
            },
          );
        }
      }

      if (filters.hasTitleDeed !== undefined) {
        queryBuilder.andWhere("listing.property_details->>'hasTitleDeed' = :hasTitleDeed", {
          hasTitleDeed: filters.hasTitleDeed.toString(),
        });
      }

      if (filters.hasMortgage !== undefined) {
        queryBuilder.andWhere("listing.property_details->>'hasMortgage' = :hasMortgage", {
          hasMortgage: filters.hasMortgage.toString(),
        });
      }

      if (filters.rentalType) {
        queryBuilder.andWhere("listing.property_details->>'rentalType' = :rentalType", {
          rentalType: filters.rentalType,
        });
      }

      // officeType filter - only applies to Ofis (COMMERCIAL + commercialType='office')
      // Ofis sub-types: Biznes mərkəzi (business_center), Ev/Mənzil (house_apartment), Villa (villa)
      if (filters.officeType) {
        // Only filter by officeType if we're filtering for Ofis (COMMERCIAL + commercialType='office')
        const commercialType = filters.commercialType;
        if (
          filters.propertyCategory === PropertyCategory.COMMERCIAL &&
          commercialType === 'office'
        ) {
          queryBuilder.andWhere("listing.property_details->>'officeType' = :officeType", {
            officeType: filters.officeType,
          });
        }
      }

      if (filters.excludeFirstFloor) {
        queryBuilder.andWhere("CAST(listing.property_details->>'floor' AS INTEGER) != 1");
      }

      if (filters.excludeTopFloor) {
        queryBuilder.andWhere(
          "(CAST(listing.property_details->>'floor' AS INTEGER) != CAST(listing.property_details->>'totalFloors' AS INTEGER) OR listing.property_details->>'totalFloors' IS NULL)",
        );
      }

      if (filters.onlyTopFloor) {
        queryBuilder.andWhere(
          "CAST(listing.property_details->>'floor' AS INTEGER) = CAST(listing.property_details->>'totalFloors' AS INTEGER) AND listing.property_details->>'totalFloors' IS NOT NULL",
        );
      }

      // Yalnız tikinti şirkətləri = Only construction companies = listings from residential complexes (kompleks)
      if (filters.onlyDevelopers) {
        queryBuilder.andWhere('listing.residentialComplexId IS NOT NULL');
      }

      if (filters.listingId) {
        queryBuilder.andWhere('listing.id ILIKE :listingId', {
          listingId: `%${filters.listingId}%`,
        });
      }

      // Exclude specific listing IDs (e.g., to prevent duplicates with VIP Elanlar section)
      // bina.az behavior: VIP Elanlar shows first ~8 VIP + Premium, Elanlar section excludes those IDs
      const excludeListingIds = filters.excludeListingIds;
      if (excludeListingIds && excludeListingIds.length > 0) {
        queryBuilder.andWhere('listing.id NOT IN (:...excludeIds)', {
          excludeIds: excludeListingIds,
        });
      }

      // bina.az Elanlar section: Only show promoted listings that were recently promoted
      // This explains why SOME promoted listings appear (not all) - only recently promoted ones
      // Logic: If listing has promotion, only include if promotion started within last N days
      const onlyRecentlyPromoted =
        filters.onlyRecentlyPromoted === true || String(filters.onlyRecentlyPromoted) === 'true';
      const recentlyPromotedDays =
        filters.recentlyPromotedDays != null
          ? typeof filters.recentlyPromotedDays === 'string'
            ? parseInt(filters.recentlyPromotedDays, 10)
            : filters.recentlyPromotedDays
          : 30;

      if (onlyRecentlyPromoted) {
        // For listings WITH promotions: Only include if promotion started recently (within last N days)
        // For listings WITHOUT promotions: Include all (regular listings)
        // Use make_interval for safe parameter binding (INTERVAL '1 day' * param can be DB-dependent)
        const days = Math.max(1, Math.min(365, recentlyPromotedDays));
        // make_interval(years, months, weeks, days, hours, mins, secs) - positional for compatibility
        queryBuilder.andWhere(
          `(
            NOT EXISTS (
              SELECT 1 FROM promotions
              WHERE promotions.listing_id = listing.id
              AND promotions.status = 'active'
              AND promotions.start_at < NOW()
              AND promotions.end_at > NOW()
            )
            OR
            EXISTS (
              SELECT 1 FROM promotions
              WHERE promotions.listing_id = listing.id
              AND promotions.status = 'active'
              AND promotions.start_at < NOW()
              AND promotions.end_at > NOW()
              AND promotions.start_at >= NOW() - make_interval(0, 0, 0, :recentlyPromotedDays, 0, 0, 0)
            )
          )`,
          { recentlyPromotedDays: days },
        );
      }

      // Only show published listings for public (unless status filter is explicitly set)
      // Also exclude expired listings (they should have status = EXPIRED, but double-check expiresAt)
      if (!filters.status && !filters.ownerId) {
        queryBuilder.andWhere('listing.status = :publishedStatus', {
          publishedStatus: ListingStatus.PUBLISHED,
        });
        // Exclude listings that have expired (expiresAt < NOW)
        queryBuilder.andWhere('(listing.expiresAt IS NULL OR listing.expiresAt > NOW())');
      }

      // Filter by residential complex (kompleks)
      // If residentialComplexId is provided, show only listings from that kompleks
      // If residentialComplexId is explicitly null, exclude kompleks listings (for agency section)
      if (filters.residentialComplexId !== undefined) {
        if (filters.residentialComplexId === null) {
          // Exclude kompleks listings (industry standard: kompleks listings don't appear in agency section)
          queryBuilder.andWhere('listing.residentialComplexId IS NULL');
        } else {
          // Show only listings from this specific kompleks
          queryBuilder.andWhere('listing.residentialComplexId = :residentialComplexId', {
            residentialComplexId: filters.residentialComplexId,
          });
        }
      }

      // Filter by metro stations and landmarks (proximity-based)
      // Combine all proximity conditions into a single OR clause
      const hasMetroFilters = filters.metroStationIds && filters.metroStationIds.length > 0;
      const hasLandmarkFilters = filters.landmarkIds && filters.landmarkIds.length > 0;

      if (hasMetroFilters || hasLandmarkFilters) {
        const allProximityConditions: string[] = [];
        const allProximityParams: Record<string, number | string | string[]> = {};
        let paramIndex = 0;

        // Add metro station conditions
        if (hasMetroFilters) {
          const metroStations = await this.metroStationsRepository.find({
            where: { id: In(filters.metroStationIds!) },
          });

          if (metroStations.length > 0) {
            const radius = filters.metroRadius || 2; // Default 2 km

            metroStations.forEach((station) => {
              if (station.latitude && station.longitude) {
                // Use Haversine formula in SQL
                // 6371 is Earth's radius in km
                const condition = `(
                  6371 * acos(
                    cos(radians(:proxLat${paramIndex})) * cos(radians(address.lat)) *
                    cos(radians(address.lng) - radians(:proxLng${paramIndex})) +
                    sin(radians(:proxLat${paramIndex})) * sin(radians(address.lat))
                  )
                ) <= :proxRadius${paramIndex}`;
                allProximityConditions.push(condition);
                allProximityParams[`proxLat${paramIndex}`] = station.latitude;
                allProximityParams[`proxLng${paramIndex}`] = station.longitude;
                allProximityParams[`proxRadius${paramIndex}`] = radius;
                paramIndex++;
              }
            });
          }
        }

        // Add landmark conditions
        if (hasLandmarkFilters) {
          const landmarks = await this.landmarksRepository.find({
            where: { id: In(filters.landmarkIds!) },
          });

          if (landmarks.length > 0) {
            const radius = filters.landmarkRadius || 2; // Default 2 km

            landmarks.forEach((landmark) => {
              if (landmark.latitude && landmark.longitude) {
                // Use Haversine formula in SQL
                const condition = `(
                  6371 * acos(
                    cos(radians(:proxLat${paramIndex})) * cos(radians(address.lat)) *
                    cos(radians(address.lng) - radians(:proxLng${paramIndex})) +
                    sin(radians(:proxLat${paramIndex})) * sin(radians(address.lat))
                  )
                ) <= :proxRadius${paramIndex}`;
                allProximityConditions.push(condition);
                allProximityParams[`proxLat${paramIndex}`] = landmark.latitude;
                allProximityParams[`proxLng${paramIndex}`] = landmark.longitude;
                allProximityParams[`proxRadius${paramIndex}`] = radius;
                paramIndex++;
              }
            });
          }
        }

        // Apply all proximity conditions with OR (listing must be near ANY selected location)
        if (allProximityConditions.length > 0) {
          queryBuilder.andWhere(`(${allProximityConditions.join(' OR ')})`, allProximityParams);
        }
      }

      // bina.az behavior: Default (no filters) shows only promoted listings
      // When onlyPromoted=true, show only listings with active promotions (VIP, Premium, Highlight)
      // BUT: Skip this if vippedOnly is set (vippedOnly takes precedence and excludes Highlight)
      // BUT: If there are no promoted listings, fall back to showing all listings
      if (filters.onlyPromoted && !vippedOnly) {
        // First, check if there are any promoted listings
        // We'll apply the filter, but if results are empty, the frontend can handle fallback
        // For now, we'll use a LEFT JOIN approach that allows fallback
        // Actually, let's check count first - but that requires a separate query
        // Better approach: Apply the filter, but if no results, frontend will retry without onlyPromoted
        queryBuilder.andWhere(
          `EXISTS (
            SELECT 1 FROM promotions 
            WHERE promotions.listing_id = listing.id 
            AND promotions.status = 'active'
            AND promotions.start_at < NOW()
            AND promotions.end_at > NOW()
            AND promotions.type IN ('top_placement', 'featured', 'highlight')
          )`,
        );
      }

      // Exclude promoted listings if flag is set (for separate sections display)
      // Includes all promotion types: VIP (top_placement), Premium (featured), and Highlight
      if (filters.excludePromoted) {
        queryBuilder.andWhere(
          `NOT EXISTS (
            SELECT 1 FROM promotions
            WHERE promotions.listing_id = listing.id
            AND promotions.status = 'active'
            AND promotions.start_at < NOW()
            AND promotions.end_at > NOW()
            AND promotions.type IN ('top_placement', 'featured', 'highlight')
          )`,
        );
      }

      // bina.az Elanlar section: Exclude VIP + Premium (already shown in VIP Elanlar section)
      // But keep Highlight and Regular listings
      // This prevents duplicates between VIP Elanlar and Elanlar sections
      const excludeVIPAndPremium =
        filters.excludeVIPAndPremium === true || String(filters.excludeVIPAndPremium) === 'true';
      if (excludeVIPAndPremium) {
        queryBuilder.andWhere(
          `NOT EXISTS (
            SELECT 1 FROM promotions
            WHERE promotions.listing_id = listing.id
            AND promotions.status = 'active'
            AND promotions.start_at < NOW()
            AND promotions.end_at > NOW()
            AND promotions.type IN ('top_placement', 'featured')
          )`,
        );
      }

      // Filter by specific promotion type (for filtered VIP/Premium sections)
      // This allows efficient server-side filtering instead of client-side filtering
      // Type assertion needed until shared package types are fully synced
      const promotionType = filters.promotionType;
      if (promotionType) {
        queryBuilder.andWhere(
          `EXISTS (
            SELECT 1 FROM promotions
            WHERE promotions.listing_id = listing.id
            AND promotions.status = 'active'
            AND promotions.start_at < NOW()
            AND promotions.end_at > NOW()
            AND promotions.type = :promotionType
          )`,
          { promotionType },
        );
      }

      // bina.az /items/vipped style: ONLY VIP + Premium listings (no Highlight, no regular)
      // This filter ensures ONLY listings with active VIP (top_placement) or Premium (featured) promotions
      if (vippedOnly) {
        queryBuilder.andWhere(
          `EXISTS (
            SELECT 1 
            FROM promotions vip_promo
            WHERE vip_promo.listing_id = listing.id
            AND vip_promo.status = 'active'
            AND vip_promo.start_at < NOW()
            AND vip_promo.end_at > NOW()
            AND vip_promo.type IN ('top_placement', 'featured')
          )`,
        );
      }

      // Promotion Priority Sorting
      // Priority: TOP_PLACEMENT (VIP) = 1, FEATURED (Premium) = 2, HIGHLIGHT = 3, Regular = 4
      // This ensures promoted listings appear first in search results
      // Note: Using database NOW() for consistent timezone handling
      queryBuilder.addSelect(
        `CASE 
            WHEN EXISTS (
              SELECT 1 FROM promotions 
              WHERE promotions.listing_id = listing.id 
              AND promotions.type = 'top_placement' 
              AND promotions.status = 'active'
              AND promotions.start_at < NOW()
              AND promotions.end_at > NOW()
            ) THEN 1
            WHEN EXISTS (
              SELECT 1 FROM promotions 
              WHERE promotions.listing_id = listing.id 
              AND promotions.type = 'featured' 
              AND promotions.status = 'active'
              AND promotions.start_at < NOW()
              AND promotions.end_at > NOW()
            ) THEN 2
            WHEN EXISTS (
              SELECT 1 FROM promotions 
              WHERE promotions.listing_id = listing.id 
              AND promotions.type = 'highlight' 
              AND promotions.status = 'active'
              AND promotions.start_at < NOW()
              AND promotions.end_at > NOW()
            ) THEN 3
            ELSE 4
          END`,
        'promotion_priority',
      );

      // Sorting - First by promotion priority, then by user-selected sort
      // bina.az behavior: Promoted listings at top, then regular listings by selected sort
      // BUT: Elanlar section skips promotion priority and mixes all types together
      const sortBy: 'price' | 'createdAt' | 'publishedAt' | 'updatedAt' | 'area' =
        filters.sortBy || 'publishedAt'; // Default: most recently published first
      const sortOrder = filters.sortOrder || 'desc';
      const skipPromotionPriority =
        filters.skipPromotionPriority === true || String(filters.skipPromotionPriority) === 'true';

      // bina.az Elanlar section: Skip promotion priority, mix all types together
      // Order by user-selected sort only (most recent published first by default)
      if (!skipPromotionPriority) {
        // Order: 1) Promoted listings first (by priority), 2) Then by user-selected sort
        queryBuilder.orderBy('promotion_priority', 'ASC'); // Lower number = higher priority (VIP first)
      }

      // Handle different sort fields - some are in JSONB propertyDetails
      if (sortBy === 'area') {
        // Area is stored in property_details JSONB - cast to numeric for proper sorting
        queryBuilder.addOrderBy(
          `CAST(listing.property_details->>'area' AS DECIMAL)`,
          sortOrder.toUpperCase() as 'ASC' | 'DESC',
        );
      } else {
        // Regular column sorting (price, publishedAt, createdAt, updatedAt)
        queryBuilder.addOrderBy(`listing.${sortBy}`, sortOrder.toUpperCase() as 'ASC' | 'DESC');
      }

      // Pagination
      queryBuilder.skip(skip).take(limit);

      const [listings, total] = await queryBuilder.getManyAndCount();

      // CRITICAL SAFETY CHECK: If vippedOnly is true, ensure ONLY VIP and Premium listings are returned
      // This double-checks the SQL filter and removes any regular/Highlight listings that slip through
      let filteredListings = listings;
      if (vippedOnly) {
        filteredListings = listings.filter((listing) => {
          // Must have at least one active VIP (top_placement) or Premium (featured) promotion
          return (
            listing.promotions?.some(
              (p) =>
                p.status === 'active' &&
                new Date(p.startAt) < new Date() &&
                new Date(p.endAt) > new Date() &&
                (p.type === 'top_placement' || p.type === 'featured'),
            ) ?? false
          );
        });
      }

      return {
        data: await Promise.all(filteredListings.map((listing) => this.toResponse(listing))),
        total: vippedOnly ? filteredListings.length : total,
        page,
        limit,
        totalPages: Math.ceil((vippedOnly ? filteredListings.length : total) / limit),
      };
    } catch (error: unknown) {
      console.error('Error in findAll:', error);
      const errorMessage = getErrorMessage(error);
      throw new BadRequestException(`Failed to fetch listings: ${errorMessage}`);
    }
  }

  async findOne(id: string, skipViewCount: boolean = false): Promise<ListingResponse> {
    // Use QueryBuilder with explicit relations to avoid N+1 queries
    const listing = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .leftJoinAndSelect(
        'owner.agencyMemberships',
        'agencyMembership',
        'agencyMembership.isActive = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .where('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Increment view count when listing is viewed (unless skipped for metadata)
    // Use Redis for batching to avoid database bottleneck
    if (!skipViewCount) {
      await this.redisService.incr(`listing:views:${id}`);
      // View count will be flushed to database periodically via cron job
    }

    return await this.toResponse(listing);
  }

  async update(id: string, userId: string, dto: UpdateListingDto): Promise<ListingResponse> {
    // Sanitize user input to prevent XSS attacks
    if (dto.title) {
      dto.title = this.sanitizeService.sanitizeListingContent(dto.title);
    }
    if (dto.description) {
      dto.description = this.sanitizeService.sanitizeListingContent(dto.description);
    }
    if (dto.address && typeof dto.address === 'object') {
      Object.keys(dto.address).forEach((key) => {
        if (typeof dto.address[key] === 'string') {
          dto.address[key] = this.sanitizeService.sanitizeAddress(dto.address[key]);
        }
      });
    }
    // Use QueryBuilder with all relations to prevent N+1 queries
    const listing = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .where('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Check if user is super admin - super admins can update any listing
    const isSuperAdmin = await this.adminService.isUserSuperAdmin(userId);

    // Check ownership (unless super admin)
    if (!isSuperAdmin && listing.ownerId !== userId) {
      throw new ForbiddenException('You can only update your own listings');
    }

    // Update listing fields
    if (dto.title !== undefined) listing.title = dto.title;
    if (dto.description !== undefined) listing.description = dto.description;
    if (dto.price !== undefined) listing.price = dto.price;
    if (dto.propertyCategory !== undefined) listing.propertyCategory = dto.propertyCategory;
    if (dto.ownerType !== undefined) listing.ownerType = dto.ownerType;

    // Handle residentialComplexId update
    if (dto.residentialComplexId !== undefined) {
      const oldComplexId = listing.residentialComplexId;
      const newComplexId = dto.residentialComplexId;

      listing.residentialComplexId = newComplexId || null;

      // Update listing counts for both old and new kompleks
      try {
        if (oldComplexId && oldComplexId !== newComplexId) {
          await this.residentialComplexesService.updateListingCount(oldComplexId);
        }
        if (newComplexId && newComplexId !== oldComplexId) {
          await this.residentialComplexesService.updateListingCount(newComplexId);
        }
      } catch (error) {
        // Log error but don't fail listing update
        console.error('Error updating kompleks listing counts:', error);
      }
    }

    // Update address if provided
    if (dto.address && listing.address) {
      Object.assign(listing.address, dto.address);
      await this.addressesRepository.save(listing.address);
    }

    // Update address district from root-level field (frontend sends it at root)
    if (dto.district && listing.address) {
      listing.address.district = dto.district;
      await this.addressesRepository.save(listing.address);
    }

    // Extract and merge property details
    const propertyDetailsUpdates: Partial<PropertyDetails> = {};
    if (dto.roomCount !== undefined) propertyDetailsUpdates.roomCount = dto.roomCount;
    if (dto.area !== undefined) propertyDetailsUpdates.area = dto.area;
    if (dto.landAreaSot !== undefined) propertyDetailsUpdates.landAreaSot = dto.landAreaSot;
    if (dto.floor !== undefined) propertyDetailsUpdates.floor = dto.floor;
    if (dto.totalFloors !== undefined) propertyDetailsUpdates.totalFloors = dto.totalFloors;
    if (dto.renovationStatus !== undefined) propertyDetailsUpdates.renovationStatus = dto.renovationStatus;
    if (dto.hasTitleDeed !== undefined) propertyDetailsUpdates.hasTitleDeed = dto.hasTitleDeed;
    if (dto.hasMortgage !== undefined) propertyDetailsUpdates.hasMortgage = dto.hasMortgage;
    if (dto.rentalType !== undefined) propertyDetailsUpdates.rentalType = dto.rentalType;
    if (dto.officeType !== undefined) propertyDetailsUpdates.officeType = dto.officeType;
    if (dto.commercialType !== undefined) propertyDetailsUpdates.commercialType = dto.commercialType;
    if (dto.buildingType !== undefined) propertyDetailsUpdates.buildingType = dto.buildingType;
    if (dto.contactName !== undefined) propertyDetailsUpdates.contactName = dto.contactName;
    if (dto.contactEmail !== undefined) propertyDetailsUpdates.contactEmail = dto.contactEmail;
    if (dto.contactPhone !== undefined) propertyDetailsUpdates.contactPhone = dto.contactPhone;
    if (dto.additionalInfo !== undefined) propertyDetailsUpdates.additionalInfo = dto.additionalInfo;

    if (Object.keys(propertyDetailsUpdates).length > 0) {
      listing.propertyDetails = {
        ...((listing.propertyDetails as Partial<PropertyDetails>) || {}),
        ...propertyDetailsUpdates,
      };
    }

    // Update listingType if provided
    if (dto.listingType !== undefined) listing.listingType = dto.listingType;

    const updated = await this.listingsRepository.save(listing);

    // Check if listing was published and now needs re-moderation after edit
    // Only notify if listing was published and significant changes were made
    if (
      listing.status === ListingStatus.PUBLISHED &&
      (dto.title || dto.price || dto.description || dto.propertyCategory)
    ) {
      try {
        // Check if user requires manual approval for edits
        const requiresApproval = await this.userTierService.requiresManualApproval(userId);

        if (requiresApproval) {
          // Run validation on updated listing
          const validationResult = await this.validationService.validateListing(
            dto as CreateListingDtoClass,
            updated.id,
          );

          // Change status to pending for re-moderation
          updated.status = ListingStatus.PENDING;
          await this.listingsRepository.save(updated);

          // Save validation history for re-moderation
          await this.validationService.saveValidationResult(
            updated.id,
            'rule_based',
            validationResult,
          );
          console.log(
            `✅ Validation history saved for listing edit (re-moderation): ${updated.id}`,
          );

          // Create admin notification for listing edit requiring re-moderation
          const notification = await this.adminNotificationService.notifyListingEdited(
            updated.id,
            updated.title || 'Başlıqsız elan',
            userId,
          );

          // Broadcast notification via WebSocket
          try {
            await this.notificationGateway.broadcastNotification(notification);
          } catch (wsError: unknown) {
            console.warn(
              `⚠️ WebSocket broadcast failed for edit notification:`,
              getErrorMessage(wsError),
            );
          }
        }
      } catch (error: unknown) {
        console.error('❌ Error creating edit notification:', error);
        // Don't fail update if notification fails
      }
    }

    return this.findOne(updated.id);
  }

  async submitForApproval(id: string, userId: string): Promise<ListingResponse> {
    // Use QueryBuilder with all relations to prevent N+1 queries
    const listing = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .where('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Check if user is super admin - super admins can submit any listing
    const isSuperAdmin = await this.adminService.isUserSuperAdmin(userId);

    // Check ownership (unless super admin)
    if (!isSuperAdmin && listing.ownerId !== userId) {
      throw new ForbiddenException('You can only submit your own listings');
    }

    if (listing.status !== ListingStatus.DRAFT) {
      throw new BadRequestException('Only draft listings can be submitted');
    }

    // Check for duplicate images (industry standard: same images = duplicate listing)
    if (listing.media && listing.media.length > 0) {
      const imageHashes = listing.media.map((m) => m.imageHash).filter((h): h is string => !!h);

      if (imageHashes.length > 0) {
        const propertyDetails = listing.propertyDetails as PropertyDetails | undefined;
        const phoneNumber = propertyDetails?.contactPhone;

        const duplicateCheck = await this.duplicateDetectionService.checkDuplicateImages(
          imageHashes,
          phoneNumber,
          listing.id, // Exclude current listing
        );

        // If duplicate images found with same phone number, reject
        if (
          duplicateCheck.hasDuplicates &&
          duplicateCheck.duplicateListings &&
          duplicateCheck.duplicateListings.length > 0
        ) {
          throw new BadRequestException({
            message:
              'These images have already been used in another listing. Please edit your existing listing or upload new images.',
            messageAz:
              'Bu şəkillər artıq başqa elanda istifadə olunub. Zəhmət olmasa mövcud elanınızı redaktə edin və ya yeni şəkillər yükləyin.',
            field: 'media',
          });
        }
      }
    }

    listing.status = ListingStatus.PENDING;
    const updated = await this.listingsRepository.save(listing);
    return this.findOne(updated.id);
  }

  async approveListing(id: string, userId?: string): Promise<ListingResponse> {
    // Use QueryBuilder with all relations to prevent N+1 queries
    const listing = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .where('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.status !== ListingStatus.PENDING) {
      throw new BadRequestException('Only pending listings can be approved');
    }

    // Approve and immediately publish (full duration from approval / go-live)
    listing.expiresAt = await this.expirationService.setExpirationDate(listing.ownerId);
    listing.status = ListingStatus.PUBLISHED;
    listing.publishedAt = new Date();
    const updated = await this.listingsRepository.save(listing);

    // Log to audit log if userId provided (for user-initiated approval, not admin)
    if (userId && userId !== listing.ownerId) {
      try {
        await this.auditLogService.logListingApproval(
          userId,
          updated.id,
          updated.title || 'Başlıqsız elan',
          {
            metadata: {
              previousStatus: ListingStatus.PENDING,
              ownerId: listing.ownerId,
              approvedBy: userId,
            },
          },
        );
      } catch (error) {
        console.error('Error logging approval to audit log:', error);
      }
    }

    return this.findOne(updated.id);
  }

  async rejectListing(id: string, reason: string, adminId?: string): Promise<ListingResponse> {
    // Use QueryBuilder with all relations to prevent N+1 queries
    const listing = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect('listing.residentialComplex', 'residentialComplex')
      .where('listing.id = :id', { id })
      .getOne();

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    if (listing.status !== ListingStatus.PENDING) {
      throw new BadRequestException('Only pending listings can be rejected');
    }

    listing.status = ListingStatus.REJECTED;
    listing.rejectionReason = reason;
    const updated = await this.listingsRepository.save(listing);

    // Send notification
    try {
      await this.notificationService.sendListingRejectedNotification(updated.id, reason);
    } catch (error) {
      console.error('Error sending rejection notification:', error);
    }

    // Log to audit log
    if (adminId) {
      try {
        await this.auditLogService.logListingRejection(
          adminId,
          updated.id,
          updated.title || 'Başlıqsız elan',
          reason,
          {
            metadata: {
              autoRejected: false,
            },
          },
        );
      } catch (error) {
        console.error('Error logging rejection to audit log:', error);
      }
    }

    return this.findOne(updated.id);
  }

  async delete(id: string, userId: string): Promise<void> {
    const listing = await this.listingsRepository.findOne({ where: { id } });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Check if user is super admin - super admins can delete any listing
    const isSuperAdmin = await this.adminService.isUserSuperAdmin(userId);

    // Check ownership (unless super admin)
    if (!isSuperAdmin && listing.ownerId !== userId) {
      throw new ForbiddenException('You can only delete your own listings');
    }

    // Log to audit log before deletion
    try {
      // Determine actor type
      const isAdmin = await this.adminService.isUserSuperAdmin(userId);
      const actorType = isAdmin ? 'admin' : 'customer';

      await this.auditLogService.logDelete(
        AuditModuleEnum.LISTINGS,
        actorType as ActorType,
        userId,
        'listing',
        listing.id,
        {
          title: listing.title,
          status: listing.status,
          propertyCategory: listing.propertyCategory,
          price: listing.price,
        },
        {
          entityName: listing.title || 'Başlıqsız elan',
          request: undefined, // No request object available in service method
        },
      );
    } catch (error) {
      console.error('Error logging deletion to audit log:', error);
    }

    await this.listingsRepository.remove(listing);
  }

  /**
   * Bulk delete listings (admin only)
   * @param ids Array of listing IDs to delete
   * @param adminId ID of the admin performing the bulk delete
   * @returns Number of successfully deleted listings
   */
  async bulkDelete(ids: string[], adminId: string): Promise<{ deleted: number }> {
    if (!ids || ids.length === 0) {
      throw new BadRequestException('No listing IDs provided');
    }

    let deletedCount = 0;
    const errors: string[] = [];

    for (const id of ids) {
      try {
        const listing = await this.listingsRepository.findOne({ where: { id } });

        if (!listing) {
          errors.push(`Listing ${id} not found`);
          continue;
        }

        // Log to audit log before deletion
        try {
          await this.auditLogService.logDelete(
            AuditModuleEnum.LISTINGS,
            ActorType.ADMIN,
            adminId,
            'listing',
            listing.id,
            {
              title: listing.title,
              status: listing.status,
              propertyCategory: listing.propertyCategory,
              price: listing.price,
            },
            {
              entityName: listing.title || 'Başlıqsız elan',
              request: undefined, // No request object available in service method
            },
          );
        } catch (error) {
          console.error(`Error logging deletion to audit log for listing ${id}:`, error);
        }

        await this.listingsRepository.remove(listing);
        deletedCount++;
      } catch (error: unknown) {
        errors.push(`Failed to delete listing ${id}: ${getErrorMessage(error)}`);
        console.error(`Error deleting listing ${id}:`, error);
      }
    }

    if (errors.length > 0 && deletedCount === 0) {
      throw new BadRequestException(`Failed to delete listings: ${errors.join('; ')}`);
    }

    return { deleted: deletedCount };
  }

  async findByOwner(
    ownerId: string,
    filters: { page?: number; limit?: number; status?: string },
  ): Promise<PaginatedResponse<ListingResponse>> {
    const page = filters.page || 1;
    const limit = Math.min(filters.limit || 20, 100);
    const skip = (page - 1) * limit;

    const queryBuilder = this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect(
        'owner.agencyMemberships',
        'agencyMembership',
        'agencyMembership.isActive = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .where('listing.ownerId = :ownerId', { ownerId });

    if (filters.status) {
      queryBuilder.andWhere('listing.status = :status', { status: filters.status });
    }

    const [listings, total] = await queryBuilder
      .orderBy('listing.createdAt', 'DESC')
      .skip(skip)
      .take(limit)
      .getManyAndCount();

    const listingResponses: ListingResponse[] = await Promise.all(
      listings.map((listing) => this.toResponse(listing)),
    );

    return {
      data: listingResponses,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async toResponse(listing: Listing): Promise<ListingResponse> {
    const owner = listing.owner as
      | (Customer & {
          agencyMemberships?: Array<{ isActive: boolean; agency?: { isActive: boolean } }>;
        })
      | null
      | undefined;

    // Get agency from loaded relation (no N+1 query issue)
    let agency = null;
    if (
      listing.ownerType === 'agent' &&
      owner &&
      owner.userType === 'agent' &&
      owner.agencyMemberships
    ) {
      // Find active agency membership
      const activeMembership = owner.agencyMemberships.find(
        (m) => m.isActive === true && m.agency?.isActive === true,
      );
      if (activeMembership && activeMembership.agency) {
        agency = activeMembership.agency;
      }
    }

    // Get current view count from Redis (pending flush) and add to database value
    // This ensures accurate view count display even before cron job flushes
    let viewCount = listing.viewCount || 0;
    try {
      const redisCountStr = await this.redisService.get(`listing:views:${listing.id}`);
      if (redisCountStr) {
        const redisCount = parseInt(redisCountStr, 10);
        if (!isNaN(redisCount) && redisCount > 0) {
          viewCount += redisCount;
        }
      }
    } catch (error) {
      // If Redis fails, just use database value (graceful degradation)
      console.warn(`Failed to get Redis view count for listing ${listing.id}:`, error);
    }

    return {
      id: listing.id,
      ownerId: listing.ownerId,
      title: listing.title,
      description: listing.description,
      price: Number(listing.price),
      listingType: listing.listingType,
      propertyCategory: listing.propertyCategory,
      ownerType: listing.ownerType,
      propertyDetails: listing.propertyDetails,
      addressId: listing.addressId,
      status: listing.status,
      publishedAt: listing.publishedAt,
      expiresAt: listing.expiresAt,
      viewCount: viewCount,
      createdAt: listing.createdAt,
      updatedAt: listing.updatedAt,
      version: listing.version,
      address: listing.address || {
        id: '',
        city: '',
        street: '',
      },
      media: (listing.media || []).map((mediaItem) => ({
        ...mediaItem,
        // Replace S3 URLs with API proxy URLs (use /api/v1/media for versioned API)
        url: `${apiServerOrigin()}/api/v1/media/${mediaItem.id}`,
        thumbUrl: mediaItem.thumbUrl
          ? `${apiServerOrigin()}/api/v1/media/${mediaItem.id}/thumb`
          : undefined,
      })),
      // Filter out expired promotions - only return active promotions that haven't expired
      promotions: (listing.promotions || []).filter((promo) => {
        const now = new Date();
        return promo.status === 'active' && promo.startAt < now && promo.endAt > now;
      }),
      // Include rejection reason so users can see why their listing was rejected
      rejectionReason: listing.rejectionReason || null,
      owner: owner
        ? {
            id: owner.id,
            mobileNumber: owner.mobileNumber,
            isVerified: owner.isVerified,
            profileData: owner.profileData,
            userType: (owner.userType || 'owner') as 'owner' | 'agent',
            // Include agency info if agent belongs to an agency, otherwise individual agent info
            agencyName: agency ? agency.name : undefined,
            agencyDescription: agency ? agency.description : undefined,
            agencyLogoUrl: agency ? agency.logoUrl : undefined,
            agencyBannerUrl: agency ? agency.bannerUrl : undefined,
            agencyAddress: agency ? agency.address : undefined,
            agencyWorkingHours: agency ? agency.workingHours : undefined,
            agencyId: agency ? agency.id : undefined, // Add agencyId for linking
            createdAt: owner.createdAt,
            updatedAt: owner.updatedAt,
          }
        : undefined,
      residentialComplex: listing.residentialComplex
        ? {
            id: listing.residentialComplex.id,
            name: listing.residentialComplex.name,
            nameAz: listing.residentialComplex.nameAz,
            nameRu: listing.residentialComplex.nameRu,
            logoUrl: listing.residentialComplex.logoUrl,
            coverImageUrl: listing.residentialComplex.coverImageUrl,
          }
        : undefined,
    } as ListingResponse;
  }

  /**
   * Get featured/promoted listings for homepage
   * Returns listings with active promotions (FEATURED, TOP_PLACEMENT, HIGHLIGHT)
   */
  /**
   * Fetch promoted listings by IDs, auto-republishing any expired ones that have active promotions.
   * This repairs data where a listing was promoted while expired (before auto-republish fix).
   */
  private async fetchPromotedListings(promotedIds: string[], limit: number): Promise<Listing[]> {
    if (promotedIds.length === 0) return [];

    // Fetch listings including EXPIRED (they may need auto-republish)
    const listings = await this.listingsRepository
      .createQueryBuilder('listing')
      .leftJoinAndSelect('listing.address', 'address')
      .leftJoinAndSelect('listing.media', 'media')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.promotions', 'promotions')
      .leftJoinAndSelect(
        'owner.agencyMemberships',
        'agencyMembership',
        'agencyMembership.isActive = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('agencyMembership.agency', 'agency')
      .where('listing.id IN (:...ids)', { ids: promotedIds })
      .andWhere('listing.status IN (:...statuses)', {
        statuses: [ListingStatus.PUBLISHED, ListingStatus.EXPIRED],
      })
      .take(limit)
      .getMany();

    // Auto-republish expired listings that have active promotions
    const expiredListings = listings.filter((l) => l.status === ListingStatus.EXPIRED);
    if (expiredListings.length > 0) {
      const now = new Date();
      const newExpiresAt = new Date();
      newExpiresAt.setDate(newExpiresAt.getDate() + 30);

      for (const listing of expiredListings) {
        await this.listingsRepository.update(listing.id, {
          status: ListingStatus.PUBLISHED,
          publishedAt: now,
          expiresAt: newExpiresAt,
        });
        listing.status = ListingStatus.PUBLISHED;
        listing.publishedAt = now;
        listing.expiresAt = newExpiresAt;
        this.logger.log(`Auto-republished expired listing ${listing.id} (has active promotion)`);
      }
    }

    return listings;
  }

  async getFeaturedListings(limit: number = 12): Promise<ListingResponse[]> {
    // Get promoted listing IDs from all promotion types
    const [featuredIds, topIds, highlightIds] = await Promise.all([
      this.promotionService.getPromotedListings(PromotionType.FEATURED, limit),
      this.promotionService.getPromotedListings(PromotionType.TOP_PLACEMENT, limit),
      this.promotionService.getPromotedListings(PromotionType.HIGHLIGHT, limit),
    ]);

    // Combine and deduplicate listing IDs (prioritize FEATURED > TOP_PLACEMENT > HIGHLIGHT)
    const allPromotedIds = [...new Set([...featuredIds, ...topIds, ...highlightIds])].slice(
      0,
      limit,
    );

    if (allPromotedIds.length === 0) {
      // If no promoted listings, return recent published listings
      const response = await this.findAll({
        status: ListingStatus.PUBLISHED,
        page: 1,
        limit,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      return response.data;
    }

    const listings = await this.fetchPromotedListings(allPromotedIds, limit);

    // Sort listings to maintain priority order (FEATURED first, then TOP_PLACEMENT, then HIGHLIGHT)
    const sortedListings = allPromotedIds
      .map((id) => listings.find((l) => l.id === id))
      .filter(Boolean);

    return Promise.all(sortedListings.map((listing) => this.toResponse(listing)));
  }

  /**
   * Get VIP listings (FEATURED promotions)
   * Returns listings with active FEATURED promotions for homepage VIP section
   * Frontend: "VIP Elan" button → PromotionType.FEATURED
   */
  async getVIPListings(limit: number = 12): Promise<ListingResponse[]> {
    const vipIds = await this.promotionService.getPromotedListings(PromotionType.FEATURED, limit);

    if (vipIds.length === 0) {
      return [];
    }

    const listings = await this.fetchPromotedListings(vipIds, limit);

    // Maintain order from promotion service
    const sortedListings = vipIds.map((id) => listings.find((l) => l.id === id)).filter(Boolean);

    return Promise.all(sortedListings.map((listing) => this.toResponse(listing)));
  }

  /**
   * Get Premium listings (TOP_PLACEMENT promotions)
   * Returns listings with active TOP_PLACEMENT promotions for homepage Premium section
   * Frontend: "Premium Elan" button → PromotionType.TOP_PLACEMENT
   */
  async getPremiumListings(limit: number = 12): Promise<ListingResponse[]> {
    const premiumIds = await this.promotionService.getPromotedListings(
      PromotionType.TOP_PLACEMENT,
      limit,
    );

    if (premiumIds.length === 0) {
      return [];
    }

    const listings = await this.fetchPromotedListings(premiumIds, limit);

    // Maintain order from promotion service
    const sortedListings = premiumIds
      .map((id) => listings.find((l) => l.id === id))
      .filter(Boolean);

    return Promise.all(sortedListings.map((listing) => this.toResponse(listing)));
  }

  /**
   * Auto-generate listing title from property details
   * Format: "{roomCount} otaqlı {category}, {area} m², {city}, {district}"
   */
  private generateListingTitle(
    dto: Pick<
      CreateListingDtoClass,
      'roomCount' | 'propertyCategory' | 'area' | 'district' | 'additionalInfo'
    >,
    address: Address,
  ): string {
    const parts: string[] = [];

    // Room count
    if (dto.roomCount) {
      parts.push(`${dto.roomCount} otaqlı`);
    }

    // Property category
    const categoryMap: Record<string, string> = {
      apartments: 'mənzil',
      houses: 'ev',
      new_construction: 'yeni tikili',
      commercial: 'kommersiya',
      land: 'torpaq',
    };
    const category = categoryMap[dto.propertyCategory ?? ''] || 'əmlak';
    parts.push(category);

    // Area
    if (dto.area) {
      parts.push(`${dto.area} m²`);
    }

    // City
    if (address.city) {
      parts.push(address.city);
    }

    // District
    if (address.district || dto.district) {
      parts.push(address.district || dto.district);
    }

    // If we have kompleks info, add it
    if (dto.additionalInfo) {
      const kompleksMatch = dto.additionalInfo.match(/([A-Za-z\s]+)\s+yaşayış\s+kompleksi/i);
      if (kompleksMatch) {
        parts.push(kompleksMatch[1]);
      }
    }

    return parts.join(', ') || 'Yeni elan';
  }

  /**
   * Flush view counts from Redis to database (runs every 5 minutes)
   * This batches view count updates to reduce database load
   */
  @Cron(CronExpression.EVERY_5_MINUTES)
  async flushViewCounts(): Promise<void> {
    try {
      const redis = this.redisService.getClient();
      const keys = await redis.keys('listing:views:*');

      if (keys.length === 0) {
        return;
      }

      // Batch update view counts
      const updates: Array<{ id: string; count: number }> = [];

      for (const key of keys) {
        const listingId = key.replace('listing:views:', '');
        const countStr = await redis.get(key);
        const count = parseInt(countStr || '0', 10);

        if (count > 0) {
          updates.push({ id: listingId, count });
          // Delete the key after reading (atomic operation)
          await redis.del(key);
        }
      }

      // Batch update database
      if (updates.length > 0) {
        for (const update of updates) {
          await this.listingsRepository
            .createQueryBuilder()
            .update(Listing)
            .set({ viewCount: () => `COALESCE(view_count, 0) + ${update.count}` })
            .where('id = :id', { id: update.id })
            .execute();
        }
        console.log(`✅ Flushed ${updates.length} view count updates to database`);
      }
    } catch (error) {
      console.error('Error flushing view counts:', error);
      // Don't throw - this is a background job, shouldn't break the app
    }
  }
}
