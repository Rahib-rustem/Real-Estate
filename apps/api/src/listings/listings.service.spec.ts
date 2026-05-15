import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import {
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { Listing, Address, Media, Customer, AdminUser, MetroStation, Landmark } from '@apartments/database';
import { ListingStatus, PropertyCategory, ListingType, UserTier, ValidationSeverity } from '@apartments/shared';
import { ListingsService } from './listings.service';
import { ListingValidationService } from './services/listing-validation.service';
import { UserTierService } from './services/user-tier.service';
import { DuplicateDetectionService } from './services/duplicate-detection.service';
import { ListingExpirationService } from './services/listing-expiration.service';
import { PromotionService } from './services/promotion.service';
import { FreeModerationService } from './services/free-moderation.service';
import { AgenciesService } from '../agencies/agencies.service';
import { AdminService } from '../admin/admin.service';
import { ResidentialComplexesService } from '../residential-complexes/residential-complexes.service';
import { NotificationService } from '../notifications/notification.service';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { AuditLogService } from '../audit/audit-log.service';
import { SanitizeService } from '../common/sanitization/sanitize.service';
import { BalanceService } from '../packages/balance.service';
import {
  createMockRepository,
  mockNotificationGateway,
  mockAdminNotificationService,
  mockPromotionService,
  mockSanitizeService,
  mockAuditLogService,
} from '../../test/utils/test-utils';
import {
  createMockListing,
  createMockAddress,
  createListingDto,
  createListingFilters,
} from '../../test/factories/listing.factory';
import { createMockUser } from '../../test/factories/user.factory';

describe('ListingsService', () => {
  let service: ListingsService;
  let listingsRepository: ReturnType<typeof createMockRepository>;
  let addressesRepository: ReturnType<typeof createMockRepository>;
  let mediaRepository: ReturnType<typeof createMockRepository>;
  let customersRepository: ReturnType<typeof createMockRepository>;
  let validationService: jest.Mocked<ListingValidationService>;
  let userTierService: jest.Mocked<UserTierService>;
  let duplicateDetectionService: jest.Mocked<DuplicateDetectionService>;
  let adminService: jest.Mocked<AdminService>;

  const mockValidationService = {
    validateListing: jest.fn().mockResolvedValue({
      isValid: true,
      severity: 'info',
      errors: [],
      warnings: [],
      score: 95,
    }),
    saveValidationResult: jest.fn().mockResolvedValue(undefined),
  };

  const mockUserTierService = {
    enforceLimits: jest.fn().mockResolvedValue(undefined),
    requiresManualApproval: jest.fn().mockResolvedValue(false),
    getUserTier: jest.fn().mockResolvedValue(UserTier.VERIFIED),
    incrementListingsCount: jest.fn().mockResolvedValue(undefined),
    incrementRejectedCount: jest.fn().mockResolvedValue(undefined),
    getUserStats: jest.fn().mockResolvedValue({
      tier: UserTier.VERIFIED,
      activeListings: 5,
      weeklyListings: 2,
      totalListings: 5,
      rejectedListings: 0,
      limits: { maxActiveListings: 20, maxPerWeek: 10, requiresManualApproval: false, listingDurationDays: 30 },
    }),
  };

  const mockDuplicateDetectionService = {
    checkDuplicates: jest.fn().mockResolvedValue(null),
    checkDuplicateImages: jest.fn().mockResolvedValue({
      hasDuplicates: false,
      duplicateListings: [],
    }),
  };

  const mockExpirationService = {
    setExpirationDate: jest.fn().mockResolvedValue(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)),
    getExpiringSoon: jest.fn().mockResolvedValue([]),
    renewListing: jest.fn(),
  };

  const mockFreeModerationService = {
    moderateListing: jest.fn().mockResolvedValue({
      approved: true,
      rejectionReason: null,
    }),
  };

  const mockAgenciesService = {
    getCustomerAgency: jest.fn().mockResolvedValue(null),
  };

  const mockAdminService = {
    isUserSuperAdmin: jest.fn().mockResolvedValue(false),
  };

  const mockResidentialComplexesService = {
    findMatchingKompleks: jest.fn().mockResolvedValue(null),
    updateListingCount: jest.fn().mockResolvedValue(undefined),
  };

  const mockNotificationService = {
    sendListingRejectedNotification: jest.fn().mockResolvedValue(undefined),
  };

  const mockBalanceService = {
    hasListingQuota: jest.fn().mockResolvedValue(true),
    useListingQuota: jest.fn().mockResolvedValue(undefined),
  };

  beforeEach(async () => {
    listingsRepository = createMockRepository();
    addressesRepository = createMockRepository();
    mediaRepository = createMockRepository();
    customersRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingsService,
        { provide: getRepositoryToken(Listing), useValue: listingsRepository },
        { provide: getRepositoryToken(Address), useValue: addressesRepository },
        { provide: getRepositoryToken(Media), useValue: mediaRepository },
        { provide: getRepositoryToken(Customer), useValue: customersRepository },
        { provide: getRepositoryToken(AdminUser), useValue: createMockRepository() },
        { provide: getRepositoryToken(MetroStation), useValue: createMockRepository() },
        { provide: getRepositoryToken(Landmark), useValue: createMockRepository() },
        { provide: ListingValidationService, useValue: mockValidationService },
        { provide: UserTierService, useValue: mockUserTierService },
        { provide: DuplicateDetectionService, useValue: mockDuplicateDetectionService },
        { provide: ListingExpirationService, useValue: mockExpirationService },
        { provide: PromotionService, useValue: mockPromotionService },
        { provide: FreeModerationService, useValue: mockFreeModerationService },
        { provide: AgenciesService, useValue: mockAgenciesService },
        { provide: AdminService, useValue: mockAdminService },
        { provide: ResidentialComplexesService, useValue: mockResidentialComplexesService },
        { provide: NotificationService, useValue: mockNotificationService },
        { provide: AdminNotificationService, useValue: mockAdminNotificationService },
        { provide: NotificationGateway, useValue: mockNotificationGateway },
        { provide: AuditLogService, useValue: mockAuditLogService },
        { provide: SanitizeService, useValue: mockSanitizeService },
        { provide: BalanceService, useValue: mockBalanceService },
      ],
    }).compile();

    service = module.get<ListingsService>(ListingsService);
    validationService = module.get(ListingValidationService);
    userTierService = module.get(UserTierService);
    duplicateDetectionService = module.get(DuplicateDetectionService);
    adminService = module.get(AdminService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('create', () => {
    const userId = 'user-1';
    const createDto = createListingDto();

    beforeEach(() => {
      const mockListing = createMockListing({ ownerId: userId });
      const mockAddress = createMockAddress();

      addressesRepository.create.mockReturnValue(mockAddress);
      addressesRepository.save.mockResolvedValue(mockAddress);
      listingsRepository.create.mockReturnValue(mockListing);
      listingsRepository.save.mockResolvedValue(mockListing);
      listingsRepository.count.mockResolvedValue(5); // Not first listing
      listingsRepository.findOne.mockResolvedValue({
        ...mockListing,
        address: mockAddress,
        media: [],
        promotions: [],
      });

      // Mock createQueryBuilder for findOne
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: mockAddress,
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
    });

    it('should create a listing successfully', async () => {
      const result = await service.create(userId, createDto);

      expect(result).toBeDefined();
      expect(result.id).toBeDefined();
      expect(listingsRepository.save).toHaveBeenCalled();
    });

    it('should sanitize user input', async () => {
      const dtoWithXss = {
        ...createDto,
        title: '<script>alert("xss")</script>Test Title',
        description: '<img onerror="alert(1)" src="x">Description',
      };

      await service.create(userId, dtoWithXss);

      expect(mockSanitizeService.sanitizeListingContent).toHaveBeenCalledWith(
        dtoWithXss.title,
      );
      expect(mockSanitizeService.sanitizeListingContent).toHaveBeenCalledWith(
        dtoWithXss.description,
      );
    });

    it('should enforce user limits', async () => {
      await service.create(userId, createDto);

      expect(userTierService.enforceLimits).toHaveBeenCalledWith(userId);
    });

    it('should run AI content moderation', async () => {
      await service.create(userId, createDto);

      expect(mockFreeModerationService.moderateListing).toHaveBeenCalledWith(
        expect.objectContaining({
          title: createDto.title,
          description: createDto.description,
        }),
      );
    });

    it('should reject listing if AI moderation fails', async () => {
      mockFreeModerationService.moderateListing.mockResolvedValue({
        approved: false,
        rejectionReason: 'Inappropriate content detected',
      });

      await expect(service.create(userId, createDto)).rejects.toThrow(
        BadRequestException,
      );
      expect(userTierService.incrementRejectedCount).toHaveBeenCalledWith(userId);
    });

    it('should check for duplicates', async () => {
      await service.create(userId, createDto);

      expect(duplicateDetectionService.checkDuplicates).toHaveBeenCalledWith(
        userId,
        createDto,
      );
    });

    it('should reject duplicate listings', async () => {
      duplicateDetectionService.checkDuplicates.mockResolvedValue(
        'Bu elan artıq mövcuddur',
      );

      const mockListing = createMockListing({
        ownerId: userId,
        status: ListingStatus.REJECTED,
        rejectionReason: 'Bu elan artıq mövcuddur',
      });

      listingsRepository.save.mockResolvedValue(mockListing);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.create(userId, createDto);

      expect(result.status).toBe(ListingStatus.REJECTED);
      expect(result.rejectionReason).toContain('artıq');
    });

    it('should run validation', async () => {
      await service.create(userId, createDto);

      expect(validationService.validateListing).toHaveBeenCalledWith(createDto);
    });

    it('should auto-reject on critical validation errors', async () => {
      validationService.validateListing.mockResolvedValue({
        isValid: false,
        severity: ValidationSeverity.CRITICAL,
        errors: [{ field: 'price', message: 'Invalid price', messageAz: 'Qiymət düzgün deyil', severity: ValidationSeverity.CRITICAL }],
        warnings: [],
        score: 30,
      });

      const mockListing = createMockListing({
        ownerId: userId,
        status: ListingStatus.REJECTED,
      });
      listingsRepository.save.mockResolvedValue(mockListing);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.create(userId, createDto);

      expect(result.status).toBe(ListingStatus.REJECTED);
    });

    it('should set status to pending for first listing', async () => {
      listingsRepository.count.mockResolvedValue(0); // First listing

      const mockListing = createMockListing({
        ownerId: userId,
        status: ListingStatus.PENDING,
      });
      listingsRepository.save.mockResolvedValue(mockListing);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.create(userId, createDto);

      expect(result.status).toBe(ListingStatus.PENDING);
    });

    it('should auto-approve for trusted users', async () => {
      userTierService.requiresManualApproval.mockResolvedValue(false);
      userTierService.getUserTier.mockResolvedValue(UserTier.VERIFIED);
      listingsRepository.count.mockResolvedValue(5); // Not first listing

      const mockListing = createMockListing({
        ownerId: userId,
        status: 'published',
      });
      listingsRepository.save.mockResolvedValue(mockListing);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.create(userId, createDto);

      expect(result.status).toBe(ListingStatus.PUBLISHED);
    });

    it('should set expiration date', async () => {
      const futureDate = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
      mockExpirationService.setExpirationDate.mockResolvedValue(futureDate);

      await service.create(userId, createDto);

      expect(mockExpirationService.setExpirationDate).toHaveBeenCalledWith(userId);
    });

    it('should increment user listings count', async () => {
      await service.create(userId, createDto);

      expect(userTierService.incrementListingsCount).toHaveBeenCalledWith(userId);
    });

    it('should check agency listing quota', async () => {
      const mockAgency = { id: 'agency-1', name: 'Test Agency' };
      mockAgenciesService.getCustomerAgency.mockResolvedValue(mockAgency);

      await service.create(userId, createDto);

      expect(mockBalanceService.hasListingQuota).toHaveBeenCalledWith('agency-1');
    });

    it('should throw error when agency quota exceeded', async () => {
      const mockAgency = { id: 'agency-1', name: 'Test Agency' };
      mockAgenciesService.getCustomerAgency.mockResolvedValue(mockAgency);
      mockBalanceService.hasListingQuota.mockResolvedValue(false);

      await expect(service.create(userId, createDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should auto-detect residential complex', async () => {
      const mockKompleks = { id: 'kompleks-1', name: 'Test Kompleks' };
      mockResidentialComplexesService.findMatchingKompleks.mockResolvedValue(mockKompleks);

      await service.create(userId, createDto);

      expect(mockResidentialComplexesService.findMatchingKompleks).toHaveBeenCalled();
    });
  });

  describe('findOne', () => {
    it('should return a listing by ID', async () => {
      const mockListing = createMockListing();
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      listingsRepository.save.mockResolvedValue(mockListing);

      const result = await service.findOne(mockListing.id);

      expect(result).toBeDefined();
      expect(result.id).toBe(mockListing.id);
    });

    it('should throw NotFoundException when listing not found', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue(null),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await expect(service.findOne('non-existent')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should increment view count', async () => {
      const mockListing = createMockListing({ viewCount: 10 });
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      listingsRepository.save.mockResolvedValue({ ...mockListing, viewCount: 11 });

      await service.findOne(mockListing.id);

      expect(listingsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ viewCount: 11 }),
      );
    });

    it('should skip view count increment when flag is set', async () => {
      const mockListing = createMockListing({ viewCount: 10 });
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await service.findOne(mockListing.id, true);

      expect(listingsRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    const userId = 'user-1';
    const listingId = 'listing-1';

    it('should update listing successfully', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: userId,
        title: 'Old Title',
      });
      listingsRepository.findOne.mockResolvedValue({
        ...mockListing,
        address: createMockAddress(),
      });

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          title: 'New Title',
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      listingsRepository.save.mockResolvedValue({ ...mockListing, title: 'New Title' });

      const result = await service.update(listingId, userId, { title: 'New Title' });

      expect(result.title).toBe('New Title');
    });

    it('should throw NotFoundException when listing not found', async () => {
      listingsRepository.findOne.mockResolvedValue(null);

      await expect(
        service.update(listingId, userId, { title: 'New Title' }),
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw ForbiddenException for non-owner', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: 'other-user',
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);

      await expect(
        service.update(listingId, userId, { title: 'New Title' }),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should allow super admin to update any listing', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: 'other-user',
      });
      listingsRepository.findOne.mockResolvedValue({
        ...mockListing,
        address: createMockAddress(),
      });
      adminService.isUserSuperAdmin.mockResolvedValue(true);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          title: 'New Title',
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      listingsRepository.save.mockResolvedValue({ ...mockListing, title: 'New Title' });

      const result = await service.update(listingId, userId, { title: 'New Title' });

      expect(result).toBeDefined();
    });

    it('should sanitize updated fields', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: userId,
      });
      listingsRepository.findOne.mockResolvedValue({
        ...mockListing,
        address: createMockAddress(),
      });

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);
      listingsRepository.save.mockResolvedValue(mockListing);

      await service.update(listingId, userId, {
        title: '<script>bad</script>Title',
      });

      expect(mockSanitizeService.sanitizeListingContent).toHaveBeenCalled();
    });
  });

  describe('delete', () => {
    const userId = 'user-1';
    const listingId = 'listing-1';

    it('should delete listing successfully', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: userId,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.remove.mockResolvedValue(mockListing);

      await service.delete(listingId, userId);

      expect(listingsRepository.remove).toHaveBeenCalledWith(mockListing);
    });

    it('should throw NotFoundException when listing not found', async () => {
      listingsRepository.findOne.mockResolvedValue(null);

      await expect(service.delete(listingId, userId)).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw ForbiddenException for non-owner', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: 'other-user',
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);

      await expect(service.delete(listingId, userId)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should allow super admin to delete any listing', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: 'other-user',
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      adminService.isUserSuperAdmin.mockResolvedValue(true);
      listingsRepository.remove.mockResolvedValue(mockListing);

      await service.delete(listingId, userId);

      expect(listingsRepository.remove).toHaveBeenCalled();
    });

    it('should log deletion to audit log', async () => {
      const mockListing = createMockListing({
        id: listingId,
        ownerId: userId,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.remove.mockResolvedValue(mockListing);

      await service.delete(listingId, userId);

      expect(mockAuditLogService.logDelete).toHaveBeenCalled();
    });
  });

  describe('approveListing', () => {
    it('should approve pending listing', async () => {
      const mockListing = createMockListing({
        status: ListingStatus.PENDING,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.save.mockResolvedValue({
        ...mockListing,
        status: ListingStatus.PUBLISHED,
      });

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          status: ListingStatus.PUBLISHED,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.approveListing(mockListing.id);

      expect(result.status).toBe(ListingStatus.PUBLISHED);
      expect(mockExpirationService.setExpirationDate).toHaveBeenCalledWith(mockListing.ownerId);
    });

    it('should throw error for non-pending listing', async () => {
      const mockListing = createMockListing({
        status: ListingStatus.PUBLISHED,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);

      await expect(service.approveListing(mockListing.id)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should set publishedAt timestamp', async () => {
      const mockListing = createMockListing({
        status: ListingStatus.PENDING,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.save.mockImplementation((listing) =>
        Promise.resolve({ ...listing, publishedAt: new Date() }),
      );

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          status: ListingStatus.PUBLISHED,
          publishedAt: new Date(),
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.approveListing(mockListing.id);

      expect(result.publishedAt).toBeDefined();
      expect(mockExpirationService.setExpirationDate).toHaveBeenCalledWith(mockListing.ownerId);
    });
  });

  describe('rejectListing', () => {
    it('should reject pending listing with reason', async () => {
      const mockListing = createMockListing({
        status: ListingStatus.PENDING,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.save.mockResolvedValue({
        ...mockListing,
        status: ListingStatus.REJECTED,
        rejectionReason: 'Invalid content',
      });

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          status: ListingStatus.REJECTED,
          rejectionReason: 'Invalid content',
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.rejectListing(mockListing.id, 'Invalid content');

      expect(result.status).toBe(ListingStatus.REJECTED);
      expect(result.rejectionReason).toBe('Invalid content');
    });

    it('should send rejection notification', async () => {
      const mockListing = createMockListing({
        status: ListingStatus.PENDING,
      });
      listingsRepository.findOne.mockResolvedValue(mockListing);
      listingsRepository.save.mockResolvedValue({
        ...mockListing,
        status: ListingStatus.REJECTED,
      });

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          status: ListingStatus.REJECTED,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await service.rejectListing(mockListing.id, 'Invalid content');

      expect(mockNotificationService.sendListingRejectedNotification).toHaveBeenCalledWith(
        mockListing.id,
        'Invalid content',
      );
    });
  });

  describe('bulkDelete', () => {
    it('should delete multiple listings', async () => {
      const listings = [
        createMockListing({ id: 'listing-1' }),
        createMockListing({ id: 'listing-2' }),
      ];

      listingsRepository.findOne
        .mockResolvedValueOnce(listings[0])
        .mockResolvedValueOnce(listings[1]);
      listingsRepository.remove.mockResolvedValue({});

      const result = await service.bulkDelete(['listing-1', 'listing-2'], 'admin-1');

      expect(result.deleted).toBe(2);
      expect(listingsRepository.remove).toHaveBeenCalledTimes(2);
    });

    it('should throw error when no IDs provided', async () => {
      await expect(service.bulkDelete([], 'admin-1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should handle partial failures', async () => {
      listingsRepository.findOne
        .mockResolvedValueOnce(createMockListing({ id: 'listing-1' }))
        .mockResolvedValueOnce(null); // Second listing not found

      listingsRepository.remove.mockResolvedValue({});

      const result = await service.bulkDelete(['listing-1', 'listing-2'], 'admin-1');

      expect(result.deleted).toBe(1);
    });
  });

  describe('findAll', () => {
    it('should return paginated listings', async () => {
      const listings = [createMockListing(), createMockListing()];

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([
          listings.map((l) => ({
            ...l,
            address: createMockAddress(),
            media: [],
            promotions: [],
          })),
          2,
        ]),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.findAll(createListingFilters());

      expect(result.data).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
    });

    it('should apply status filter', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await service.findAll(createListingFilters({ status: ListingStatus.PENDING }));

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'listing.status = :status',
        { status: 'pending' },
      );
    });

    it('should limit page size to 100', async () => {
      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        addSelect: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        addOrderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      await service.findAll(createListingFilters({ limit: 500 }));

      expect(mockQueryBuilder.take).toHaveBeenCalledWith(100);
    });
  });

  describe('getUserStats', () => {
    it('should return user statistics', async () => {
      userTierService.getUserStats.mockResolvedValue({
        tier: UserTier.VERIFIED,
        activeListings: 5,
        weeklyListings: 2,
        totalListings: 10,
        rejectedListings: 2,
        limits: {
          maxActiveListings: 20,
          maxPerWeek: 10,
          requiresManualApproval: false,
          listingDurationDays: 30,
        },
      });

      const result = await service.getUserStats('user-1');

      expect(result.tier).toBe(UserTier.VERIFIED);
      expect(result.totalListings).toBe(10);
    });
  });

  describe('renewListing', () => {
    it('should renew expired listing', async () => {
      const mockListing = createMockListing({ status: ListingStatus.EXPIRED });
      mockExpirationService.renewListing.mockResolvedValue(mockListing);

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getOne: jest.fn().mockResolvedValue({
          ...mockListing,
          address: createMockAddress(),
          media: [],
          promotions: [],
        }),
      };
      listingsRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.renewListing('user-1', mockListing.id);

      expect(result).toBeDefined();
      expect(mockExpirationService.renewListing).toHaveBeenCalledWith(
        'user-1',
        mockListing.id,
      );
    });
  });
});
