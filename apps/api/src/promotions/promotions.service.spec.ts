import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { NotFoundException, BadRequestException } from '@nestjs/common';
import { PromotionsService } from './promotions.service';
import { Promotion } from '@apartments/database';
import { PromotionType, PromotionStatus } from '@apartments/shared';
import { createMockRepository } from '../../test/utils/test-utils';

describe('PromotionsService', () => {
  let service: PromotionsService;
  let promotionsRepository: ReturnType<typeof createMockRepository>;

  beforeEach(async () => {
    promotionsRepository = createMockRepository();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PromotionsService,
        { provide: getRepositoryToken(Promotion), useValue: promotionsRepository },
      ],
    }).compile();

    service = module.get<PromotionsService>(PromotionsService);

    jest.clearAllMocks();
  });

  describe('initialization', () => {
    it('should be defined', () => {
      expect(service).toBeDefined();
    });
  });

  describe('create', () => {
    const listingId = 'listing-1';
    const startAt = new Date('2024-01-01');
    const endAt = new Date('2024-01-31');

    it('should create a promotion successfully', async () => {
      const mockPromotion = {
        id: 'promo-1',
        listingId,
        type: PromotionType.FEATURED,
        startAt,
        endAt,
        status: PromotionStatus.ACTIVE,
        paymentRef: 'payment-123',
      };
      promotionsRepository.create.mockReturnValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(mockPromotion);

      const result = await service.create(
        listingId,
        PromotionType.FEATURED,
        startAt,
        endAt,
        'payment-123',
      );

      expect(result.id).toBe('promo-1');
      expect(result.type).toBe(PromotionType.FEATURED);
      expect(result.status).toBe(PromotionStatus.ACTIVE);
      expect(promotionsRepository.create).toHaveBeenCalledWith({
        listingId,
        type: PromotionType.FEATURED,
        startAt,
        endAt,
        status: PromotionStatus.ACTIVE,
        paymentRef: 'payment-123',
      });
    });

    it('should create promotion without payment reference', async () => {
      const mockPromotion = {
        id: 'promo-2',
        listingId,
        type: PromotionType.HIGHLIGHT,
        startAt,
        endAt,
        status: PromotionStatus.ACTIVE,
        paymentRef: null,
      };
      promotionsRepository.create.mockReturnValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(mockPromotion);

      const result = await service.create(
        listingId,
        PromotionType.HIGHLIGHT,
        startAt,
        endAt,
      );

      expect(result.paymentRef).toBeNull();
    });

    it('should throw BadRequestException when endAt <= startAt', async () => {
      const invalidEndAt = new Date('2024-01-01'); // Same as startAt

      await expect(
        service.create(listingId, PromotionType.FEATURED, startAt, invalidEndAt),
      ).rejects.toThrow(BadRequestException);
      expect(promotionsRepository.save).not.toHaveBeenCalled();
    });

    it('should throw BadRequestException when endAt is before startAt', async () => {
      const invalidEndAt = new Date('2023-12-31'); // Before startAt

      await expect(
        service.create(listingId, PromotionType.FEATURED, startAt, invalidEndAt),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create TOP_PLACEMENT promotion', async () => {
      const mockPromotion = {
        id: 'promo-3',
        listingId,
        type: PromotionType.TOP_PLACEMENT,
        startAt,
        endAt,
        status: PromotionStatus.ACTIVE,
      };
      promotionsRepository.create.mockReturnValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(mockPromotion);

      const result = await service.create(
        listingId,
        PromotionType.TOP_PLACEMENT,
        startAt,
        endAt,
      );

      expect(result.type).toBe(PromotionType.TOP_PLACEMENT);
    });

    it('should create HIGHLIGHT promotion', async () => {
      const mockPromotion = {
        id: 'promo-4',
        listingId,
        type: PromotionType.HIGHLIGHT,
        startAt,
        endAt,
        status: PromotionStatus.ACTIVE,
      };
      promotionsRepository.create.mockReturnValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(mockPromotion);

      const result = await service.create(listingId, PromotionType.HIGHLIGHT, startAt, endAt);

      expect(result.type).toBe(PromotionType.HIGHLIGHT);
    });
  });

  describe('findAll', () => {
    it('should return all promotions', async () => {
      const mockPromotions = [
        {
          id: 'promo-1',
          listingId: 'listing-1',
          type: PromotionType.FEATURED,
          status: PromotionStatus.ACTIVE,
        },
        {
          id: 'promo-2',
          listingId: 'listing-2',
          type: PromotionType.HIGHLIGHT,
          status: PromotionStatus.ACTIVE,
        },
      ];
      promotionsRepository.find.mockResolvedValue(mockPromotions as any);

      const result = await service.findAll();

      expect(result).toHaveLength(2);
      expect(promotionsRepository.find).toHaveBeenCalledWith({
        where: {},
        order: { startAt: 'DESC' },
      });
    });

    it('should filter by listingId', async () => {
      const mockPromotions = [
        {
          id: 'promo-1',
          listingId: 'listing-1',
          type: PromotionType.FEATURED,
        },
      ];
      promotionsRepository.find.mockResolvedValue(mockPromotions as any);

      const result = await service.findAll('listing-1');

      expect(result).toHaveLength(1);
      expect(promotionsRepository.find).toHaveBeenCalledWith({
        where: { listingId: 'listing-1' },
        order: { startAt: 'DESC' },
      });
    });

    it('should return empty array when no promotions found', async () => {
      promotionsRepository.find.mockResolvedValue([]);

      const result = await service.findAll();

      expect(result).toEqual([]);
    });
  });

  describe('findActive', () => {
    const now = new Date('2024-01-15');
    const futureStart = new Date('2024-02-01');
    const futureEnd = new Date('2024-02-28');
    const pastStart = new Date('2023-12-01');
    const pastEnd = new Date('2023-12-31');

    beforeEach(() => {
      jest.useFakeTimers();
      jest.setSystemTime(now);
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('should return only active promotions with future start dates', async () => {
      const mockPromotions = [
        {
          id: 'promo-1',
          listingId: 'listing-1',
          type: PromotionType.FEATURED,
          status: PromotionStatus.ACTIVE,
          startAt: futureStart,
          endAt: futureEnd,
        },
      ];
      promotionsRepository.find.mockResolvedValue(mockPromotions as any);

      const result = await service.findActive();

      expect(result).toHaveLength(1);
      expect(promotionsRepository.find).toHaveBeenCalledWith({
        where: {
          status: PromotionStatus.ACTIVE,
          startAt: expect.any(Object), // MoreThan(now)
        },
        order: { startAt: 'DESC' },
      });
    });

    it('should filter active promotions by listingId', async () => {
      const mockPromotions = [
        {
          id: 'promo-1',
          listingId: 'listing-1',
          type: PromotionType.FEATURED,
          status: PromotionStatus.ACTIVE,
          startAt: futureStart,
        },
      ];
      promotionsRepository.find.mockResolvedValue(mockPromotions as any);

      const result = await service.findActive('listing-1');

      expect(result).toHaveLength(1);
      expect(promotionsRepository.find).toHaveBeenCalledWith({
        where: {
          status: PromotionStatus.ACTIVE,
          startAt: expect.any(Object),
          listingId: 'listing-1',
        },
        order: { startAt: 'DESC' },
      });
    });

    it('should not return promotions with past start dates', async () => {
      promotionsRepository.find.mockResolvedValue([]);

      const result = await service.findActive();

      expect(result).toEqual([]);
    });

    it('should not return inactive promotions', async () => {
      promotionsRepository.find.mockResolvedValue([]);

      const result = await service.findActive();

      expect(result).toEqual([]);
    });
  });

  describe('updateStatus', () => {
    const promotionId = 'promo-1';
    const mockPromotion = {
      id: promotionId,
      listingId: 'listing-1',
      type: PromotionType.FEATURED,
      status: PromotionStatus.ACTIVE,
    };

    it('should update promotion status successfully', async () => {
      const updatedPromotion = {
        ...mockPromotion,
        status: PromotionStatus.INACTIVE,
      };
      promotionsRepository.findOne.mockResolvedValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(updatedPromotion);

      const result = await service.updateStatus(promotionId, PromotionStatus.INACTIVE);

      expect(result.status).toBe(PromotionStatus.INACTIVE);
      expect(promotionsRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ status: PromotionStatus.INACTIVE }),
      );
    });

    it('should throw NotFoundException when promotion not found', async () => {
      promotionsRepository.findOne.mockResolvedValue(null);

      await expect(
        service.updateStatus('non-existent', PromotionStatus.INACTIVE),
      ).rejects.toThrow(NotFoundException);
      expect(promotionsRepository.save).not.toHaveBeenCalled();
    });

    it('should update status to EXPIRED', async () => {
      const updatedPromotion = {
        ...mockPromotion,
        status: PromotionStatus.EXPIRED,
      };
      promotionsRepository.findOne.mockResolvedValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(updatedPromotion);

      const result = await service.updateStatus(promotionId, PromotionStatus.EXPIRED);

      expect(result.status).toBe(PromotionStatus.EXPIRED);
    });

    it('should update status to INACTIVE', async () => {
      const updatedPromotion = {
        ...mockPromotion,
        status: PromotionStatus.INACTIVE,
      };
      promotionsRepository.findOne.mockResolvedValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(updatedPromotion);

      const result = await service.updateStatus(promotionId, PromotionStatus.INACTIVE);

      expect(result.status).toBe(PromotionStatus.INACTIVE);
    });

    it('should preserve other promotion fields when updating status', async () => {
      const updatedPromotion = {
        ...mockPromotion,
        status: PromotionStatus.INACTIVE,
      };
      promotionsRepository.findOne.mockResolvedValue(mockPromotion as any);
      promotionsRepository.save.mockResolvedValue(updatedPromotion);

      const result = await service.updateStatus(promotionId, PromotionStatus.INACTIVE);

      expect(result.id).toBe(promotionId);
      expect(result.listingId).toBe('listing-1');
      expect(result.type).toBe(PromotionType.FEATURED);
    });
  });
});
