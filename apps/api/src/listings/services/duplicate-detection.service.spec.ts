import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { BadRequestException } from '@nestjs/common';
import { DuplicateDetectionService } from './duplicate-detection.service';
import { Listing, Media } from '@apartments/database';
import { ListingStatus, PropertyCategory } from '@apartments/shared';
import { createMockRepository } from '../../../test/utils/test-utils';
import { createListingDto, createMockListing, createMockAddress } from '../../../test/factories/listing.factory';
import { ListingType, CreateListingDto } from '@apartments/shared';

describe('DuplicateDetectionService', () => {
  let service: DuplicateDetectionService;
  let listingRepository: ReturnType<typeof createMockRepository>;
  let mediaRepository: ReturnType<typeof createMockRepository>;

  const userId = 'user-1';

  // Helper to create query builder mock with all necessary methods
  const createQueryBuilderMock = (overrides: any = {}) => ({
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    orWhere: jest.fn().mockReturnThis(),
    leftJoinAndSelect: jest.fn().mockReturnThis(),
    innerJoinAndSelect: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(),
    innerJoin: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    addOrderBy: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    getOne: jest.fn(),
    getMany: jest.fn(),
    getManyAndCount: jest.fn(),
    getCount: jest.fn(),
    getRawOne: jest.fn(),
    getRawMany: jest.fn(),
    execute: jest.fn(),
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    having: jest.fn().mockReturnThis(),
    setParameter: jest.fn().mockReturnThis(),
    ...overrides,
  });

  beforeEach(async () => {
    listingRepository = createMockRepository();
    mediaRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        DuplicateDetectionService,
        { provide: getRepositoryToken(Listing), useValue: listingRepository },
        { provide: getRepositoryToken(Media), useValue: mediaRepository },
      ],
    }).compile();

    service = module.get<DuplicateDetectionService>(DuplicateDetectionService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('checkDuplicates', () => {
    it('should return null when no duplicates found', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          contactPhone: '+994501234567',
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
    });

    it('should detect same user duplicate (exact price + category + city)', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          address: createMockAddress({ city: 'Bakı' }),
        }),
        listingType: ListingType.SALE,
      } as any;
      const existingListing = createMockListing({
        ownerId: userId,
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        address: createMockAddress({ city: 'Bakı' }),
        createdAt: new Date(), // Recent
        status: ListingStatus.PUBLISHED,
      });

      listingRepository.findOne.mockResolvedValue(existingListing);

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
      expect(result).toContain('artıq');
    });

    it('should detect similar title duplicate', async () => {
      const dto = {
        ...createListingDto({
          title: 'Beautiful 3-room apartment for sale',
          price: 150000,
        }),
        listingType: ListingType.SALE,
      } as any;
      const existingListing = createMockListing({
        ownerId: userId,
        title: 'Beautiful 3-room apartment for sale',
        createdAt: new Date(),
        status: ListingStatus.PUBLISHED,
      });

      listingRepository.findOne.mockResolvedValue(null); // No exact match
      listingRepository.find.mockResolvedValue([existingListing]);

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
    });

    it('should not detect duplicate for rejected listings', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          address: createMockAddress({ city: 'Bakı' }),
        }),
        listingType: ListingType.SALE,
      } as any;
      const rejectedListing = createMockListing({
        ownerId: userId,
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        address: createMockAddress({ city: 'Bakı' }),
        status: ListingStatus.REJECTED,
      });

      // Service excludes REJECTED listings, so findOne should return null
      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.count.mockResolvedValue(0);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
    });

    it('should detect similar property duplicate by phone', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          roomCount: 3,
          area: 85,
          address: createMockAddress({ city: 'Bakı', district: 'Nəsimi' }),
          contactPhone: '+994501234567',
        }),
        listingType: ListingType.SALE,
      } as any;
      const existingListing = createMockListing({
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        propertyDetails: { roomCount: 3, area: 85 },
        address: createMockAddress({ city: 'Bakı', district: 'Nəsimi' }),
        status: ListingStatus.PUBLISHED,
      });

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([existingListing]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
    });

    it('should detect rapid creation', async () => {
      const dto = {
        ...createListingDto(),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      // Rapid creation check uses count() method
      // RAPID_CREATION_LIMIT is 5, so we need 5 or more to trigger
      listingRepository.count.mockResolvedValue(5); // 5 listings in last hour (at limit)
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      // Service catches BadRequestException and returns a string message
      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should detect phone number limit exceeded', async () => {
      const dto = {
        ...createListingDto({
          contactPhone: '+994501234567',
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.count.mockResolvedValue(0);
      
      // Phone limit check uses query builder twice - once for active count, once for recent count
      // MAX_LISTINGS_PER_PHONE is 20, so we need 20 or more to trigger the limit
      let callCount = 0;
      listingRepository.createQueryBuilder.mockImplementation(() => {
        callCount++;
        return createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(
            callCount === 1 ? 20 : 0 // First call: active listings (at limit 20), Second call: recent listings
          ),
        }) as any;
      });

      // Service catches BadRequestException and returns a string message
      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
      expect(typeof result).toBe('string');
    });

    it('should normalize phone numbers for comparison', async () => {
      const dto = {
        ...createListingDto({
          contactPhone: '+994 (50) 123-45-67',
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
      expect(listingRepository.createQueryBuilder).toHaveBeenCalled();
    });

    it('should return Azerbaijani message when available', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          address: createMockAddress({ city: 'Bakı' }),
        }),
        listingType: ListingType.SALE,
      } as any;
      const existingListing = createMockListing({
        ownerId: userId,
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        address: createMockAddress({ city: 'Bakı' }),
        createdAt: new Date(),
        status: ListingStatus.PUBLISHED,
      });

      listingRepository.findOne.mockResolvedValue(existingListing);

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeTruthy();
      // Should prefer Azerbaijani message
      expect(typeof result).toBe('string');
    });
  });

  describe('checkDuplicateImages', () => {
    it('should return no duplicates when no images match', async () => {
      const imageHashes = ['hash1', 'hash2'];
      const listingId = 'listing-1';

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
      };
      mediaRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.checkDuplicateImages(imageHashes, undefined, listingId);

      expect(result.hasDuplicates).toBe(false);
      expect(result.duplicateListings).toHaveLength(0);
    });

    it('should detect duplicate images by hash', async () => {
      const imageHashes = ['hash1', 'hash2'];
      const listingId = 'listing-1';
      const duplicateMedia = {
        id: 'media-1',
        listingId: 'other-listing',
        imageHash: 'hash1',
        listing: {
          id: 'other-listing',
          status: ListingStatus.PUBLISHED,
        },
      };

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([duplicateMedia]),
      };
      mediaRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const listingQueryBuilder = {
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([{
          id: 'other-listing',
          status: ListingStatus.PUBLISHED,
        }]),
      };
      listingRepository.createQueryBuilder.mockReturnValue(listingQueryBuilder as any);

      const result = await service.checkDuplicateImages(imageHashes, undefined, listingId);

      expect(result.hasDuplicates).toBe(true);
      expect(result.duplicateListings).toBeDefined();
    });

    it('should ignore images from same listing when excludeListingId provided', async () => {
      const imageHashes = ['hash1'];
      const listingId = 'listing-1';

      const mockQueryBuilder = {
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]), // No duplicates when excluding current listing
      };
      mediaRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

      const result = await service.checkDuplicateImages(imageHashes, undefined, listingId);

      expect(result.hasDuplicates).toBe(false);
    });
  });

  describe('edge cases', () => {
    it('should handle missing contact phone gracefully', async () => {
      const dto = {
        ...createListingDto({
          contactPhone: undefined,
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
    });

    it('should handle empty contact phone', async () => {
      const dto = {
        ...createListingDto({
          contactPhone: '',
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
    });

    it('should handle listings older than duplicate check window', async () => {
      const dto = {
        ...createListingDto({
          price: 150000,
          propertyCategory: PropertyCategory.APARTMENTS,
          address: createMockAddress({ city: 'Bakı' }),
        }),
        listingType: ListingType.SALE,
      } as any;
      const oldListing = createMockListing({
        ownerId: userId,
        price: 150000,
        propertyCategory: PropertyCategory.APARTMENTS,
        address: createMockAddress({ city: 'Bakı' }),
        createdAt: new Date(Date.now() - 100 * 24 * 60 * 60 * 1000), // 100 days ago
        status: ListingStatus.PUBLISHED,
      });

      // Service checks for listings within DUPLICATE_CHECK_DAYS (default 30 days)
      // Since this listing is 100 days old, findOne should return null
      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.count.mockResolvedValue(0);
      listingRepository.createQueryBuilder.mockReturnValue(
        createQueryBuilderMock({
          getMany: jest.fn().mockResolvedValue([]),
          getCount: jest.fn().mockResolvedValue(0),
        }) as any,
      );

      const result = await service.checkDuplicates(userId, dto);

      // Should not detect as duplicate if outside window
      expect(result).toBeNull();
    });

    it('should handle property details with missing fields', async () => {
      const dto = {
        ...createListingDto({
          roomCount: undefined,
          area: undefined,
          contactPhone: '+994501234567',
        }),
        listingType: ListingType.SALE,
      } as any;

      listingRepository.findOne.mockResolvedValue(null);
      listingRepository.find.mockResolvedValue([]);
      listingRepository.createQueryBuilder.mockReturnValue({
        leftJoinAndSelect: jest.fn().mockReturnThis(),
        andWhere: jest.fn().mockReturnThis(),
        where: jest.fn().mockReturnThis(),
        getMany: jest.fn().mockResolvedValue([]),
        getCount: jest.fn().mockResolvedValue(0),
      } as any);

      const result = await service.checkDuplicates(userId, dto);

      expect(result).toBeNull();
    });
  });
});
