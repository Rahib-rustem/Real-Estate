import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  ValidationResult,
  ValidationError,
  ValidationSeverity,
  PropertyCategory,
  MediaType,
  ListingType,
} from '@apartments/shared';
import { ListingValidationEntity, Media } from '@apartments/database';
import { CreateListingDtoClass } from '../dto/create-listing.dto';
import {
  TEXT_VALIDATION,
  PHOTO_REQUIREMENTS,
  PRICE_RANGES,
  DAILY_RENT_PRICE_RANGE,
  PROPERTY_VALIDATION,
  PROHIBITED_KEYWORDS,
  VALIDATION_MESSAGES,
} from '../../common/constants/validation.constants';
import { ProfanityDetectionService } from './profanity-detection.service';

@Injectable()
export class ListingValidationService {
  constructor(
    @InjectRepository(ListingValidationEntity)
    private readonly validationRepository: Repository<ListingValidationEntity>,
    @InjectRepository(Media)
    private readonly mediaRepository: Repository<Media>,
    private readonly profanityDetectionService: ProfanityDetectionService,
  ) {}

  /**
   * Main validation method - runs all rule-based checks
   */
  async validateListing(dto: CreateListingDtoClass, listingId?: string): Promise<ValidationResult> {
    const errors: ValidationError[] = [];
    const warnings: ValidationError[] = [];

    // 1. Validate required fields
    this.validateRequiredFields(dto, errors);

    // 2. Validate text content
    await this.validateTextContent(dto, errors, warnings);

    // 3. Validate price
    this.validatePrice(dto, errors, warnings);

    // 4. Validate property details
    this.validatePropertyDetails(dto, warnings);

    // 5. Validate photos (if listingId is provided)
    if (listingId) {
      await this.validatePhotos(listingId, dto.propertyCategory, errors);
    }

    // Determine severity
    const hasCriticalErrors = errors.some((e) => e.severity === ValidationSeverity.CRITICAL);
    const severity = hasCriticalErrors
      ? ValidationSeverity.CRITICAL
      : warnings.length > 0
        ? ValidationSeverity.WARNING
        : null;

    // Calculate validation score (0.0 to 1.0)
    const score = this.calculateValidationScore(errors, warnings);

    const isValid = !hasCriticalErrors;

    // Log validation results for debugging
    console.log(`🔍 [ListingValidationService] Validation complete:`, {
      isValid,
      hasCriticalErrors,
      errorCount: errors.length,
      warningCount: warnings.length,
      severity,
      score: score?.toFixed(2),
      criticalErrors: errors
        .filter((e) => e.severity === ValidationSeverity.CRITICAL)
        .map((e) => e.field),
    });

    return {
      isValid,
      severity,
      errors,
      warnings,
      score,
    };
  }

  /**
   * Validate required fields
   */
  private validateRequiredFields(dto: CreateListingDtoClass, errors: ValidationError[]) {
    // Title is now optional - will be auto-generated if not provided
    // But if provided, it must be valid
    if (dto.title && dto.title.trim().length === 0) {
      errors.push(VALIDATION_MESSAGES.MISSING_TITLE);
    }

    // Description is now optional - can be empty
    // But if provided, it must be valid
    if (dto.description && dto.description.trim().length === 0) {
      errors.push(VALIDATION_MESSAGES.MISSING_DESCRIPTION);
    }

    if (dto.price === undefined || dto.price === null) {
      errors.push(VALIDATION_MESSAGES.INVALID_PRICE);
    }
  }

