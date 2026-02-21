import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In, DataSource } from 'typeorm';
import {
  Promotion,
  Listing,
  Customer,
  TransactionEntity,
  PromotionPricing,
  PromotionRefund,
  ServiceBalance,
  PersonalAccount,
  BalanceAdjustment,
  BalanceType,
  AdjustmentType,
  AuditModule as AuditModuleEnum,
  AuditAction,
  ActorType,
  PackageType,
} from '@apartments/database';
import { PromotionType, PromotionStatus } from '@apartments/shared';
import { AuditLogService } from '../../audit/audit-log.service';
import { NotificationService } from '../../notifications/notification.service';
import { PromotionPricingService } from '../../promotion-pricing/promotion-pricing.service';

export interface PromotionPricingUpdate {
  price?: number;
  durationDays?: number;
  nameAz?: string;
  nameRu?: string;
  nameEn?: string;
  descriptionAz?: string;
  descriptionRu?: string;
  descriptionEn?: string;
  displayOrder?: number;
  badgeColor?: string;
  isActive?: boolean;
  discountPercent?: number;
  minQuantityForDiscount?: number;
}

@Injectable()
export class PromotionsAdminService {
  constructor(
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
    @InjectRepository(TransactionEntity)
    private transactionRepository: Repository<TransactionEntity>,
    @InjectRepository(PromotionPricing)
    private promotionPricingRepository: Repository<PromotionPricing>,
    @InjectRepository(PromotionRefund)
    private promotionRefundRepository: Repository<PromotionRefund>,
    @InjectRepository(ServiceBalance)
    private serviceBalanceRepository: Repository<ServiceBalance>,
    @InjectRepository(BalanceAdjustment)
    private balanceAdjustmentRepository: Repository<BalanceAdjustment>,
    private readonly dataSource: DataSource,
    private readonly auditLogService: AuditLogService,
    private readonly notificationService: NotificationService,
    private readonly promotionPricingService: PromotionPricingService,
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

    // Calculate renewal rate - count promotions that have been renewed at least once
    const expiredPromotions = promotions.filter((p) => p.status === PromotionStatus.EXPIRED);
    const renewedCount = promotions.filter((p) => (p.meta?.renewalCount || 0) > 0).length;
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
   * Get aggregate promotion stats (counts + impressions/clicks)
   */
  async getPromotionAggregateStats(startDate?: Date, endDate?: Date) {
    const baseQuery = this.promotionRepository.createQueryBuilder('promotion');

    if (startDate && endDate) {
      baseQuery.where('promotion.startAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate,
      });
    }

    const statusRows = await baseQuery.clone()
      .select('promotion.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('promotion.status')
      .getRawMany();

    const typeRows = await baseQuery.clone()
      .select('promotion.type', 'type')
      .addSelect('COUNT(*)', 'count')
      .groupBy('promotion.type')
      .getRawMany();

    const totalsRow = await baseQuery.clone()
      .select('COUNT(*)', 'total')
      .addSelect("COALESCE(SUM((promotion.meta->>'impressions')::int), 0)", 'impressions')
      .addSelect("COALESCE(SUM((promotion.meta->>'clicks')::int), 0)", 'clicks')
      .getRawOne();

    const statusCounts = statusRows.reduce((acc: Record<string, number>, row) => {
      acc[row.status] = Number(row.count) || 0;
      return acc;
    }, {});

    const typeCounts = typeRows.reduce((acc: Record<string, number>, row) => {
      acc[row.type] = Number(row.count) || 0;
      return acc;
    }, {});

    return {
      statusCounts,
      typeCounts,
      totalImpressions: Number(totalsRow?.impressions || 0),
      totalClicks: Number(totalsRow?.clicks || 0),
      totalPromotions: Number(totalsRow?.total || 0),
    };
  }

  /**
   * Get promotion pricing configuration from database
   */
  async getPromotionPricing() {
    const pricingList = await this.promotionPricingRepository.find({
      order: { displayOrder: 'ASC' },
    });

    return pricingList.map((p) => ({
      id: p.id,
      type: p.type,
      price: Number(p.price),
      durationDays: p.durationDays,
      nameAz: p.nameAz,
      nameRu: p.nameRu,
      nameEn: p.nameEn,
      descriptionAz: p.descriptionAz,
      descriptionRu: p.descriptionRu,
      descriptionEn: p.descriptionEn,
      displayOrder: p.displayOrder,
      badgeColor: p.badgeColor,
      isActive: p.isActive,
      discountPercent: p.discountPercent,
      minQuantityForDiscount: p.minQuantityForDiscount,
      updatedAt: p.updatedAt,
    }));
  }

  /**
   * Get pricing for a specific promotion type
   */
  async getPricingByType(type: PromotionType): Promise<PromotionPricing | null> {
    return this.promotionPricingRepository.findOne({
      where: { type },
    });
  }

  /**
   * Update pricing for a specific promotion type (persisted to database)
   */
  async updatePromotionPricing(
    type: PromotionType,
    pricing: Partial<PromotionPricingUpdate>,
    adminUserId?: string,
  ) {
    const existingPricing = await this.promotionPricingRepository.findOne({
      where: { type },
    });

    if (!existingPricing) {
      throw new NotFoundException(`Pricing for promotion type ${type} not found`);
    }

    // Store previous values for audit
    const previousValues = { ...existingPricing };

    // Update pricing fields
    if (pricing.price !== undefined) existingPricing.price = pricing.price;
    if (pricing.durationDays !== undefined) existingPricing.durationDays = pricing.durationDays;
    if (pricing.nameAz !== undefined) existingPricing.nameAz = pricing.nameAz;
    if (pricing.nameRu !== undefined) existingPricing.nameRu = pricing.nameRu;
    if (pricing.nameEn !== undefined) existingPricing.nameEn = pricing.nameEn;
    if (pricing.descriptionAz !== undefined) existingPricing.descriptionAz = pricing.descriptionAz;
    if (pricing.descriptionRu !== undefined) existingPricing.descriptionRu = pricing.descriptionRu;
    if (pricing.descriptionEn !== undefined) existingPricing.descriptionEn = pricing.descriptionEn;
    if (pricing.displayOrder !== undefined) existingPricing.displayOrder = pricing.displayOrder;
    if (pricing.badgeColor !== undefined) existingPricing.badgeColor = pricing.badgeColor;
    if (pricing.isActive !== undefined) existingPricing.isActive = pricing.isActive;
    if (pricing.discountPercent !== undefined) existingPricing.discountPercent = pricing.discountPercent;
    if (pricing.minQuantityForDiscount !== undefined) existingPricing.minQuantityForDiscount = pricing.minQuantityForDiscount;

    if (adminUserId) {
      existingPricing.updatedByAdminId = adminUserId;
    }

    await this.promotionPricingRepository.save(existingPricing);

    // Invalidate promotion pricing cache so public/listing flows use new values
    await this.promotionPricingService.invalidateCache();

    // Log audit trail
    if (adminUserId) {
      await this.auditLogService.log({
        module: AuditModuleEnum.PROMOTIONS,
        actorType: ActorType.ADMIN,
        actorId: adminUserId,
        action: AuditAction.UPDATED,
        actionDescription: `Updated promotion pricing for ${type}`,
        entityType: 'promotion_pricing',
        entityId: existingPricing.id,
        entityName: `${type} pricing`,
        changes: {
          before: {
            price: previousValues.price,
            durationDays: previousValues.durationDays,
          },
          after: {
            price: existingPricing.price,
            durationDays: existingPricing.durationDays,
          },
          fields: Object.keys(pricing),
        },
      });
    }

    return {
      id: existingPricing.id,
      type: existingPricing.type,
      price: Number(existingPricing.price),
      durationDays: existingPricing.durationDays,
      nameAz: existingPricing.nameAz,
      nameRu: existingPricing.nameRu,
      nameEn: existingPricing.nameEn,
      descriptionAz: existingPricing.descriptionAz,
      descriptionRu: existingPricing.descriptionRu,
      descriptionEn: existingPricing.descriptionEn,
      displayOrder: existingPricing.displayOrder,
      badgeColor: existingPricing.badgeColor,
      isActive: existingPricing.isActive,
      discountPercent: existingPricing.discountPercent,
      minQuantityForDiscount: existingPricing.minQuantityForDiscount,
      updatedAt: existingPricing.updatedAt,
    };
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

  /**
   * Refund a promotion (cancel and credit back to user's balance)
   * @param promotionId - The promotion to refund
   * @param refundType - 'full' for full refund, 'partial' for remaining days only
   * @param reason - Reason for the refund
   * @param adminUserId - Admin performing the refund
   */
  async refundPromotion(
    promotionId: string,
    refundType: 'full' | 'partial',
    reason: string,
    adminUserId: string,
  ) {
    if (!reason || reason.trim().length < 3) {
      throw new BadRequestException('Refund reason is required (min 3 characters)');
    }

    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing', 'listing.owner', 'listing.owner.agencyMemberships', 'listing.residentialComplex'],
    });

    if (!promotion) {
      throw new NotFoundException('Promotion not found');
    }

    if (promotion.status === PromotionStatus.INACTIVE) {
      throw new BadRequestException('This promotion has already been cancelled/refunded');
    }

    // Get pricing for this promotion type
    const pricing = await this.promotionPricingRepository.findOne({
      where: { type: promotion.type },
    });

    if (!pricing) {
      throw new BadRequestException('Promotion pricing not found');
    }

    // Calculate refund amount
    const originalPrice = Number(pricing.price);
    const totalDays = pricing.durationDays;

    let refundAmount: number;

    if (refundType === 'full') {
      refundAmount = originalPrice;
    } else {
      // Partial refund - calculate remaining days
      const now = new Date();
      const endDate = new Date(promotion.endAt);
      const startDate = new Date(promotion.startAt);

      if (now >= endDate) {
        throw new BadRequestException('Promotion has already ended, no partial refund available');
      }

      const totalDuration = endDate.getTime() - startDate.getTime();
      const remainingDuration = endDate.getTime() - now.getTime();
      const remainingRatio = remainingDuration / totalDuration;

      refundAmount = Math.round(originalPrice * remainingRatio * 100) / 100; // Round to 2 decimals
    }

    if (refundAmount <= 0) {
      throw new BadRequestException('Calculated refund amount is zero or negative');
    }

    // Determine entity for balance credit
    const owner = promotion.listing?.owner;

    if (!owner) {
      throw new BadRequestException('Listing owner not found');
    }

    return this.dataSource.transaction(async (manager) => {
      // 1. Create promotion refund record
      const promotionRefund = manager.create(PromotionRefund, {
        promotionId,
        adminUserId,
        amount: refundAmount,
        reason,
        status: 'completed',
        completedAt: new Date(),
      });
      await manager.save(promotionRefund);

      // 2. Update promotion status
      const previousStatus = promotion.status;
      promotion.status = PromotionStatus.INACTIVE;
      // Store refund info in meta (using any to allow additional fields)
      const currentMeta = promotion.meta || {};
      (promotion.meta as Record<string, unknown>) = {
        ...currentMeta,
        refundedAt: new Date().toISOString(),
        refundedBy: adminUserId,
        refundAmount,
        refundType,
        refundId: promotionRefund.id,
      };
      await manager.save(promotion);

      // 3. Credit service balance back to the correct entity
      // Resolve entity from listing relations (same logic as promotion payment)
      {
        let entityType: PackageType;
        let entityId: string;

        const listing = promotion.listing;
        if (listing?.residentialComplex) {
          entityType = PackageType.RESIDENTIAL_COMPLEX;
          entityId = listing.residentialComplex.id;
        } else if (listing?.ownerType === 'agent') {
          const activeMembership = owner.agencyMemberships?.find((m: any) => m.isActive);
          if (activeMembership) {
            entityType = PackageType.AGENCY;
            entityId = activeMembership.agencyId;
          } else {
            // Individual agent — no service balance, refund to personal account instead
            entityType = PackageType.INDIVIDUAL_AGENT;
            entityId = owner.id;
          }
        } else {
          // Fallback: owner-type listing — refund to personal account
          entityType = PackageType.INDIVIDUAL_AGENT;
          entityId = owner.id;
        }

        // For individual agents and owners: refund to personal account (no service balance)
        // For agency/complex: refund to the correct service balance
        if (entityType === PackageType.INDIVIDUAL_AGENT) {
          // Credit personal account directly
          const personalAccount = await manager.findOne(PersonalAccount, {
            where: { userId: owner.id },
            lock: { mode: 'pessimistic_write' },
          });

          const balanceBefore = personalAccount ? Number(personalAccount.balance) : 0;

          if (personalAccount) {
            personalAccount.balance = Number(personalAccount.balance) + refundAmount;
            personalAccount.lastUpdated = new Date();
            await manager.save(personalAccount);
          }

          // Create balance adjustment record
          const adjustment = manager.create(BalanceAdjustment, {
            userId: owner.id,
            entityType,
            entityId,
            balanceType: BalanceType.SERVICE,
            adjustmentType: AdjustmentType.REFUND,
            amount: refundAmount,
            balanceBefore,
            balanceAfter: personalAccount ? Number(personalAccount.balance) : refundAmount,
            reason: `Promotion refund: ${reason}`,
            referenceType: 'promotion_refund',
            referenceId: promotionRefund.id,
            adminId: adminUserId,
          });
          await manager.save(adjustment);
        } else {
          // Credit service balance for agency/complex
          let serviceBalance = await manager.findOne(ServiceBalance, {
            where: { userId: owner.id, entityType, entityId },
            lock: { mode: 'pessimistic_write' },
          });

          const balanceBefore = serviceBalance ? Number(serviceBalance.balance) : 0;

          if (!serviceBalance) {
            serviceBalance = manager.create(ServiceBalance, {
              userId: owner.id,
              entityType,
              entityId,
              balance: refundAmount,
              lastUpdated: new Date(),
            });
          } else {
            serviceBalance.balance = Number(serviceBalance.balance) + refundAmount;
            serviceBalance.lastUpdated = new Date();
          }

          await manager.save(serviceBalance);

          // Create balance adjustment record
          const adjustment = manager.create(BalanceAdjustment, {
            userId: owner.id,
            entityType,
            entityId,
            balanceType: BalanceType.SERVICE,
            adjustmentType: AdjustmentType.REFUND,
            amount: refundAmount,
            balanceBefore,
            balanceAfter: Number(serviceBalance.balance),
            reason: `Promotion refund: ${reason}`,
            referenceType: 'promotion_refund',
            referenceId: promotionRefund.id,
            adminId: adminUserId,
          });
          await manager.save(adjustment);
        }
      }

      // 5. Log audit trail
      await this.auditLogService.log({
        module: AuditModuleEnum.PROMOTIONS,
        actorType: ActorType.ADMIN,
        actorId: adminUserId,
        action: AuditAction.DELETED,
        actionDescription: `${refundType === 'full' ? 'Full' : 'Partial'} refund of ${refundAmount} AZN for ${promotion.type} promotion`,
        entityType: 'promotion',
        entityId: promotionId,
        entityName: `${promotion.type} promotion for listing ${promotion.listingId}`,
        changes: {
          before: { status: previousStatus },
          after: { status: PromotionStatus.INACTIVE, refundAmount },
          fields: ['status', 'refundAmount'],
        },
        metadata: {
          refundId: promotionRefund.id,
          refundType,
          refundAmount,
          reason,
          listingOwnerId: owner.id,
        },
      });

      return {
        success: true,
        refund: {
          id: promotionRefund.id,
          amount: refundAmount,
          refundType,
          reason,
          promotionType: promotion.type,
          listingId: promotion.listingId,
        },
        promotion: {
          id: promotion.id,
          status: promotion.status,
        },
      };
    });
  }

