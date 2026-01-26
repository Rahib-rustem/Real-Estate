import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ListingValidationService } from './listing-validation.service';
import { ListingValidationEntity, Media } from '@apartments/database';
import { ValidationSeverity, PropertyCategory, ListingType, CreateListingDto } from '@apartments/shared';
import { ProfanityDetectionService } from './profanity-detection.service';
import { createMockRepository } from '../../../test/utils/test-utils';
import { createListingDto } from '../../../test/factories/listing.factory';

// Helper to create DTO with correct type (using any for test flexibility)
const createValidDto = (overrides: Partial<any> = {}): any => {
  const dto = createListingDto(overrides);
  // Ensure address.city is always provided
  if (!dto.address || !dto.address.city) {
    dto.address = {
      city: 'Bakı',
      ...dto.address,
    };
  }
  return {
    ...dto,
    listingType: ListingType.SALE,
  };
};

describe('ListingValidationService', () => {
  let service: ListingValidationService;
  let validationRepository: ReturnType<typeof createMockRepository>;
  let mediaRepository: ReturnType<typeof createMockRepository>;
  let profanityDetectionService: jest.Mocked<ProfanityDetectionService>;

  const mockProfanityService = {
    containsProfanity: jest.fn().mockResolvedValue(false),
    checkText: jest.fn().mockResolvedValue({
      isProfane: false,
      detectedWords: [],
      cleanedText: '',
    }),
  };

  beforeEach(async () => {
    validationRepository = createMockRepository();
    mediaRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingValidationService,
        { provide: getRepositoryToken(ListingValidationEntity), useValue: validationRepository },
        { provide: getRepositoryToken(Media), useValue: mediaRepository },
        { provide: ProfanityDetectionService, useValue: mockProfanityService },
      ],
    }).compile();

    service = module.get<ListingValidationService>(ListingValidationService);
    profanityDetectionService = module.get(ProfanityDetectionService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('validateListing', () => {
    it('should return valid result for complete listing', async () => {
      const dto = createValidDto({
        title: 'Beautiful 3-room apartment',
        description: 'Modern apartment in city center with all amenities. Spacious rooms, renovated kitchen, and beautiful balcony with city view.',
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        roomCount: 3,
        area: 85,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.score).toBeGreaterThan(0);
    });

    it('should return invalid result for missing price', async () => {
      const dto = createValidDto({
        price: undefined as any,
      }) as any;

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.field === 'price')).toBe(true);
    });

    it('should return invalid result for zero price', async () => {
      const dto = createValidDto({
        price: 0,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'price')).toBe(true);
    });

    it('should return invalid result for negative price', async () => {
      const dto = createValidDto({
        price: -100,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'price')).toBe(true);
    });

    it('should validate photos when listingId provided', async () => {
      const dto = createValidDto({
        propertyCategory: PropertyCategory.APARTMENTS,
      });
      mediaRepository.count.mockResolvedValue(0); // No photos

      const result = await service.validateListing(dto, 'listing-1');

      expect(mediaRepository.count).toHaveBeenCalled();
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors.some(e => e.field === 'photos')).toBe(true);
    });

    it('should not validate photos when listingId not provided', async () => {
      const dto = createValidDto();
      mediaRepository.count.mockResolvedValue(0);

      const result = await service.validateListing(dto);

      expect(mediaRepository.count).not.toHaveBeenCalled();
    });

    it('should detect critical errors and set severity to CRITICAL', async () => {
      const dto = createValidDto({
        price: 0, // Critical error
        title: 'http://spam.com', // URL in title - critical error
      });

      const result = await service.validateListing(dto);

      expect(result.severity).toBe(ValidationSeverity.CRITICAL);
      expect(result.isValid).toBe(false);
    });

    it('should set severity to WARNING when only warnings present', async () => {
      const dto = createValidDto({
        price: 50, // Very low price - warning
        title: 'APARTMENT FOR SALE!!!', // Excessive caps - warning
        description: 'This is a test description that is long enough to pass validation requirements for minimum length.',
      });

      const result = await service.validateListing(dto);

      expect(result.severity).toBe(ValidationSeverity.WARNING);
      expect(result.isValid).toBe(true); // No critical errors
    });

    it('should return null severity when no errors or warnings', async () => {
      const dto = createValidDto({
        title: 'Beautiful apartment',
        description: 'Nice place to live with all modern amenities and facilities. Spacious rooms and beautiful views.',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.severity).toBeNull();
      expect(result.isValid).toBe(true);
    });

    it('should calculate validation score correctly', async () => {
      const dto = createValidDto({
        price: 150000,
        title: 'Beautiful apartment',
      });

      const result = await service.validateListing(dto);

      expect(result.score).toBeGreaterThanOrEqual(0);
      expect(result.score).toBeLessThanOrEqual(1);
    });

    it('should reduce score for critical errors', async () => {
      const dto = createValidDto({
        price: 0, // Critical error
        title: 'http://spam.com', // Critical error
      });

      const result = await service.validateListing(dto);

      expect(result.score).toBeLessThan(1);
      expect(result.score).toBeGreaterThanOrEqual(0);
    });

    it('should reduce score for warnings', async () => {
      const dto = createValidDto({
        price: 50, // Warning
        title: 'APARTMENT!!!', // Warning
      });

      const result = await service.validateListing(dto);

      expect(result.score).toBeLessThan(1);
    });
  });

  describe('text content validation', () => {
    it('should reject title that is too short', async () => {
      const dto = createValidDto({
        title: 'Ab', // Too short
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title' && e.message?.includes('short'))).toBe(true);
    });

    it('should reject title that is too long', async () => {
      const dto = createValidDto({
        title: 'A'.repeat(200), // Too long
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title' && e.message?.includes('long'))).toBe(true);
    });

    it('should warn for excessive capital letters in title', async () => {
      const dto = createValidDto({
        title: 'APARTMENT FOR SALE!!!',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'title' && w.message?.includes('caps'))).toBe(true);
    });

    it('should reject title with URL', async () => {
      const dto = createValidDto({
        title: 'Check out http://example.com',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title' && e.severity === ValidationSeverity.CRITICAL)).toBe(true);
    });

    it('should warn for phone number in title', async () => {
      const dto = createValidDto({
        title: 'Call me at +994501234567',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'title' && w.message?.includes('phone'))).toBe(true);
    });

    it('should reject title with prohibited keywords', async () => {
      const dto = createValidDto({
        title: 'Free money scam',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title' && e.severity === ValidationSeverity.CRITICAL)).toBe(true);
    });

    it('should reject title with profanity', async () => {
      const dto = createValidDto({
        title: 'Bad word here',
        price: 150000,
      });
      profanityDetectionService.containsProfanity.mockResolvedValue(true);

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title' && e.severity === ValidationSeverity.CRITICAL)).toBe(true);
      expect(profanityDetectionService.containsProfanity).toHaveBeenCalledWith('Bad word here');
    });

    it('should reject description that is too short', async () => {
      const dto = createValidDto({
        description: 'Short', // Too short
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'description' && e.message?.includes('short'))).toBe(true);
    });

    it('should reject description that is too long', async () => {
      const dto = createValidDto({
        description: 'A'.repeat(5000), // Too long
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'description' && e.message?.includes('long'))).toBe(true);
    });

    it('should warn for repeated characters in description', async () => {
      const dto = createValidDto({
        description: 'Beautiful apartment with modern amenities and facilities!!!!!! This is a great place to live.',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'description')).toBe(true);
    });

    it('should reject description with profanity', async () => {
      const dto = createValidDto({
        description: 'Bad description with inappropriate content that should be rejected by the profanity detection system.',
        price: 150000,
      });
      profanityDetectionService.containsProfanity.mockResolvedValue(true);

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'description' && e.severity === ValidationSeverity.CRITICAL)).toBe(true);
    });

    it('should allow empty title (auto-generated)', async () => {
      const dto = createValidDto({
        title: undefined,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(true);
      expect(result.errors.filter(e => e.field === 'title')).toHaveLength(0);
    });

    it('should allow empty description', async () => {
      const dto = createValidDto({
        description: undefined,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(true);
      expect(result.errors.filter(e => e.field === 'description')).toHaveLength(0);
    });
  });

  describe('price validation', () => {
    it('should warn for price out of range (too low)', async () => {
      const dto = createValidDto({
        price: 50,
        propertyCategory: PropertyCategory.APARTMENTS,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'price')).toBe(true);
    });

    it('should warn for price out of range (too high)', async () => {
      const dto = createValidDto({
        price: 10000000,
        propertyCategory: PropertyCategory.APARTMENTS,
        description: 'Luxury apartment with premium features and amenities in the best location.',
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'price')).toBe(true);
    });

    it('should accept price within valid range', async () => {
      const dto = createValidDto({
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.filter(w => w.field === 'price')).toHaveLength(0);
    });
  });

  describe('property details validation', () => {
    it('should warn for invalid room count (too low)', async () => {
      const dto = createValidDto({
        roomCount: 0,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'roomCount')).toBe(true);
    });

    it('should warn for invalid room count (too high)', async () => {
      const dto = createValidDto({
        roomCount: 20,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'roomCount')).toBe(true);
    });

    it('should warn for invalid area (too low)', async () => {
      const dto = createValidDto({
        area: 5,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'area')).toBe(true);
    });

    it('should warn for invalid area (too high)', async () => {
      const dto = createValidDto({
        area: 10000,
        price: 150000,
        description: 'Large property with extensive space and modern facilities for comfortable living.',
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'area')).toBe(true);
    });

    it('should warn for invalid floor (too low)', async () => {
      const dto = createValidDto({
        floor: -1,
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'floor')).toBe(true);
    });

    it('should warn for invalid floor (too high)', async () => {
      const dto = createValidDto({
        floor: 100,
        price: 150000,
        description: 'Apartment located on a very high floor with beautiful city views and modern amenities.',
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'floor')).toBe(true);
    });

    it('should warn when floor exceeds total floors', async () => {
      const dto = createValidDto({
        floor: 10,
        totalFloors: 5,
        price: 150000,
        description: 'Apartment with incorrect floor information that should trigger a validation warning.',
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'floor' && w.message?.includes('exceeds'))).toBe(true);
    });
  });

  describe('photo validation', () => {
    it('should require minimum photos for apartments', async () => {
      const dto = createValidDto({
        propertyCategory: PropertyCategory.APARTMENTS,
        price: 150000,
      });
      mediaRepository.count.mockResolvedValue(0); // No photos

      const result = await service.validateListing(dto, 'listing-1');

      expect(result.errors.some(e => e.field === 'photos')).toBe(true);
    });

    it('should accept sufficient photos', async () => {
      const dto = createValidDto({
        propertyCategory: PropertyCategory.APARTMENTS,
        price: 150000,
      });
      mediaRepository.count.mockResolvedValue(5); // Sufficient photos

      const result = await service.validateListing(dto, 'listing-1');

      expect(result.errors.filter(e => e.field === 'photos')).toHaveLength(0);
    });

    it('should use category-specific photo requirements', async () => {
      const dto = createValidDto({
        propertyCategory: PropertyCategory.HOUSES,
        price: 150000,
      });
      mediaRepository.count.mockResolvedValue(2); // Might not be enough for houses

      await service.validateListing(dto, 'listing-1');

      expect(mediaRepository.count).toHaveBeenCalledWith({
        where: { listingId: 'listing-1', type: 'image' },
      });
    });
  });

  describe('saveValidationResult', () => {
    it('should save validation result to database', async () => {
      const listingId = 'listing-1';
      const validationResult = {
        isValid: true,
        severity: ValidationSeverity.WARNING,
        errors: [],
        warnings: [{ field: 'price', message: 'Warning', messageAz: 'Xəbərdarlıq', severity: ValidationSeverity.WARNING }],
        score: 0.95,
      };

      validationRepository.save.mockResolvedValue({
        id: 'validation-1',
        listingId,
        ...validationResult,
      } as any);

      await service.saveValidationResult(listingId, 'rule_based', validationResult);

      expect(validationRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          listingId,
          validationType: 'rule_based',
          isValid: true,
          severity: ValidationSeverity.WARNING,
        }),
      );
    });

    it('should save different validation types', async () => {
      const listingId = 'listing-1';
      const validationResult = {
        isValid: true,
        severity: null,
        errors: [],
        warnings: [],
        score: 1.0,
      };

      validationRepository.save.mockResolvedValue({} as any);

      await service.saveValidationResult(listingId, 'ai_text', validationResult);
      expect(validationRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ validationType: 'ai_text' }),
      );

      await service.saveValidationResult(listingId, 'ai_image', validationResult);
      expect(validationRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ validationType: 'ai_image' }),
      );

      await service.saveValidationResult(listingId, 'duplicate_check', validationResult);
      expect(validationRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ validationType: 'duplicate_check' }),
      );
    });
  });

  describe('getValidationHistory', () => {
    it('should return validation history for listing', async () => {
      const listingId = 'listing-1';
      const mockHistory = [
        {
          id: 'validation-1',
          listingId,
          validationType: 'rule_based',
          isValid: true,
          validatedAt: new Date(),
        },
        {
          id: 'validation-2',
          listingId,
          validationType: 'ai_text',
          isValid: true,
          validatedAt: new Date(),
        },
      ];
      validationRepository.find.mockResolvedValue(mockHistory as any);

      const result = await service.getValidationHistory(listingId);

      expect(result).toEqual(mockHistory);
      expect(validationRepository.find).toHaveBeenCalledWith({
        where: { listingId },
        order: { validatedAt: 'DESC' },
      });
    });

    it('should return empty array when no history exists', async () => {
      const listingId = 'listing-1';
      validationRepository.find.mockResolvedValue([]);

      const result = await service.getValidationHistory(listingId);

      expect(result).toEqual([]);
    });
  });

  describe('edge cases', () => {
    it('should handle empty title string', async () => {
      const dto = createValidDto({
        title: '   ', // Only whitespace
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'title')).toBe(true);
    });

    it('should handle empty description string', async () => {
      const dto = createValidDto({
        description: '   ', // Only whitespace
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.errors.some(e => e.field === 'description')).toBe(true);
    });

    it('should handle null price', async () => {
      const dto = createValidDto({
        price: null as any,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'price')).toBe(true);
    });

    it('should handle very high price', async () => {
      const dto = createValidDto({
        price: Number.MAX_SAFE_INTEGER,
      });

      const result = await service.validateListing(dto);

      expect(result.warnings.some(w => w.field === 'price')).toBe(true);
    });

    it('should handle special characters in title', async () => {
      const dto = createValidDto({
        title: 'Mənzil satılır - Bakı 🏠',
        price: 150000,
        description: 'Gözəl mənzil satılır. Müasir təchizatlı, geniş otaqlar və gözəl mənzərə ilə.',
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(true);
    });

    it('should handle unicode characters', async () => {
      const dto = createValidDto({
        title: 'Əla mənzil - Nəsimi rayonu',
        description: 'Gözəl mənzil satılır. Müasir təchizatlı, geniş otaqlar, gözəl mənzərə və bütün rahatlıqlar ilə təchiz olunub.',
        price: 150000,
      });

      const result = await service.validateListing(dto);

      expect(result.isValid).toBe(true);
    });
  });
});