  /**
   * Validate text content (title and description)
   */
  private async validateTextContent(
    dto: CreateListingDtoClass,
    errors: ValidationError[],
    warnings: ValidationError[],
  ) {
    // Title validation (only if provided - auto-generation happens in service)
    if (dto.title && dto.title.trim().length > 0) {
      const title = dto.title.trim();

      // Length checks
      if (title.length < TEXT_VALIDATION.TITLE_MIN_LENGTH) {
        errors.push(VALIDATION_MESSAGES.TITLE_TOO_SHORT);
      }
      if (title.length > TEXT_VALIDATION.TITLE_MAX_LENGTH) {
        errors.push(VALIDATION_MESSAGES.TITLE_TOO_LONG);
      }

      // Excessive caps check
      if (this.hasExcessiveCaps(title)) {
        warnings.push(VALIDATION_MESSAGES.EXCESSIVE_CAPS);
      }

      // URL detection
      if (this.containsURL(title)) {
        errors.push(VALIDATION_MESSAGES.URL_IN_TITLE);
      }

      // Phone number in title
      if (this.containsPhoneNumber(title)) {
        warnings.push(VALIDATION_MESSAGES.PHONE_IN_TITLE);
      }

      // Prohibited keywords
      if (this.containsProhibitedKeywords(title)) {
        errors.push(VALIDATION_MESSAGES.PROHIBITED_CONTENT);
      }

      // Profanity detection (NEW - AI-powered)
      if (await this.profanityDetectionService.containsProfanity(title)) {
        errors.push({
          field: 'title',
          severity: ValidationSeverity.CRITICAL,
          message: 'Title contains inappropriate language',
          messageAz: 'Başlıqda uyğunsuz ifadələr var',
        });
      }
    }

    // Description validation (only if provided - optional field)
    if (dto.description && dto.description.trim().length > 0) {
      const description = dto.description.trim();

      // Length checks
      if (description.length < TEXT_VALIDATION.DESCRIPTION_MIN_LENGTH) {
        errors.push(VALIDATION_MESSAGES.DESCRIPTION_TOO_SHORT);
      }
      if (description.length > TEXT_VALIDATION.DESCRIPTION_MAX_LENGTH) {
        errors.push(VALIDATION_MESSAGES.DESCRIPTION_TOO_LONG);
      }

      // Repeated characters check
      if (this.hasRepeatedCharacters(description)) {
        warnings.push(VALIDATION_MESSAGES.REPEATED_CHARACTERS);
      }

      // Prohibited keywords
      if (this.containsProhibitedKeywords(description)) {
        errors.push(VALIDATION_MESSAGES.PROHIBITED_CONTENT);
      }

      // Profanity detection (NEW - AI-powered)
      if (await this.profanityDetectionService.containsProfanity(description)) {
        errors.push({
          field: 'description',
          severity: ValidationSeverity.CRITICAL,
          message: 'Description contains inappropriate language',
          messageAz: 'Təsvirdə uyğunsuz ifadələr var',
        });
      }
    }
  }

  /**
   * Validate price
   */
  private validatePrice(
    dto: CreateListingDtoClass,
    errors: ValidationError[],
    warnings: ValidationError[],
  ) {
    if (dto.price !== undefined && dto.price !== null) {
      // Basic validation
      if (dto.price <= 0) {
        errors.push(VALIDATION_MESSAGES.INVALID_PRICE);
        return;
      }

      // Günlük kirayə — qiymət günlük AZN-dir; ümumi “mənzil minimumu” tətbiq olunmur
      const isDailyRent = dto.listingType === ListingType.RENT && dto.rentalType === 'daily';
      if (isDailyRent) {
        if (dto.price < DAILY_RENT_PRICE_RANGE.min || dto.price > DAILY_RENT_PRICE_RANGE.max) {
          warnings.push(VALIDATION_MESSAGES.PRICE_OUT_OF_RANGE);
        }
        return;
      }

      // Satış / uzunmüddətli kirayə: category-specific price range
      const category = dto.propertyCategory || PropertyCategory.ALL;
      const priceRange = PRICE_RANGES[category];

      if (dto.price < priceRange.min || dto.price > priceRange.max) {
        warnings.push(VALIDATION_MESSAGES.PRICE_OUT_OF_RANGE);
      }
    }
  }

  /**
   * Validate property details
   */
  private validatePropertyDetails(dto: CreateListingDtoClass, warnings: ValidationError[]) {
    // Room count validation
    if (dto.roomCount !== undefined) {
      if (
        dto.roomCount < PROPERTY_VALIDATION.ROOM_COUNT_MIN ||
        dto.roomCount > PROPERTY_VALIDATION.ROOM_COUNT_MAX
      ) {
        warnings.push(VALIDATION_MESSAGES.INVALID_ROOM_COUNT);
      }
    }

    // Area validation
    if (dto.area !== undefined) {
      if (dto.area < PROPERTY_VALIDATION.AREA_MIN || dto.area > PROPERTY_VALIDATION.AREA_MAX) {
        warnings.push(VALIDATION_MESSAGES.INVALID_AREA);
      }
    }

    // Floor validation
    if (dto.floor !== undefined) {
      if (dto.floor < PROPERTY_VALIDATION.FLOOR_MIN || dto.floor > PROPERTY_VALIDATION.FLOOR_MAX) {
        warnings.push(VALIDATION_MESSAGES.INVALID_FLOOR);
      }

      // Check if floor exceeds total floors
      if (dto.totalFloors && dto.floor > dto.totalFloors) {
        warnings.push(VALIDATION_MESSAGES.FLOOR_EXCEEDS_TOTAL);
      }
    }
  }

