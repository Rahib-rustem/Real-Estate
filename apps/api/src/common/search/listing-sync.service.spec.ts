import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Listing } from '@apartments/database';
import { ListingSyncService } from './listing-sync.service';
import { ListingSearchService } from './listing-search.service';
import { SearchService } from './search.service';
import { createMockRepository } from '../../../test/utils/test-utils';
import { createMockListing, createMockAddress } from '../../../test/factories/listing.factory';
import { DistributedSchedulerLockService } from '../redis/distributed-scheduler-lock.service';

const mockSchedulerLock = {
  runWithLock: jest.fn(async (_r: string, _t: number, fn: () => Promise<unknown>) => fn()),
};

describe('ListingSyncService', () => {
  let service: ListingSyncService;
  let listingRepository: ReturnType<typeof createMockRepository>;
  let listingSearchService: jest.Mocked<ListingSearchService>;
  let searchService: jest.Mocked<SearchService>;

  const mockListingSearchService = {
    indexListing: jest.fn().mockResolvedValue(true),
    bulkIndexListings: jest.fn().mockResolvedValue({ success: 10, failed: 0 }),
    removeListing: jest.fn().mockResolvedValue(true),
    getStats: jest.fn().mockResolvedValue({ documentCount: 0, sizeInBytes: 0 }),
  };

  const mockSearchService = {
    isSearchAvailable: jest.fn().mockReturnValue(true),
  };

  beforeEach(async () => {
    listingRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ListingSyncService,
        { provide: getRepositoryToken(Listing), useValue: listingRepository },
        { provide: ListingSearchService, useValue: mockListingSearchService },
        { provide: SearchService, useValue: mockSearchService },
        { provide: DistributedSchedulerLockService, useValue: mockSchedulerLock },
      ],
    }).compile();

    service = module.get<ListingSyncService>(ListingSyncService);
    listingSearchService = module.get(ListingSearchService);
    searchService = module.get(SearchService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('fullSync', () => {
    it('should sync all approved listings', async () => {
      const listings = [
        createMockListing({ status: 'approved' as any }),
        createMockListing({ status: 'approved' as any }),
      ];

      listingRepository.count.mockResolvedValue(2);
      listingRepository.find.mockResolvedValueOnce(listings).mockResolvedValueOnce([]);
      mockListingSearchService.bulkIndexListings.mockResolvedValue({ success: 2, failed: 0 });

      const result = await service.fullSync();

      expect(result.total).toBe(2);
      expect(result.indexed).toBe(2);
      expect(result.failed).toBe(0);
    });

    it('should handle empty database', async () => {
      listingRepository.count.mockResolvedValue(0);
      listingRepository.find.mockResolvedValue([]);

      const result = await service.fullSync();

      expect(result.total).toBe(0);
      expect(result.indexed).toBe(0);
      expect(mockListingSearchService.bulkIndexListings).not.toHaveBeenCalled();
    });

    it('should process listings in batches', async () => {
      // Create 150 listings to test batching (batch size is 100)
      const batch1 = Array.from({ length: 100 }, () => createMockListing({ status: 'approved' as any }));
      const batch2 = Array.from({ length: 50 }, () => createMockListing({ status: 'approved' as any }));

      listingRepository.count.mockResolvedValue(150);
      listingRepository.find
        .mockResolvedValueOnce(batch1)
        .mockResolvedValueOnce(batch2)
        .mockResolvedValueOnce([]);

      mockListingSearchService.bulkIndexListings
        .mockResolvedValueOnce({ success: 100, failed: 0 })
        .mockResolvedValueOnce({ success: 50, failed: 0 });

      const result = await service.fullSync();

      expect(result.total).toBe(150);
      expect(result.indexed).toBe(150);
      expect(mockListingSearchService.bulkIndexListings).toHaveBeenCalledTimes(2);
    });

    it('should handle partial failures during sync', async () => {
      const listings = Array.from({ length: 10 }, () => createMockListing({ status: 'approved' as any }));

      listingRepository.count.mockResolvedValue(10);
      listingRepository.find.mockResolvedValueOnce(listings).mockResolvedValueOnce([]);
      mockListingSearchService.bulkIndexListings.mockResolvedValue({ success: 8, failed: 2 });

      const result = await service.fullSync();

      expect(result.indexed).toBe(8);
      expect(result.failed).toBe(2);
    });

    it('should not run if already syncing', async () => {
      listingRepository.count.mockResolvedValue(100);
      listingRepository.find.mockImplementation(async () => {
        await new Promise((resolve) => setTimeout(resolve, 100));
        return [];
      });

      // Start first sync
      const firstSync = service.fullSync();

      // Try to start second sync immediately
      const secondSync = await service.fullSync();

      expect(secondSync.total).toBe(0);
      expect(secondSync.indexed).toBe(0);

      await firstSync;
    });

    it('should update lastSyncTime after successful sync', async () => {
      listingRepository.count.mockResolvedValue(0);
      listingRepository.find.mockResolvedValue([]);

      const beforeSync = new Date();
      await service.fullSync();
      const afterSync = new Date();

      const status = service.getSyncStatus();
      expect(status.lastSyncTime.getTime()).toBeGreaterThanOrEqual(beforeSync.getTime());
      expect(status.lastSyncTime.getTime()).toBeLessThanOrEqual(afterSync.getTime());
    });
  });

  describe('incrementalSync', () => {
    beforeEach(() => {
      // Set lastSyncTime to 1 hour ago
      (service as any).lastSyncTime = new Date(Date.now() - 3600000);
    });

    it('should sync recently updated listings', async () => {
      const updatedListings = [
        createMockListing({ status: 'approved' as any }),
        createMockListing({ status: 'approved' as any }),
      ];

      listingRepository.find.mockResolvedValue(updatedListings);

      await service.incrementalSync();

      expect(mockListingSearchService.indexListing).toHaveBeenCalledTimes(2);
    });

    it('should remove non-approved listings from index', async () => {
      const pendingListing = createMockListing({ status: 'pending' as any });
      const rejectedListing = createMockListing({ status: 'rejected' as any });

      listingRepository.find.mockResolvedValue([pendingListing, rejectedListing]);

      await service.incrementalSync();

      expect(mockListingSearchService.removeListing).toHaveBeenCalledTimes(2);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith(pendingListing.id);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith(rejectedListing.id);
    });

    it('should skip sync when Elasticsearch is unavailable', async () => {
      mockSearchService.isSearchAvailable.mockReturnValue(false);

      await service.incrementalSync();

      expect(listingRepository.find).not.toHaveBeenCalled();
    });

    it('should skip sync when already syncing', async () => {
      // Simulate ongoing sync
      (service as any).isSyncing = true;

      await service.incrementalSync();

      expect(listingRepository.find).not.toHaveBeenCalled();
    });

    it('should handle empty result set', async () => {
      listingRepository.find.mockResolvedValue([]);

      await service.incrementalSync();

      expect(mockListingSearchService.indexListing).not.toHaveBeenCalled();
      expect(mockListingSearchService.removeListing).not.toHaveBeenCalled();
    });

    it('should update lastSyncTime after successful incremental sync', async () => {
      listingRepository.find.mockResolvedValue([
        createMockListing({ status: 'approved' as any }),
      ]);

      const beforeSync = new Date();
      await service.incrementalSync();
      const afterSync = new Date();

      const status = service.getSyncStatus();
      expect(status.lastSyncTime.getTime()).toBeGreaterThanOrEqual(beforeSync.getTime());
      expect(status.lastSyncTime.getTime()).toBeLessThanOrEqual(afterSync.getTime());
    });

    it('should handle errors gracefully', async () => {
      listingRepository.find.mockRejectedValue(new Error('Database error'));

      // Should not throw
      await expect(service.incrementalSync()).resolves.toBeUndefined();
    });
  });

  describe('syncListing', () => {
    it('should index approved listing', async () => {
      const listing = createMockListing({ status: 'approved' as any });
      listingRepository.findOne.mockResolvedValue(listing);

      const result = await service.syncListing(listing.id);

      expect(result).toBe(true);
      expect(mockListingSearchService.indexListing).toHaveBeenCalled();
    });

    it('should remove non-approved listing from index', async () => {
      const listing = createMockListing({ status: 'pending' as any });
      listingRepository.findOne.mockResolvedValue(listing);

      const result = await service.syncListing(listing.id);

      expect(result).toBe(true);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith(listing.id);
    });

    it('should remove deleted listing from index', async () => {
      const listing = createMockListing({
        status: 'approved' as any,
        deletedAt: new Date(),
      });
      listingRepository.findOne.mockResolvedValue(listing);

      const result = await service.syncListing(listing.id);

      expect(result).toBe(true);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith(listing.id);
    });

    it('should remove listing when not found in database', async () => {
      listingRepository.findOne.mockResolvedValue(null);

      const result = await service.syncListing('non-existent-id');

      expect(result).toBe(true);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith('non-existent-id');
    });

    it('should return false when Elasticsearch is unavailable', async () => {
      mockSearchService.isSearchAvailable.mockReturnValue(false);

      const result = await service.syncListing('listing-1');

      expect(result).toBe(false);
      expect(listingRepository.findOne).not.toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      listingRepository.findOne.mockRejectedValue(new Error('Database error'));

      const result = await service.syncListing('listing-1');

      expect(result).toBe(false);
    });
  });

  describe('removeListing', () => {
    it('should remove listing from index', async () => {
      const result = await service.removeListing('listing-1');

      expect(result).toBe(true);
      expect(mockListingSearchService.removeListing).toHaveBeenCalledWith('listing-1');
    });

    it('should return false when Elasticsearch is unavailable', async () => {
      mockSearchService.isSearchAvailable.mockReturnValue(false);

      const result = await service.removeListing('listing-1');

      expect(result).toBe(false);
    });
  });

  describe('getSyncStatus', () => {
    it('should return current sync status', () => {
      const status = service.getSyncStatus();

      expect(status).toHaveProperty('isSyncing');
      expect(status).toHaveProperty('lastSyncTime');
      expect(typeof status.isSyncing).toBe('boolean');
      expect(status.lastSyncTime).toBeInstanceOf(Date);
    });

    it('should reflect syncing state', async () => {
      listingRepository.count.mockResolvedValue(100);
      listingRepository.find.mockImplementation(async () => {
        // Check status during sync
        const status = service.getSyncStatus();
        expect(status.isSyncing).toBe(true);
        return [];
      });

      await service.fullSync();

      const statusAfter = service.getSyncStatus();
      expect(statusAfter.isSyncing).toBe(false);
    });
  });

  describe('runInitialSync', () => {
    it('should skip sync when Elasticsearch is unavailable', async () => {
      mockSearchService.isSearchAvailable.mockReturnValue(false);

      await service.runInitialSync();

      expect(listingRepository.count).not.toHaveBeenCalled();
    });

    it('should skip full sync when index already has documents', async () => {
      mockListingSearchService.getStats.mockResolvedValue({
        documentCount: 100,
        sizeInBytes: 50000,
      });

      await service.runInitialSync();

      expect(listingRepository.count).not.toHaveBeenCalled();
    });

    it('should run full sync when index is empty', async () => {
      mockListingSearchService.getStats.mockResolvedValue({
        documentCount: 0,
        sizeInBytes: 0,
      });
      listingRepository.count.mockResolvedValue(0);
      listingRepository.find.mockResolvedValue([]);

      await service.runInitialSync();

      expect(listingRepository.count).toHaveBeenCalled();
    });
  });

  describe('mapListingToDocument', () => {
    it('should map listing entity to search document correctly', async () => {
      const listing = createMockListing({
        status: 'approved' as any,
        address: createMockAddress({
          city: 'Bakı',
          district: 'Nəsimi',
          street: 'Nizami küçəsi',
          lat: 40.4093,
          lng: 49.8671,
        }),
        propertyDetails: {
          roomCount: 3,
          area: 85,
          floor: 5,
          totalFloors: 16,
          renovationStatus: 'euro',
          hasTitleDeed: true,
          hasMortgage: false,
        },
        promotions: [],
      });

      listingRepository.findOne.mockResolvedValue(listing);

      await service.syncListing(listing.id);

      expect(mockListingSearchService.indexListing).toHaveBeenCalledWith(
        expect.objectContaining({
          id: listing.id,
          title: listing.title,
          description: listing.description,
          price: listing.price,
          propertyCategory: listing.propertyCategory,
          listingType: listing.listingType,
          status: 'approved',
          city: 'Bakı',
          district: 'Nəsimi',
          location: { lat: 40.4093, lon: 49.8671 },
          roomCount: 3,
          area: 85,
          floor: 5,
          hasPromotion: false,
        }),
      );
    });

    it('should detect active promotion', async () => {
      const now = new Date();
      const listing = createMockListing({
        status: 'approved' as any,
        promotions: [
          {
            id: 'promo-1',
            type: 'premium',
            status: 'active',
            startAt: new Date(now.getTime() - 86400000), // Started yesterday
            endAt: new Date(now.getTime() + 86400000), // Ends tomorrow
          } as any,
        ],
      });

      listingRepository.findOne.mockResolvedValue(listing);

      await service.syncListing(listing.id);

      expect(mockListingSearchService.indexListing).toHaveBeenCalledWith(
        expect.objectContaining({
          hasPromotion: true,
          promotionType: 'premium',
        }),
      );
    });

    it('should not detect expired promotion', async () => {
      const now = new Date();
      const listing = createMockListing({
        status: 'approved' as any,
        promotions: [
          {
            id: 'promo-1',
            type: 'premium',
            status: 'active',
            startAt: new Date(now.getTime() - 172800000), // Started 2 days ago
            endAt: new Date(now.getTime() - 86400000), // Ended yesterday
          } as any,
        ],
      });

      listingRepository.findOne.mockResolvedValue(listing);

      await service.syncListing(listing.id);

      expect(mockListingSearchService.indexListing).toHaveBeenCalledWith(
        expect.objectContaining({
          hasPromotion: false,
          promotionType: undefined,
        }),
      );
    });

    it('should include residential complex info', async () => {
      const listing = createMockListing({
        status: 'approved' as any,
        residentialComplexId: 'complex-1',
        residentialComplex: {
          id: 'complex-1',
          name: 'Test Complex',
        } as any,
      });

      listingRepository.findOne.mockResolvedValue(listing);

      await service.syncListing(listing.id);

      expect(mockListingSearchService.indexListing).toHaveBeenCalledWith(
        expect.objectContaining({
          residentialComplexId: 'complex-1',
          residentialComplexName: 'Test Complex',
        }),
      );
    });
  });
});
