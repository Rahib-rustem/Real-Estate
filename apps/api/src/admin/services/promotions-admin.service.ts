import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { Promotion, Listing, Customer, TransactionEntity, AuditModule as AuditModuleEnum, AuditAction, ActorType } from '@apartments/database';
import { PromotionType, PromotionStatus } from '@apartments/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationService } from '../../notifications/notification.service';

export interface PromotionPricingUpdate {
  price: number;
  durationDays: number;
  name?: string;
  nameAz?: string;
  nameRu?: string;
  nameEn?: string;
  description?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  descriptionEn?: string;
}

@Injectable()
export class PromotionsAdminService {
  // Promotion pricing configuration (stored in-memory, could be moved to database)
  private promotionPricing: Record<PromotionType, PromotionPricingUpdate> = {
    [PromotionType.HIGHLIGHT]: {
      price: 3,
      durationDays: 7,
      nameEn: 'Highlighted Listing',
      nameAz: 'Vurğulanmış Elan',
      nameRu: 'Выделенное объявление',
      descriptionEn: 'Your listing will be highlighted with a special background color',
      descriptionAz: 'Elanınız xüsusi fon rəngi ilə vurğulanacaq',
      descriptionRu: 'Ваше объявление будет выделено специальным фоновым цветом',
    },
    [PromotionType.FEATURED]: {
      price: 5,
      durationDays: 7,
      nameEn: 'Featured Listing',
      nameAz: 'Seçilmiş Elan',
      nameRu: 'Избранное объявление',
      descriptionEn: 'Your listing will appear in the featured section on the homepage',
      descriptionAz: 'Elanınız ana səhifədə seçilmiş bölmədə görünəcək',
      descriptionRu: 'Ваше объявление появится в избранном разделе на главной странице',
    },
    [PromotionType.TOP_PLACEMENT]: {
      price: 10,
      durationDays: 7,
      nameEn: 'Top Placement',
      nameAz: 'Ən Yuxarı Yerləşdirmə',
      nameRu: 'Верхнее размещение',
      descriptionEn: 'Your listing will always appear at the top of search results',
      descriptionAz: 'Elanınız həmişə axtarış nəticələrinin yuxarısında görünəcək',
      descriptionRu: 'Ваше объявление всегда будет отображаться в верхней части результатов поиска',
    },
  };