  /**
   * Get promotion refund history
   */
  async getPromotionRefunds(filters: {
    page?: number;
    limit?: number;
    promotionId?: string;
    adminUserId?: string;
    status?: string;
  }) {
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const skip = (page - 1) * limit;

    const queryBuilder = this.promotionRefundRepository
      .createQueryBuilder('refund')
      .leftJoinAndSelect('refund.promotion', 'promotion')
      .leftJoinAndSelect('promotion.listing', 'listing')
      .leftJoinAndSelect('refund.adminUser', 'admin');

    if (filters.promotionId) {
      queryBuilder.andWhere('refund.promotionId = :promotionId', { promotionId: filters.promotionId });
    }

    if (filters.adminUserId) {
      queryBuilder.andWhere('refund.adminUserId = :adminUserId', { adminUserId: filters.adminUserId });
    }

    if (filters.status) {
      queryBuilder.andWhere('refund.status = :status', { status: filters.status });
    }

    queryBuilder.orderBy('refund.createdAt', 'DESC').skip(skip).take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data: data.map((r) => ({
        id: r.id,
        promotionId: r.promotionId,
        amount: Number(r.amount),
        reason: r.reason,
        status: r.status,
        createdAt: r.createdAt,
        completedAt: r.completedAt,
        promotion: r.promotion ? {
          id: r.promotion.id,
          type: r.promotion.type,
          listingId: r.promotion.listingId,
          listing: r.promotion.listing ? {
            id: r.promotion.listing.id,
            title: r.promotion.listing.title,
          } : null,
        } : null,
        admin: r.adminUser ? {
          id: r.adminUser.id,
          name: r.adminUser.profileData?.firstName || r.adminUser.mobileNumber,
        } : null,
      })),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
