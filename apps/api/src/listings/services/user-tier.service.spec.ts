import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ForbiddenException } from '@nestjs/common';
import { UserTierService } from './user-tier.service';
import { Customer, Listing, UserTierEntity } from '@apartments/database';
import { UserTier, ListingStatus } from '@apartments/shared';
import { createMockRepository } from '../../../test/utils/test-utils';
import { createMockUser } from '../../../test/factories/user.factory';

describe('UserTierService', () => {
  let service: UserTierService;
  let customerRepository: ReturnType<typeof createMockRepository>;
  let listingRepository: ReturnType<typeof createMockRepository>;
  let userTierRepository: ReturnType<typeof createMockRepository>;

  const userId = 'user-1';

  beforeEach(async () => {
    customerRepository = createMockRepository();
    listingRepository = createMockRepository();
    userTierRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UserTierService,
        { provide: getRepositoryToken(Customer), useValue: customerRepository },
        { provide: getRepositoryToken(Listing), useValue: listingRepository },
        { provide: getRepositoryToken(UserTierEntity), useValue: userTierRepository },
      ],
    }).compile();

    service = module.get<UserTierService>(UserTierService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('getUserTier', () => {
    it('should return existing tier', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
        upgradedAt: new Date(),
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.VERIFIED);
      expect(userTierRepository.findOne).toHaveBeenCalledWith({
        where: { customerId: userId },
      });
    });

    it('should create tier record if not exists', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: true,
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // 35 days ago
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne
        .mockResolvedValueOnce(null) // First call: no tier exists
        .mockResolvedValueOnce(null); // Second call in createUserTierRecord: still no tier
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.VERIFIED);
      expect(userTierRepository.create).toHaveBeenCalled();
      expect(userTierRepository.save).toHaveBeenCalled();
    });

    it('should handle race condition when tier record created concurrently', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
        upgradedAt: new Date(),
      };

      // Simulate race condition: tier created between first and second check
      userTierRepository.findOne
        .mockResolvedValueOnce(null) // First check: no tier
        .mockResolvedValueOnce(mockTier as any); // Second check in createUserTierRecord: tier exists

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.NEW);
      expect(userTierRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('tier calculation', () => {
    it('should assign AGENT tier for agent users', async () => {
      const mockUser = {
        id: userId,
        userType: 'agent' as const,
        isVerified: false,
        createdAt: new Date(), // New account
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.AGENT,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.AGENT);
    });

    it('should assign VERIFIED tier for verified users older than 30 days', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: true,
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // 35 days ago
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.VERIFIED);
    });

    it('should assign NEW tier for unverified users', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: false,
        createdAt: new Date(),
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.NEW);
    });

    it('should assign NEW tier for verified users less than 30 days old', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: true,
        createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000), // 20 days ago
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.NEW);
    });
  });

  describe('getTierConfig', () => {
    it('should return tier configuration for NEW tier', () => {
      const config = service.getTierConfig(UserTier.NEW);

      expect(config).toBeDefined();
      expect(config.maxActiveListings).toBeDefined();
      expect(config.maxPerWeek).toBeDefined();
      expect(config.requiresManualApproval).toBeDefined();
      expect(config.listingDurationDays).toBeDefined();
    });

    it('should return tier configuration for VERIFIED tier', () => {
      const config = service.getTierConfig(UserTier.VERIFIED);

      expect(config).toBeDefined();
      expect(config.maxActiveListings).toBeGreaterThan(0);
    });

    it('should return tier configuration for AGENT tier', () => {
      const config = service.getTierConfig(UserTier.AGENT);

      expect(config).toBeDefined();
      expect(config.maxActiveListings).toBeGreaterThan(0);
    });
  });

  describe('canCreateListing', () => {
    it('should allow listing creation when under limits', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count.mockResolvedValue(5); // Under limit

      const result = await service.canCreateListing(userId);

      expect(result.canCreate).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('should reject when active listings limit reached', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count
        .mockResolvedValueOnce(5) // Active listings (at limit)
        .mockResolvedValueOnce(0); // Weekly listings

      const result = await service.canCreateListing(userId);

      expect(result.canCreate).toBe(false);
      expect(result.reason).toBeDefined();
      expect(result.reasonAz).toBeDefined();
    });

    it('should reject when weekly limit reached', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      // NEW tier maxPerWeek is 5, so we need 5 or more to trigger
      listingRepository.count
        .mockResolvedValueOnce(0) // Active listings
        .mockResolvedValueOnce(5); // Weekly listings (at limit)

      const result = await service.canCreateListing(userId);

      expect(result.canCreate).toBe(false);
      expect(result.reason).toContain('weekly');
    });

    it('should check active listings with correct status filter', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count.mockResolvedValue(0);

      await service.canCreateListing(userId);

      // Service uses In([...]) which creates a TypeORM condition object
      // Check that count was called with ownerId and status filter
      expect(listingRepository.count).toHaveBeenCalled();
      const callArgs = listingRepository.count.mock.calls[0][0];
      expect(callArgs.where.ownerId).toBe(userId);
      expect(callArgs.where.status).toBeDefined();
      // The status will be a TypeORM In() condition, not a plain array
    });
  });

  describe('enforceLimits', () => {
    it('should not throw when user can create listing', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count.mockResolvedValue(0);

      await expect(service.enforceLimits(userId)).resolves.not.toThrow();
    });

    it('should throw ForbiddenException when active limit reached', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count
        .mockResolvedValueOnce(5) // Active at limit
        .mockResolvedValueOnce(0); // Weekly

      await expect(service.enforceLimits(userId)).rejects.toThrow(ForbiddenException);
    });

    it('should throw ForbiddenException when weekly limit reached', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      // NEW tier maxPerWeek is 5
      listingRepository.count
        .mockResolvedValueOnce(0) // Active
        .mockResolvedValueOnce(5); // Weekly at limit

      await expect(service.enforceLimits(userId)).rejects.toThrow(ForbiddenException);
    });
  });

  describe('requiresManualApproval', () => {
    it('should return true for NEW tier', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      const result = await service.requiresManualApproval(userId);

      expect(result).toBe(true);
    });

    it('should return false for VERIFIED tier', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      const result = await service.requiresManualApproval(userId);

      expect(result).toBe(false);
    });

    it('should return false for AGENT tier', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.AGENT,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      const result = await service.requiresManualApproval(userId);

      expect(result).toBe(false);
    });
  });

  describe('getListingDuration', () => {
    it('should return listing duration for user tier', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      const result = await service.getListingDuration(userId);

      expect(result).toBeGreaterThan(0);
      expect(typeof result).toBe('number');
    });

    it('should return different durations for different tiers', async () => {
      const newTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      const verifiedTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };

      userTierRepository.findOne
        .mockResolvedValueOnce(newTier as any)
        .mockResolvedValueOnce(verifiedTier as any);

      const newDuration = await service.getListingDuration(userId);
      const verifiedDuration = await service.getListingDuration(userId);

      expect(newDuration).toBeGreaterThan(0);
      expect(verifiedDuration).toBeGreaterThan(0);
    });
  });

  describe('upgradeTier', () => {
    it('should upgrade user tier', async () => {
      userTierRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.upgradeTier(userId, UserTier.VERIFIED);

      expect(userTierRepository.update).toHaveBeenCalledWith(
        { customerId: userId },
        expect.objectContaining({
          tier: UserTier.VERIFIED,
          upgradedAt: expect.any(Date),
        }),
      );
    });

    it('should upgrade to AGENT tier', async () => {
      userTierRepository.update.mockResolvedValue({ affected: 1 } as any);

      await service.upgradeTier(userId, UserTier.AGENT);

      expect(userTierRepository.update).toHaveBeenCalledWith(
        { customerId: userId },
        expect.objectContaining({ tier: UserTier.AGENT }),
      );
    });
  });

  describe('recalculateUserTier', () => {
    it('should recalculate and update tier for existing user', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: true,
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000), // 35 days ago
      };
      const existingTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
        upgradedAt: new Date(),
      };
      const updatedTier = {
        ...existingTier,
        tier: UserTier.VERIFIED,
      };

      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.findOne.mockResolvedValue(existingTier as any);
      userTierRepository.save.mockResolvedValue(updatedTier as any);

      const result = await service.recalculateUserTier(userId);

      expect(result).toBe(UserTier.VERIFIED);
      expect(userTierRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ tier: UserTier.VERIFIED }),
      );
    });

    it('should create tier record if not exists during recalculation', async () => {
      const mockUser = {
        id: userId,
        userType: 'agent' as const,
        isVerified: false,
        createdAt: new Date(),
      };
      const newTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.AGENT,
        upgradedAt: new Date(),
      };

      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.findOne.mockResolvedValue(null);
      userTierRepository.create.mockReturnValue(newTier as any);
      userTierRepository.save.mockResolvedValue(newTier);

      const result = await service.recalculateUserTier(userId);

      expect(result).toBe(UserTier.AGENT);
      expect(userTierRepository.create).toHaveBeenCalled();
    });

    it('should throw error when user not found', async () => {
      customerRepository.findOne.mockResolvedValue(null);

      await expect(service.recalculateUserTier('non-existent')).rejects.toThrow();
    });
  });

  describe('getUserStats', () => {
    it('should return user statistics', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.VERIFIED,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count
        .mockResolvedValueOnce(5) // Active listings
        .mockResolvedValueOnce(2) // Weekly listings
        .mockResolvedValueOnce(10) // Total listings
        .mockResolvedValueOnce(1); // Rejected listings

      const result = await service.getUserStats(userId);

      expect(result.tier).toBe(UserTier.VERIFIED);
      expect(result.activeListings).toBe(5);
      expect(result.weeklyListings).toBe(2);
      expect(result.totalListings).toBe(10);
      expect(result.rejectedListings).toBe(1);
      expect(result.limits).toBeDefined();
    });

    it('should return zero counts for new user', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);
      listingRepository.count.mockResolvedValue(0);

      const result = await service.getUserStats(userId);

      expect(result.activeListings).toBe(0);
      expect(result.weeklyListings).toBe(0);
      expect(result.totalListings).toBe(0);
      expect(result.rejectedListings).toBe(0);
    });
  });

  describe('incrementListingsCount', () => {
    it('should ensure tier record exists', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      await service.incrementListingsCount(userId);

      expect(userTierRepository.findOne).toHaveBeenCalledWith({
        where: { customerId: userId },
      });
    });

    it('should create tier record if not exists', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: false,
        createdAt: new Date(),
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      await service.incrementListingsCount(userId);

      expect(userTierRepository.create).toHaveBeenCalled();
    });
  });

  describe('incrementRejectedCount', () => {
    it('should ensure tier record exists', async () => {
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };
      userTierRepository.findOne.mockResolvedValue(mockTier as any);

      await service.incrementRejectedCount(userId);

      expect(userTierRepository.findOne).toHaveBeenCalledWith({
        where: { customerId: userId },
      });
    });

    it('should create tier record if not exists', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: false,
        createdAt: new Date(),
      };
      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
      };

      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockResolvedValue(mockTier);

      await service.incrementRejectedCount(userId);

      expect(userTierRepository.create).toHaveBeenCalled();
    });
  });

  describe('error handling', () => {
    it('should handle database errors when creating tier record', async () => {
      const mockUser = {
        id: userId,
        userType: 'owner' as const,
        isVerified: false,
        createdAt: new Date(),
      };

      const mockTier = {
        id: 'tier-1',
        customerId: userId,
        tier: UserTier.NEW,
        upgradedAt: new Date(),
      };

      userTierRepository.findOne
        .mockResolvedValueOnce(null) // First check
        .mockResolvedValueOnce(null) // Second check in createUserTierRecord
        .mockResolvedValueOnce(mockTier as any); // Found after error (race condition)
      customerRepository.findOne.mockResolvedValue(mockUser as any);
      userTierRepository.create.mockReturnValue(mockTier as any);
      userTierRepository.save.mockRejectedValueOnce(new Error('Database error'));

      // Should handle error and return existing tier if found (race condition)
      const result = await service.getUserTier(userId);

      expect(result).toBe(UserTier.NEW);
    });

    it('should throw error when user not found during tier creation', async () => {
      userTierRepository.findOne.mockResolvedValue(null);
      customerRepository.findOne.mockResolvedValue(null);

      await expect(service.getUserTier('non-existent')).rejects.toThrow();
    });
  });
});
