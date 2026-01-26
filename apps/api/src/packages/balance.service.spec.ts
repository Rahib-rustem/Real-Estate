import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { BalanceService } from './balance.service';
import { ServiceBalance, ListingBalance, PackageType } from '@apartments/database';
import { createMockRepository, createMockDataSource } from '../../test/utils/test-utils';

describe('BalanceService', () => {
  let service: BalanceService;
  let serviceBalanceRepository: ReturnType<typeof createMockRepository>;
  let listingBalanceRepository: ReturnType<typeof createMockRepository>;
  let dataSource: jest.Mocked<DataSource>;

  const userId = 'user-1';
  const entityType = PackageType.AGENCY;
  const entityId = 'agency-1';
  const agencyId = 'agency-1';

  beforeEach(async () => {
    serviceBalanceRepository = createMockRepository();
    listingBalanceRepository = createMockRepository();
    const mockDataSource = createMockDataSource();
    dataSource = mockDataSource as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BalanceService,
        { provide: getRepositoryToken(ServiceBalance), useValue: serviceBalanceRepository },
        { provide: getRepositoryToken(ListingBalance), useValue: listingBalanceRepository },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<BalanceService>(BalanceService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('initializeServiceBalance', () => {
    it('should create new service balance', async () => {
      const initialBalance = 100;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
        lastUpdated: new Date(),
      };
      serviceBalanceRepository.findOne.mockResolvedValue(null);
      serviceBalanceRepository.create.mockReturnValue(mockBalance as any);
      serviceBalanceRepository.save.mockResolvedValue(mockBalance);

      const result = await service.initializeServiceBalance(
        userId,
        entityType,
        entityId,
        initialBalance,
      );

      expect(result.balance).toBe(initialBalance);
      expect(serviceBalanceRepository.create).toHaveBeenCalledWith({
        userId,
        entityType,
        entityId,
        balance: initialBalance,
        lastUpdated: expect.any(Date),
      });
    });

    it('should add to existing balance', async () => {
      const existingBalance = 50;
      const additionalBalance = 100;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: existingBalance,
        lastUpdated: new Date(),
      };
      const updatedBalance = {
        ...mockBalance,
        balance: existingBalance + additionalBalance,
      };
      serviceBalanceRepository.findOne.mockResolvedValue(mockBalance as any);
      serviceBalanceRepository.save.mockResolvedValue(updatedBalance);

      const result = await service.initializeServiceBalance(
        userId,
        entityType,
        entityId,
        additionalBalance,
      );

      expect(result.balance).toBe(150);
      expect(serviceBalanceRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ balance: 150 }),
      );
    });

    it('should handle zero initial balance', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 0,
        lastUpdated: new Date(),
      };
      serviceBalanceRepository.findOne.mockResolvedValue(null);
      serviceBalanceRepository.create.mockReturnValue(mockBalance as any);
      serviceBalanceRepository.save.mockResolvedValue(mockBalance);

      const result = await service.initializeServiceBalance(
        userId,
        entityType,
        entityId,
        0,
      );

      expect(result.balance).toBe(0);
    });
  });

  describe('getServiceBalance', () => {
    it('should return service balance', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 100,
      };
      serviceBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getServiceBalance(userId, entityType, entityId);

      expect(result).toEqual(mockBalance);
      expect(serviceBalanceRepository.findOne).toHaveBeenCalledWith({
        where: { userId, entityType, entityId },
      });
    });

    it('should return null when balance not found', async () => {
      serviceBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.getServiceBalance(userId, entityType, entityId);

      expect(result).toBeNull();
    });
  });

  describe('getOrCreateServiceBalance', () => {
    it('should return existing balance', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 100,
      };
      serviceBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getOrCreateServiceBalance(userId, entityType, entityId);

      expect(result).toEqual(mockBalance);
      expect(serviceBalanceRepository.create).not.toHaveBeenCalled();
    });

    it('should create balance with zero if not exists', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 0,
        lastUpdated: new Date(),
      };
      serviceBalanceRepository.findOne.mockResolvedValue(null);
      serviceBalanceRepository.create.mockReturnValue(mockBalance as any);
      serviceBalanceRepository.save.mockResolvedValue(mockBalance);

      const result = await service.getOrCreateServiceBalance(userId, entityType, entityId);

      expect(result.balance).toBe(0);
      expect(serviceBalanceRepository.create).toHaveBeenCalled();
      expect(serviceBalanceRepository.save).toHaveBeenCalled();
    });
  });

  describe('deductServiceBalance', () => {
    it('should deduct from balance with pessimistic lock', async () => {
      const initialBalance = 100;
      const deductAmount = 30;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
      };
      const updatedBalance = {
        ...mockBalance,
        balance: initialBalance - deductAmount,
        lastUpdated: new Date(),
      };

      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.deductServiceBalance(
        userId,
        entityType,
        entityId,
        deductAmount,
      );

      expect(result.balance).toBe(70);
      expect(mockManager.findOne).toHaveBeenCalledWith(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });
      expect(mockManager.save).toHaveBeenCalled();
    });

    it('should throw BadRequestException when balance not found', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      await expect(
        service.deductServiceBalance(userId, entityType, entityId, 50),
      ).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException for insufficient balance', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 30,
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      await expect(
        service.deductServiceBalance(userId, entityType, entityId, 50),
      ).rejects.toThrow(BadRequestException);
    });

    it('should allow deducting exact balance amount', async () => {
      const initialBalance = 50;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
      };
      const updatedBalance = {
        ...mockBalance,
        balance: 0,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.deductServiceBalance(
        userId,
        entityType,
        entityId,
        initialBalance,
      );

      expect(result.balance).toBe(0);
    });

    it('should handle string balance values', async () => {
      const initialBalance = '100' as any;
      const deductAmount = 30;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
      };
      const updatedBalance = {
        ...mockBalance,
        balance: 70,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.deductServiceBalance(
        userId,
        entityType,
        entityId,
        deductAmount,
      );

      expect(result.balance).toBe(70);
    });
  });

  describe('addServiceBalance', () => {
    it('should add to existing balance with pessimistic lock', async () => {
      const initialBalance = 100;
      const addAmount = 50;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
      };
      const updatedBalance = {
        ...mockBalance,
        balance: initialBalance + addAmount,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.addServiceBalance(userId, entityType, entityId, addAmount);

      expect(result.balance).toBe(150);
      expect(mockManager.findOne).toHaveBeenCalledWith(ServiceBalance, {
        where: { userId, entityType, entityId },
        lock: { mode: 'pessimistic_write' },
      });
    });

    it('should create new balance if not exists', async () => {
      const addAmount = 100;
      const newBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: addAmount,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockReturnValue(newBalance),
        save: jest.fn().mockResolvedValue(newBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.addServiceBalance(userId, entityType, entityId, addAmount);

      expect(result.balance).toBe(addAmount);
      expect(mockManager.create).toHaveBeenCalledWith(ServiceBalance, {
        userId,
        entityType,
        entityId,
        balance: addAmount,
        lastUpdated: expect.any(Date),
      });
    });

    it('should handle string balance values', async () => {
      const initialBalance = '100' as any;
      const addAmount = 50;
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: initialBalance,
      };
      const updatedBalance = {
        ...mockBalance,
        balance: 150,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.addServiceBalance(userId, entityType, entityId, addAmount);

      expect(result.balance).toBe(150);
    });
  });

  describe('initializeListingBalance', () => {
    it('should create new listing balance', async () => {
      const initialQuota = 50;
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: initialQuota,
        used: 0,
        lastUpdated: new Date(),
      };
      listingBalanceRepository.findOne.mockResolvedValue(null);
      listingBalanceRepository.create.mockReturnValue(mockBalance as any);
      listingBalanceRepository.save.mockResolvedValue(mockBalance);

      const result = await service.initializeListingBalance(agencyId, initialQuota);

      expect(result.quota).toBe(initialQuota);
      expect(result.used).toBe(0);
    });

    it('should add to existing quota', async () => {
      const existingQuota = 30;
      const additionalQuota = 20;
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: existingQuota,
        used: 5,
        lastUpdated: new Date(),
      };
      const updatedBalance = {
        ...mockBalance,
        quota: existingQuota + additionalQuota,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);
      listingBalanceRepository.save.mockResolvedValue(updatedBalance);

      const result = await service.initializeListingBalance(agencyId, additionalQuota);

      expect(result.quota).toBe(50);
    });
  });

  describe('getListingBalance', () => {
    it('should return listing balance', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 20,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getListingBalance(agencyId);

      expect(result).toEqual(mockBalance);
    });

    it('should return null when balance not found', async () => {
      listingBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.getListingBalance(agencyId);

      expect(result).toBeNull();
    });
  });

  describe('getOrCreateListingBalance', () => {
    it('should return existing balance', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 20,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getOrCreateListingBalance(agencyId);

      expect(result).toEqual(mockBalance);
      expect(listingBalanceRepository.create).not.toHaveBeenCalled();
    });

    it('should create balance with zero quota if not exists', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 0,
        used: 0,
        lastUpdated: new Date(),
      };
      listingBalanceRepository.findOne.mockResolvedValue(null);
      listingBalanceRepository.create.mockReturnValue(mockBalance as any);
      listingBalanceRepository.save.mockResolvedValue(mockBalance);

      const result = await service.getOrCreateListingBalance(agencyId);

      expect(result.quota).toBe(0);
      expect(result.used).toBe(0);
    });
  });

  describe('useListingQuota', () => {
    it('should deduct quota with pessimistic lock', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 20,
      };
      const updatedBalance = {
        ...mockBalance,
        used: 21,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.useListingQuota(agencyId);

      expect(result.used).toBe(21);
      expect(mockManager.findOne).toHaveBeenCalledWith(ListingBalance, {
        where: { agencyId },
        lock: { mode: 'pessimistic_write' },
      });
    });

    it('should throw BadRequestException when balance not found', async () => {
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(null),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      await expect(service.useListingQuota(agencyId)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException when quota exhausted', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 100,
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      await expect(service.useListingQuota(agencyId)).rejects.toThrow(BadRequestException);
    });

    it('should allow using last available quota', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 99,
      };
      const updatedBalance = {
        ...mockBalance,
        used: 100,
        lastUpdated: new Date(),
      };
      const mockManager = {
        findOne: jest.fn().mockResolvedValue(mockBalance),
        save: jest.fn().mockResolvedValue(updatedBalance),
      };
      dataSource.transaction.mockImplementation(async (cb: any) => cb(mockManager));

      const result = await service.useListingQuota(agencyId);

      expect(result.used).toBe(100);
    });
  });

  describe('hasListingQuota', () => {
    it('should return true when no balance exists (unlimited)', async () => {
      listingBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.hasListingQuota(agencyId);

      expect(result).toBe(true);
    });

    it('should return true when quota is 0 (not enforced)', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 0,
        used: 0,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.hasListingQuota(agencyId);

      expect(result).toBe(true);
    });

    it('should return true when quota available', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 50,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.hasListingQuota(agencyId);

      expect(result).toBe(true);
    });

    it('should return false when quota exhausted', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 100,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.hasListingQuota(agencyId);

      expect(result).toBe(false);
    });
  });

  describe('getRemainingListingQuota', () => {
    it('should return 0 when no balance exists', async () => {
      listingBalanceRepository.findOne.mockResolvedValue(null);

      const result = await service.getRemainingListingQuota(agencyId);

      expect(result).toBe(0);
    });

    it('should return remaining quota', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 30,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getRemainingListingQuota(agencyId);

      expect(result).toBe(70);
    });

    it('should return 0 when quota exhausted', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 100,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getRemainingListingQuota(agencyId);

      expect(result).toBe(0);
    });

    it('should not return negative when used exceeds quota', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 150,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);

      const result = await service.getRemainingListingQuota(agencyId);

      expect(result).toBe(0); // Math.max(0, ...)
    });
  });

  describe('resetServiceBalance', () => {
    it('should reset balance to zero', async () => {
      const mockBalance = {
        id: 'balance-1',
        userId,
        entityType,
        entityId,
        balance: 100,
        lastUpdated: new Date(),
      };
      const resetBalance = {
        ...mockBalance,
        balance: 0,
      };
      serviceBalanceRepository.findOne.mockResolvedValue(mockBalance as any);
      serviceBalanceRepository.save.mockResolvedValue(resetBalance);

      await service.resetServiceBalance(userId, entityType, entityId);

      expect(serviceBalanceRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ balance: 0 }),
      );
    });

    it('should do nothing when balance not found', async () => {
      serviceBalanceRepository.findOne.mockResolvedValue(null);

      await service.resetServiceBalance(userId, entityType, entityId);

      expect(serviceBalanceRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('resetListingBalance', () => {
    it('should reset quota and used to zero', async () => {
      const mockBalance = {
        id: 'listing-balance-1',
        agencyId,
        quota: 100,
        used: 50,
        lastUpdated: new Date(),
      };
      const resetBalance = {
        ...mockBalance,
        quota: 0,
        used: 0,
      };
      listingBalanceRepository.findOne.mockResolvedValue(mockBalance as any);
      listingBalanceRepository.save.mockResolvedValue(resetBalance);

      await service.resetListingBalance(agencyId);

      expect(listingBalanceRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ quota: 0, used: 0 }),
      );
    });

    it('should do nothing when balance not found', async () => {
      listingBalanceRepository.findOne.mockResolvedValue(null);

      await service.resetListingBalance(agencyId);

      expect(listingBalanceRepository.save).not.toHaveBeenCalled();
    });
  });
});