  constructor(
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    private readonly auditLogService: AuditLogService,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Get all promotions with filters and pagination
   */
  async getAllPromotions(filters: {
    page?: number;
    limit?: number;
    status?: PromotionStatus;
    type?: PromotionType;
    startDate?: Date;
    endDate?: Date;
    customerId?: string;
    listingId?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.promotionRepository
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.listing', 'listing')
      .leftJoinAndSelect('listing.owner', 'owner')
      .leftJoinAndSelect('listing.address', 'address');

    // Apply filters
    if (filters.status) {
      // Convert enum key to value if needed
      const statusValue = PromotionStatus[filters.status as any] || filters.status;
      queryBuilder.andWhere('promotion.status = :status', { status: statusValue });
    }

    if (filters.type) {
      // Convert enum key to value if needed
      const typeValue = PromotionType[filters.type as any] || filters.type;
      queryBuilder.andWhere('promotion.type = :type', { type: typeValue });
    }

    if (filters.startDate && filters.endDate) {
      queryBuilder.andWhere('promotion.startAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate,
      });
    }

    if (filters.listingId) {
      queryBuilder.andWhere('promotion.listingId = :listingId', { listingId: filters.listingId });
    }

    if (filters.customerId) {
      queryBuilder.andWhere('listing.ownerId = :customerId', { customerId: filters.customerId });
    }

    queryBuilder.orderBy('promotion.startAt', 'DESC').skip(skip).take(limit);

    const [promotions, total] = await queryBuilder.getManyAndCount();

    return {
      data: promotions,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Get promotion analytics
   */
  async getPromotionAnalytics(startDate?: Date, endDate?: Date) {
    const queryBuilder = this.promotionRepository.createQueryBuilder('promotion');

    if (startDate && endDate) {
      queryBuilder.where('promotion.startAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const promotions = await queryBuilder.getMany();

    // Calculate analytics
    const totalPromotions = promotions.length;
    const activePromotions = promotions.filter((p) => p.status === PromotionStatus.ACTIVE).length;

    // Calculate total revenue from transactions
    const transactionQueryBuilder = this.transactionRepository
      .createQueryBuilder('transaction')
      .where("transaction.type = 'promotion_purchase'")
      .andWhere("transaction.status = 'completed'");

    if (startDate && endDate) {
      transactionQueryBuilder.andWhere('transaction.created_at BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const transactions = await transactionQueryBuilder.getMany();
    const totalRevenue = transactions.reduce((sum, t) => sum + parseFloat(t.amount.toString()), 0);

    // Revenue and count breakdown by type
    const byType: Record<string, { count: number; revenue: number }> = {};
    for (const promotion of promotions) {
      const type = promotion.type;
      const budget = promotion.meta?.budget || 0;

      if (!byType[type]) {
        byType[type] = { count: 0, revenue: 0 };
      }

      byType[type].count += 1;
      byType[type].revenue += budget;
    }

    // Calculate renewal rate
    const expiredPromotions = promotions.filter((p) => p.status === PromotionStatus.EXPIRED);
    const renewedCount = 0; // TODO: Track renewed promotions
    const renewalRate =
      expiredPromotions.length > 0 ? (renewedCount / expiredPromotions.length) * 100 : 0;

    return {
      totalPromotions,
      activePromotions,
      expiredPromotions: expiredPromotions.length,
      totalRevenue,
      renewalRate,
      byType,
    };
  }

  /**
   * Get promotion pricing configuration
   */
  async getPromotionPricing() {
    // Convert Record to Array for frontend
    return Object.entries(this.promotionPricing).map(([type, config]) => ({
      type,
      ...config,
    }));
  }

  /**
   * Update pricing for a specific promotion type
   */
  async updatePromotionPricing(type: PromotionType, pricing: Partial<PromotionPricingUpdate>) {
    if (!this.promotionPricing[type]) {
      throw new BadRequestException(`Invalid promotion type: ${type}`);
    }

    // Update the pricing
    this.promotionPricing[type] = {
      ...this.promotionPricing[type],
      ...pricing,
    };

    return this.promotionPricing[type];
  }

  /**
   * Deactivate a promotion (admin override)
   */
  async deactivatePromotion(promotionId: string, adminUserId: string) {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    if (promotion.status !== PromotionStatus.ACTIVE) {
      throw new BadRequestException('Only active promotions can be deactivated');
    }

    promotion.status = PromotionStatus.INACTIVE;
    await this.promotionRepository.save(promotion);

    // Log audit trail
    await this.auditLogService.log({
      module: AuditModuleEnum.PROMOTIONS,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      action: AuditAction.UPDATED,
      actionDescription: `Promotion deactivated by admin`,
      entityType: 'promotion',
      entityId: promotionId,
      entityName: `${promotion.type} promotion for listing ${promotion.listingId}`,
      changes: {
        before: { status: PromotionStatus.ACTIVE },
        after: { status: PromotionStatus.INACTIVE },
        fields: ['status'],
      },
    });

    return promotion;
  }

  /**
   * Extend a promotion duration
   */
  async extendPromotion(promotionId: string, additionalDays: number, adminUserId: string) {
    if (additionalDays <= 0) {
      throw new BadRequestException('Additional days must be positive');
    }

    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    // Extend the end date
    const previousEndAt = new Date(promotion.endAt);
    const previousStatus = promotion.status;
    const currentEndAt = new Date(promotion.endAt);
    currentEndAt.setDate(currentEndAt.getDate() + additionalDays);
    promotion.endAt = currentEndAt;

    // If promotion was expired, reactivate it
    if (promotion.status === PromotionStatus.EXPIRED) {
      promotion.status = PromotionStatus.ACTIVE;
    }

    await this.promotionRepository.save(promotion);

    // Log audit trail
    await this.auditLogService.log({
      module: AuditModuleEnum.PROMOTIONS,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      action: AuditAction.UPDATED,
      actionDescription: `Promotion extended by ${additionalDays} days`,
      entityType: 'promotion',
      entityId: promotionId,
      entityName: `${promotion.type} promotion for listing ${promotion.listingId}`,
      changes: {
        before: { endAt: previousEndAt.toISOString(), status: previousStatus },
        after: { endAt: promotion.endAt.toISOString(), status: promotion.status },
        fields: ['endAt', 'status'],
      },
      metadata: { additionalDays },
    });

    return promotion;
  }

  /**
   * Create a free promotion for a user (admin gift)
   */
  async createFreePromotion(
    listingId: string,
    type: PromotionType,
    durationDays: number,
    adminUserId: string,
  ) {
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
      relations: ['owner'],
    });

    if (!listing) {
      throw new NotFoundException('Listing not found');
    }

    // Check for existing active promotion of same type
    const existingPromotion = await this.promotionRepository.findOne({
      where: {
        listingId,
        type,
        status: PromotionStatus.ACTIVE,
      },
    });

    if (existingPromotion) {
      throw new BadRequestException('This listing already has an active promotion of this type');
    }

    const startAt = new Date();
    const endAt = new Date();
    endAt.setDate(endAt.getDate() + durationDays);

    const promotion = this.promotionRepository.create({
      listingId,
      type,
      startAt,
      endAt,
      status: PromotionStatus.ACTIVE,
      paymentRef: `admin-gift-${adminUserId}`,
      meta: {
        budget: 0,
        impressions: 0,
        clicks: 0,
        isAdminGift: true,
        grantedBy: adminUserId,
      },
    });

    await this.promotionRepository.save(promotion);

    // Log audit trail
    await this.auditLogService.log({
      module: AuditModuleEnum.PROMOTIONS,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      action: AuditAction.CREATED,
      actionDescription: `Free ${type} promotion created for listing`,
      entityType: 'promotion',
      entityId: promotion.id,
      entityName: `${type} promotion for listing ${listingId}`,
      changes: {
        after: {
          type,
          listingId,
          durationDays,
          isAdminGift: true,
        },
        fields: ['type', 'listingId', 'durationDays', 'isAdminGift'],
      },
      metadata: {
        listingOwnerId: listing.owner?.id,
        isGift: true,
      },
    });

    // Notify user about the free promotion gift
    await this.notificationService.sendFreePromotionGiftNotification(
      listingId,
      type,
      durationDays,
    );

    return promotion;
  }

  /**
   * Get featured listings (admin view)
   */
  async getFeaturedListings(limit = 50) {
    const promotions = await this.promotionRepository.find({
      where: {
        type: PromotionType.FEATURED,
        status: PromotionStatus.ACTIVE,
      },
      relations: ['listing', 'listing.owner', 'listing.address'],
      order: {
        startAt: 'DESC',
      },
      take: limit,
    });

    return promotions.map((p) => ({
      ...p.listing,
      promotion: {
        id: p.id,
        type: p.type,
        startAt: p.startAt,
        endAt: p.endAt,
        impressions: p.meta?.impressions || 0,
        clicks: p.meta?.clicks || 0,
      },
    }));
  }

  /**
   * Bulk deactivate promotions
   */
  async bulkDeactivatePromotions(promotionIds: string[], adminUserId: string) {
    const promotions = await this.promotionRepository.findBy({
      id: In(promotionIds),
    });

    if (promotions.length !== promotionIds.length) {
      throw new BadRequestException('Some promotions were not found');
    }

    for (const promotion of promotions) {
      if (promotion.status === PromotionStatus.ACTIVE) {
        promotion.status = PromotionStatus.INACTIVE;
      }
    }

    await this.promotionRepository.save(promotions);

    // Log audit trail for bulk operation
    await this.auditLogService.log({
      module: AuditModuleEnum.PROMOTIONS,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      action: AuditAction.UPDATED,
      actionDescription: `Bulk deactivated ${promotions.length} promotions`,
      entityType: 'promotion',
      entityId: promotionIds.join(','),
      entityName: `${promotions.length} promotions`,
      changes: {
        before: { status: PromotionStatus.ACTIVE },
        after: { status: PromotionStatus.INACTIVE },
        fields: ['status'],
      },
      metadata: {
        promotionIds,
        count: promotions.length,
      },
    });

    return {
      deactivated: promotions.length,
      promotionIds,
    };
  }

  /**
   * Renew an expired or expiring promotion (admin operation)
   */
  async renewPromotion(promotionId: string, durationDays: number, adminUserId: string) {
    if (durationDays <= 0) {
      throw new BadRequestException('Duration days must be positive');
    }

    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing', 'listing.owner'],
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    // Store previous values for audit
    const previousStatus = promotion.status;
    const previousStartAt = promotion.startAt;
    const previousEndAt = promotion.endAt;

    // Set new start and end dates
    const now = new Date();
    const newStartAt = promotion.status === PromotionStatus.ACTIVE && promotion.endAt > now
      ? promotion.endAt // Start from current end date if still active
      : now; // Start from now if expired

    const newEndAt = new Date(newStartAt);
    newEndAt.setDate(newEndAt.getDate() + durationDays);

    promotion.startAt = newStartAt;
    promotion.endAt = newEndAt;
    promotion.status = PromotionStatus.ACTIVE;

    // Track renewal in meta
    const currentMeta = promotion.meta || {};
    promotion.meta = {
      ...currentMeta,
      renewedAt: now.toISOString(),
      renewedBy: adminUserId,
      renewalCount: (currentMeta.renewalCount || 0) + 1,
    };

    await this.promotionRepository.save(promotion);

    // Log audit trail
    await this.auditLogService.log({
      module: AuditModuleEnum.PROMOTIONS,
      actorType: ActorType.ADMIN,
      actorId: adminUserId,
      action: AuditAction.RENEWED,
      actionDescription: `Promotion renewed for ${durationDays} days`,
      entityType: 'promotion',
      entityId: promotionId,
      entityName: `${promotion.type} promotion for listing ${promotion.listingId}`,
      changes: {
        before: {
          status: previousStatus,
          startAt: previousStartAt,
          endAt: previousEndAt,
        },
        after: {
          status: promotion.status,
          startAt: promotion.startAt,
          endAt: promotion.endAt,
        },
        fields: ['status', 'startAt', 'endAt'],
      },
      metadata: {
        durationDays,
        renewalCount: promotion.meta.renewalCount,
      },
    });

    return {
      message: 'Promotion renewed successfully',
      promotion: {
        id: promotion.id,
        type: promotion.type,
        startAt: promotion.startAt,
        endAt: promotion.endAt,
        status: promotion.status,
        durationDays,
      },
    };
  }
}