  /**
   * Validate photos
   */
  private async validatePhotos(
    listingId: string,
    category: PropertyCategory | undefined,
    errors: ValidationError[],
  ) {
    const photoCount = await this.mediaRepository.count({
      where: { listingId, type: MediaType.IMAGE },
    });

    const photoCategory = category || PropertyCategory.ALL;
    const requirements = PHOTO_REQUIREMENTS[photoCategory];

    if (photoCount < requirements.min) {
      errors.push({
        ...VALIDATION_MESSAGES.INSUFFICIENT_PHOTOS,
        message: `At least ${requirements.min} photos are required for this category`,
        messageAz: `Bu kateqoriya üçün ən azı ${requirements.min} şəkil tələb olunur`,
      });
    }
  }

  /**
   * Helper: Check for excessive capital letters
   */
  private hasExcessiveCaps(text: string): boolean {
    const capsCount = (text.match(/[A-ZƏÖÜÇŞĞİ]/g) || []).length;
    const totalLetters = (text.match(/[a-zA-ZəöüçşğıƏÖÜÇŞĞİ]/g) || []).length;
    if (totalLetters === 0) return false;
    return (capsCount / totalLetters) * 100 > TEXT_VALIDATION.MAX_CAPS_PERCENTAGE;
  }

  /**
   * Helper: Check for repeated characters
   */
  private hasRepeatedCharacters(text: string): boolean {
    const pattern = new RegExp(`(.)\\1{${TEXT_VALIDATION.MAX_REPEATED_CHARS},}`, 'g');
    return pattern.test(text);
  }

  /**
   * Helper: Check if text contains URL
   */
  private containsURL(text: string): boolean {
    const urlPattern = /(https?:\/\/[^\s]+)|(www\.[^\s]+)|([a-z0-9]+\.(com|az|net|org|ru)[^\s]*)/gi;
    return urlPattern.test(text);
  }

  /**
   * Helper: Check if text contains phone number
   */
  private containsPhoneNumber(text: string): boolean {
    // Matches phone patterns like: +994, (012), 050-123-45-67, etc.
    const phonePattern = /(\+994|0)[0-9\s\-\(\)]{7,}/g;
    return phonePattern.test(text);
  }

  /**
   * Helper: Check for prohibited keywords
   */
  private containsProhibitedKeywords(text: string): boolean {
    const lowerText = text.toLowerCase();
    const allProhibited = [
      ...PROHIBITED_KEYWORDS.SCAM_INDICATORS,
      ...PROHIBITED_KEYWORDS.PROHIBITED_ITEMS,
    ];
    return allProhibited.some((keyword) => lowerText.includes(keyword.toLowerCase()));
  }

  /**
   * Calculate validation score (0.0 to 1.0)
   */
  private calculateValidationScore(errors: ValidationError[], warnings: ValidationError[]): number {
    const criticalErrors = errors.filter((e) => e.severity === ValidationSeverity.CRITICAL).length;
    const warningCount =
      warnings.length + errors.filter((e) => e.severity === ValidationSeverity.WARNING).length;

    // Start with perfect score
    let score = 1.0;

    // Deduct for critical errors (0.2 per error)
    score -= criticalErrors * 0.2;

    // Deduct for warnings (0.05 per warning)
    score -= warningCount * 0.05;

    // Ensure score is between 0 and 1
    return Math.max(0, Math.min(1, score));
  }

  /**
   * Save validation result to database
   */
  async saveValidationResult(
    listingId: string,
    validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check',
    result: ValidationResult,
  ): Promise<void> {
    await this.validationRepository.save({
      listingId,
      validationType,
      isValid: result.isValid,
      severity: result.severity,
      errors: result.errors,
      warnings: result.warnings,
    });
  }

  /**
   * Get validation history for a listing
   */
  async getValidationHistory(listingId: string): Promise<ListingValidationEntity[]> {
    return this.validationRepository.find({
      where: { listingId },
      order: { validatedAt: 'DESC' },
    });
  }
}
