import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  Logger,
  Inject,
  forwardRef,
  Optional,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, MoreThan, LessThan, Between, IsNull, DataSource } from 'typeorm';
import { Promotion, Listing, PackageType, AgencyMember, Customer } from '@apartments/database';
import { PromotionType, PromotionStatus, ListingStatus } from '@apartments/shared';
import { NotificationService } from '../../notifications/notification.service';
import { UserPackageService } from '../../packages/user-package.service';
import { BalanceService } from '../../packages/balance.service';
import { PersonalAccountService } from '../../packages/personal-account.service';
import { PromotionPricingService } from '../../promotion-pricing/promotion-pricing.service';

import { getErrorMessage } from '../../common/types/errors.types';
@Injectable()
export class PromotionService {
  private readonly logger = new Logger(PromotionService.name);

  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(AgencyMember)
    private readonly agencyMemberRepository: Repository<AgencyMember>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly dataSource: DataSource,
    private readonly promotionPricingService: PromotionPricingService,
    @Inject(forwardRef(() => NotificationService))
    @Optional()
    private readonly notificationService?: NotificationService,
    @Inject(forwardRef(() => UserPackageService))
    @Optional()
    private readonly userPackageService?: UserPackageService,
    @Inject(forwardRef(() => BalanceService))
    @Optional()
    private readonly balanceService?: BalanceService,
    @Inject(forwardRef(() => PersonalAccountService))
    @Optional()
    private readonly personalAccountService?: PersonalAccountService,
  ) {}

  /**
   * Create a new promotion for a listing
   */
  async createPromotion(
    userId: string,
    listingId: string,
    type: PromotionType,
    paymentRef?: string,
  ): Promise<Promotion> {
    // Verify listing ownership
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new BadRequestException('Listing not found');
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only promote your own listings');
    }

    // Auto-republish expired listings when promoting
    if (listing.status === ListingStatus.EXPIRED) {
      const newExpiresAt = new Date();
      newExpiresAt.setDate(newExpiresAt.getDate() + 30); // 30-day default
      await this.listingRepository.update(listingId, {
        status: ListingStatus.PUBLISHED,
        publishedAt: new Date(),
        expiresAt: newExpiresAt,
      });
      this.logger.log(`Auto-republished expired listing ${listingId} during promotion`);
    } else if (listing.status !== ListingStatus.PUBLISHED) {
      throw new BadRequestException({
        message: 'Only published or expired listings can be promoted',
        messageAz: 'Yalnız dərc edilmiş və ya müddəti bitmiş elanlar promosiya edilə bilər',
      });
    }

    // Check if there's already an active promotion of this type
    const existingPromotion = await this.promotionRepository.findOne({
      where: {
        listingId,
        type,
        status: PromotionStatus.ACTIVE,
        endAt: MoreThan(new Date()),
      },
    });

    if (existingPromotion) {
      throw new BadRequestException({
        message: 'This listing already has an active promotion of this type',
        messageAz: 'Bu elanın artıq bu növ aktiv promosyonu var',
      });
    }

    // Calculate dates and price (from admin-configured DB, cached)
    const pricing = await this.promotionPricingService.getPricing(type);
    const startAt = new Date();
    const endAt = new Date();
    endAt.setDate(endAt.getDate() + pricing.durationDays);

    // Deduct from service balance only if NOT paid externally
    const { finalPrice, entityType, entityId } = await this.resolvePromotionPayment(
      userId,
      listingId,
      type,
    );
    if (!paymentRef && entityType && entityId && this.balanceService) {
      await this.balanceService.deductServiceBalance(userId, entityType, entityId, finalPrice);
    }

    // Create promotion
    const promotion = await this.promotionRepository.save({
      listingId,
      type,
      startAt,
      endAt,
      status: PromotionStatus.ACTIVE,
      paymentRef,
      meta: {
        budget: finalPrice,
        impressions: 0,
        clicks: 0,
      },
    });

    // Send promotion purchased email notification
    if (this.notificationService) {
      try {
        const owner = await this.customerRepository.findOne({ where: { id: userId } });
        if (owner?.profileData?.email) {
          await this.notificationService.sendPromotionPurchasedNotification(
            owner.profileData.email,
            listing.title || 'Elan',
            pricing.nameAz || type,
            finalPrice,
            startAt,
            endAt,
          );
        }
      } catch (error: unknown) {
        this.logger.warn(`Failed to send promotion purchased email: ${getErrorMessage(error)}`);
      }
    }

    return promotion;
  }

  /**
   * Resolve payment details: entity context + discounted price
   */
  private async resolvePromotionPayment(
    userId: string,
    listingId: string,
    type: PromotionType,
  ): Promise<{ finalPrice: number; entityType: PackageType | null; entityId: string | null }> {
    const pricing = await this.promotionPricingService.getPricing(type);
    const basePrice = pricing.price;

    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
      relations: ['residentialComplex'],
    });

    let entityType: PackageType | null = null;
    let entityId: string | null = null;

    if (listing?.residentialComplex) {
      entityType = PackageType.RESIDENTIAL_COMPLEX;
      entityId = listing.residentialComplex.id;
    } else if (listing?.ownerType === 'agent') {
      const member = await this.agencyMemberRepository.findOne({
        where: { customerId: userId, isActive: true },
      });
      if (member) {
        entityType = PackageType.AGENCY;
        entityId = member.agencyId;
      } else {
        // Individual agent (fərdi agent) — not part of any agency
        entityType = PackageType.INDIVIDUAL_AGENT;
        entityId = userId;
      }
    }

    let discount = 0;
    if (entityType && entityId && this.userPackageService) {
      try {
        discount = await this.userPackageService.getPackageDiscount(userId, entityType, entityId);
      } catch {
        discount = 0;
      }
    }

    const finalPrice = Math.round(basePrice * (1 - discount / 100) * 100) / 100;
    return { finalPrice, entityType, entityId };
  }

  /**
   * Try to promote using service balance. Returns promotion if successful, null if insufficient balance.
   */
  async tryPromoteWithServiceBalance(
    userId: string,
    listingId: string,
    type: PromotionType,
  ): Promise<Promotion | null> {
    const { finalPrice, entityType, entityId } = await this.resolvePromotionPayment(
      userId,
      listingId,
      type,
    );

    if (!entityType || !entityId || !this.balanceService) {
      return null; // No package context, can't use service balance
    }

    // Check if service balance is sufficient
    const balance = await this.balanceService.getServiceBalance(userId, entityType, entityId);
    if (!balance || Number(balance.balance) < finalPrice) {
      return null; // Insufficient service balance
    }

    // Has enough balance — create promotion (which deducts from service balance)
    return this.createPromotion(userId, listingId, type);
  }

  /**
   * Try to promote using personal account balance. Throws if insufficient balance.
   */
  async tryPromoteWithPersonalBalance(
    userId: string,
    listingId: string,
    type: PromotionType,
  ): Promise<Promotion | null> {
    if (!this.personalAccountService) {
      return null;
    }

    const pricing = await this.promotionPricingService.getPricing(type);

    const { finalPrice } = await this.calculatePromotionPrice(userId, listingId, type);
    const account = await this.personalAccountService.getOrCreateAccount(userId);
    if (Number(account.balance) < finalPrice) {
      throw new BadRequestException('Şəxsi hesab balansı kifayət etmir');
    }

    const transaction = await this.personalAccountService.deduct(
      userId,
      finalPrice,
      `Promosyon ödənişi: ${pricing.nameAz}`,
      'listing',
      listingId,
    );

    return this.createPromotion(userId, listingId, type, transaction.id);
  }

  /**
   * Get active promotions for a listing
   */
  async getActivePromotions(listingId: string): Promise<Promotion[]> {
    const now = new Date();

    return this.promotionRepository.find({
      where: {
        listingId,
        status: PromotionStatus.ACTIVE,
        startAt: LessThan(now),
        endAt: MoreThan(now),
      },
      order: { startAt: 'DESC' },
    });
  }

  /**
   * Get all promotions for a listing
   */
  async getPromotions(listingId: string): Promise<Promotion[]> {
    return this.promotionRepository.find({
      where: { listingId },
      order: { startAt: 'DESC' },
    });
  }

  /**
   * Deactivate a promotion
   */
  async deactivatePromotion(userId: string, promotionId: string): Promise<void> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new BadRequestException('Promotion not found');
    }

    // Verify ownership
    if (promotion.listing && promotion.listing.ownerId !== userId) {
      throw new ForbiddenException('You can only deactivate your own promotions');
    }

    await this.promotionRepository.update(promotionId, {
      status: PromotionStatus.INACTIVE,
    });
  }

  /**
   * Create a scheduled promotion for a listing
   * The promotion will automatically activate at the scheduled time
   */
  async createScheduledPromotion(
    userId: string,
    listingId: string,
    type: PromotionType,
    scheduledStartDate: Date,
    paymentMethod?: 'service_balance' | 'personal_balance',
  ): Promise<Promotion> {
    const logger = new Logger('PromotionService');

    // Validate scheduled date is in the future
    const now = new Date();
    if (scheduledStartDate <= now) {
      throw new BadRequestException({
        message: 'Scheduled date must be in the future',
        messageAz: 'Planlaşdırılmış tarix gələcəkdə olmalıdır',
      });
    }

    // Verify listing ownership
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new BadRequestException('Listing not found');
    }

    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only promote your own listings');
    }

    // Check for conflicting scheduled or active promotion
    const existingPromotion = await this.promotionRepository.findOne({
      where: [
        {
          listingId,
          type,
          status: PromotionStatus.ACTIVE,
          endAt: MoreThan(scheduledStartDate),
        },
        {
          listingId,
          type,
          status: PromotionStatus.SCHEDULED,
        },
      ],
    });

    if (existingPromotion) {
      if (existingPromotion.status === PromotionStatus.SCHEDULED) {
        throw new BadRequestException({
          message: 'This listing already has a scheduled promotion of this type',
          messageAz: 'Bu elanın artıq bu növ planlaşdırılmış promosiyası var',
        });
      } else {
        throw new BadRequestException({
          message: 'This listing has an active promotion that conflicts with the scheduled date',
          messageAz: 'Bu elanın planlaşdırılmış tarixlə konflikti olan aktiv promosiyası var',
        });
      }
    }

    // Calculate dates and price (from admin-configured DB, cached)
    const pricing = await this.promotionPricingService.getPricing(type);
    const endAt = new Date(scheduledStartDate);
    endAt.setDate(endAt.getDate() + pricing.durationDays);

    // Resolve payment details and deduct + create promotion atomically
    const { finalPrice, entityType, entityId } = await this.resolvePromotionPayment(
      userId,
      listingId,
      type,
    );

    // Wrap payment deduction + promotion creation in a single transaction
    // to prevent money loss if promotion save fails after deduction
    const promotion = await this.dataSource.transaction(async (manager) => {
      let paymentRef: string | undefined;

      if (paymentMethod === 'personal_balance') {
        if (!this.personalAccountService) {
          throw new BadRequestException('Personal account service not available');
        }
        const transaction = await this.personalAccountService.deduct(
          userId,
          finalPrice,
          `Promosiya planlaşdırıldı: ${pricing.nameAz}`,
          'listing',
          listingId,
        );
        paymentRef = transaction.id;
      } else {
        // Default to service balance if available
        if (!entityType || !entityId || !this.balanceService) {
          throw new BadRequestException({
            message: 'Service balance not available. Use personal balance.',
            messageAz: 'Xidmət balansı mövcud deyil. Şəxsi hesabdan istifadə edin.',
          });
        }
        await this.balanceService.deductServiceBalance(userId, entityType, entityId, finalPrice);
      }

      // Create scheduled promotion within same transaction
      return manager.save(Promotion, {
        listingId,
        type,
        startAt: scheduledStartDate,
        endAt,
        status: PromotionStatus.SCHEDULED,
        paymentRef,
        meta: {
          budget: finalPrice,
          impressions: 0,
          clicks: 0,
          scheduledAt: now.toISOString(),
        },
      } as import('typeorm').DeepPartial<Promotion>);
    });

    logger.log(
      `Scheduled promotion ${promotion.id} for listing ${listingId} to start at ${scheduledStartDate}`,
    );

    return promotion;
  }

  /**
   * Create a scheduled promotion after external payment succeeds (no balance deduction).
   */
  async createScheduledPromotionFromPayment(
    userId: string,
    listingId: string,
    type: PromotionType,
    scheduledStartDate: Date,
    paymentRef: string,
  ): Promise<Promotion> {
    const logger = new Logger('PromotionService');

    // Validate scheduled date is in the future
    const now = new Date();
    if (scheduledStartDate <= now) {
      throw new BadRequestException({
        message: 'Scheduled date must be in the future',
        messageAz: 'Planlaşdırılmış tarix gələcəkdə olmalıdır',
      });
    }

    const listing = await this.listingRepository.findOne({ where: { id: listingId } });
    if (!listing) {
      throw new BadRequestException('Listing not found');
    }
    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only promote your own listings');
    }

    const existingPromotion = await this.promotionRepository.findOne({
      where: [
        {
          listingId,
          type,
          status: PromotionStatus.ACTIVE,
          endAt: MoreThan(scheduledStartDate),
        },
        {
          listingId,
          type,
          status: PromotionStatus.SCHEDULED,
        },
      ],
    });

    if (existingPromotion) {
      if (existingPromotion.status === PromotionStatus.SCHEDULED) {
        throw new BadRequestException({
          message: 'This listing already has a scheduled promotion of this type',
          messageAz: 'Bu elanın artıq bu növ planlaşdırılmış promosiyası var',
        });
      }
      throw new BadRequestException({
        message: 'This listing has an active promotion that conflicts with the scheduled date',
        messageAz: 'Bu elanın planlaşdırılmış tarixlə konflikti olan aktiv promosiyası var',
      });
    }

    const pricing = await this.promotionPricingService.getPricing(type);
    const endAt = new Date(scheduledStartDate);
    endAt.setDate(endAt.getDate() + pricing.durationDays);

    const { finalPrice } = await this.calculatePromotionPrice(userId, listingId, type);

    const promotion = await this.promotionRepository.save({
      listingId,
      type,
      startAt: scheduledStartDate,
      endAt,
      status: PromotionStatus.SCHEDULED,
      paymentRef,
      meta: {
        budget: finalPrice,
        impressions: 0,
        clicks: 0,
        scheduledAt: now.toISOString(),
      },
    });

    logger.log(
      `Scheduled promotion ${promotion.id} (paid) for listing ${listingId} to start at ${scheduledStartDate}`,
    );
    return promotion;
  }

  /**
   * Get user's scheduled promotions
   */
  async getScheduledPromotions(userId: string): Promise<Promotion[]> {
    const listings = await this.listingRepository.find({
      where: { ownerId: userId },
      select: ['id'],
    });

    if (listings.length === 0) return [];

    const listingIds = listings.map((l) => l.id);

    return this.promotionRepository
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.listing', 'listing')
      .where('promotion.listingId IN (:...listingIds)', { listingIds })
      .andWhere('promotion.status = :status', { status: PromotionStatus.SCHEDULED })
      .orderBy('promotion.startAt', 'ASC')
      .getMany();
  }

  /**
   * Cancel a scheduled promotion (refunds payment)
   */
  async cancelScheduledPromotion(userId: string, promotionId: string): Promise<void> {
    const logger = new Logger('PromotionService');

    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new BadRequestException('Promotion not found');
    }

    if (promotion.listing?.ownerId !== userId) {
      throw new ForbiddenException('You can only cancel your own promotions');
    }

    if (promotion.status !== PromotionStatus.SCHEDULED) {
      throw new BadRequestException({
        message: 'Only scheduled promotions can be cancelled',
        messageAz: 'Yalnız planlaşdırılmış promosiyalar ləğv edilə bilər',
      });
    }

    // Refund to service balance if it was deducted
    if (promotion.meta?.budget && !promotion.paymentRef && this.balanceService) {
      const { entityType, entityId } = await this.resolvePromotionPayment(
        userId,
        promotion.listingId,
        promotion.type,
      );
      if (entityType && entityId) {
        await this.balanceService.addServiceBalance(
          userId,
          entityType,
          entityId,
          promotion.meta.budget,
        );
        logger.log(
          `Refunded ${promotion.meta.budget} AZN for cancelled scheduled promotion ${promotionId}`,
        );
      }
    }

    // Mark as inactive (cancelled)
    await this.promotionRepository.update(promotionId, {
      status: PromotionStatus.INACTIVE,
      meta: {
        ...promotion.meta,
        cancelledAt: new Date().toISOString(),
        cancelledBy: userId,
      },
    });

    logger.log(`Cancelled scheduled promotion ${promotionId}`);
  }

  /**
   * Cron job - activate scheduled promotions that are due
   * Runs every minute to ensure promotions start on time
   */
  @Cron('* * * * *') // Every minute
  async activateScheduledPromotions(): Promise<void> {
    const logger = new Logger('PromotionService');
    const now = new Date();

    try {
      const duePromotions = await this.promotionRepository.find({
        where: {
          status: PromotionStatus.SCHEDULED,
          startAt: LessThan(now),
        },
        relations: ['listing'],
      });

      if (duePromotions.length > 0) {
        logger.log(`Found ${duePromotions.length} scheduled promotions due for activation`);

        for (const promotion of duePromotions) {
          await this.promotionRepository.update(promotion.id, {
            status: PromotionStatus.ACTIVE,
            meta: {
              ...promotion.meta,
              activatedAt: now.toISOString(),
            },
          });

          logger.log(
            `Activated scheduled promotion ${promotion.id} for listing ${promotion.listingId}`,
          );
        }

        logger.log(`Successfully activated ${duePromotions.length} scheduled promotions`);
      }
    } catch (error) {
      logger.error('Error activating scheduled promotions:', error);
    }
  }

  /**
   * Cron job - expire promotions that have ended
   * Runs every 5 minutes to ensure expired promotions are removed quickly
   * This prevents users from seeing expired promotions for up to 59 minutes
   */
  @Cron('*/5 * * * *') // Every 5 minutes
  async expirePromotions(): Promise<void> {
    const logger = new Logger('PromotionService');
    const now = new Date();

    try {
      const expiredPromotions = await this.promotionRepository.find({
        where: {
          status: PromotionStatus.ACTIVE,
          endAt: LessThan(now),
        },
        relations: ['listing', 'listing.owner'],
      });

      if (expiredPromotions.length > 0) {
        logger.log(`Found ${expiredPromotions.length} expired promotions, updating status...`);

        for (const promotion of expiredPromotions) {
          await this.promotionRepository.update(promotion.id, {
            status: PromotionStatus.EXPIRED,
          });

          // Send expiry notification if listing and owner exist
          if (promotion.listing && promotion.listing.owner && this.notificationService) {
            try {
              const pricingConfig = await this.promotionPricingService.getPricing(
                promotion.type as PromotionType,
              );
              await this.notificationService.sendPromotionExpiredNotification(
                promotion.listingId,
                pricingConfig.nameAz || promotion.type,
              );
            } catch (notifError) {
              logger.warn(
                `Failed to send expiry notification for promotion ${promotion.id}:`,
                notifError,
              );
            }
          }
        }

        logger.log(`Successfully expired ${expiredPromotions.length} promotions`);
      } else {
        logger.debug('No expired promotions found');
      }
    } catch (error) {
      logger.error('Error expiring promotions:', error);
    }
  }

  /**
   * Cron job - send expiry notifications 2 days before promotion ends
   * Runs daily at 9:00 AM to notify users about upcoming expirations
   */
  @Cron('0 9 * * *') // Daily at 9:00 AM
  async sendExpiryNotifications(): Promise<void> {
    const logger = new Logger('PromotionService');
    const now = new Date();
    const twoDaysFromNow = new Date();
    twoDaysFromNow.setDate(twoDaysFromNow.getDate() + 2);

    try {
      // Find promotions expiring in 2 days
      const expiringPromotions = await this.promotionRepository.find({
        where: {
          status: PromotionStatus.ACTIVE,
          endAt: Between(now, twoDaysFromNow),
        },
        relations: ['listing', 'listing.owner'],
      });

      if (expiringPromotions.length > 0) {
        logger.log(
          `Found ${expiringPromotions.length} promotions expiring in 2 days, sending notifications...`,
        );

        for (const promotion of expiringPromotions) {
          if (promotion.listing && promotion.listing.owner) {
            try {
              // Check if notification already sent (using meta field)
              const meta = promotion.meta || {};
              const lastNotificationSent = meta.lastExpiryNotificationSent;
              const today = new Date().toISOString().split('T')[0];

              // Only send if not sent today
              if (lastNotificationSent !== today) {
                const daysRemaining = Math.ceil(
                  (promotion.endAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24),
                );

                // Send email notification
                const email = promotion.listing.owner.profileData?.email;
                if (email && this.notificationService) {
                  const pricingNameAz = (
                    await this.promotionPricingService.getPricing(promotion.type as PromotionType)
                  ).nameAz;
                  await this.notificationService.sendEmail({
                    to: email,
                    subject: `Premium xidmətin müddəti bitir - ${daysRemaining} gün qalıb`,
                    body: `Hörmətli istifadəçi,

Elanınız "${promotion.listing.title}" üçün "${pricingNameAz}" premium xidmətin müddəti ${daysRemaining} gün sonra bitir.

Elan nömrəsi: ${promotion.listing.id}
Premium xidmət: ${pricingNameAz}
Bitmə tarixi: ${promotion.endAt.toLocaleDateString('az-AZ')}

Premium xidməti yeniləmək üçün:
${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet

Təşəkkürlər!`,
                    html: `
                      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #f59e0b;">Premium xidmətin müddəti bitir ⏰</h2>
                        <p>Hörmətli istifadəçi,</p>
                        <p>Elanınız "<strong>${promotion.listing.title}</strong>" üçün "<strong>${pricingNameAz}</strong>" premium xidmətin müddəti <strong>${daysRemaining} gün</strong> sonra bitir.</p>
                        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
                          <p><strong>Elan nömrəsi:</strong> ${promotion.listing.id}</p>
                          <p><strong>Premium xidmət:</strong> ${pricingNameAz}</p>
                          <p><strong>Bitmə tarixi:</strong> ${promotion.endAt.toLocaleDateString('az-AZ')}</p>
                        </div>
                        <a href="${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet"
                           style="display: inline-block; background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
                          Premium xidməti yenilə
                        </a>
                        <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
                      </div>
                    `,
                  });
                }

                // Send SMS notification if mobile number available
                // Note: SMS sending requires OtpService which may not be available
                // For now, email notification is primary method
                // SMS can be added later if needed via separate service

                // Update meta to track notification sent
                await this.promotionRepository.update(promotion.id, {
                  meta: {
                    ...meta,
                    lastExpiryNotificationSent: today,
                  },
                });

                logger.log(`Sent expiry notification for promotion ${promotion.id}`);
              }
            } catch (notifError) {
              logger.warn(
                `Failed to send expiry notification for promotion ${promotion.id}:`,
                notifError,
              );
            }
          }
        }

        logger.log(`Successfully sent ${expiringPromotions.length} expiry notifications`);
      } else {
        logger.debug('No promotions expiring in 2 days');
      }
    } catch (error) {
      logger.error('Error sending expiry notifications:', error);
    }
  }

  /**
   * Toggle auto-renewal for a promotion
   */
  async toggleAutoRenewal(
    userId: string,
    promotionId: string,
    autoRenew: boolean,
  ): Promise<Promotion> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new BadRequestException('Promosiya tapılmadı');
    }

    if (promotion.listing?.ownerId !== userId) {
      throw new ForbiddenException('Yalnız öz promosiyalarınızı idarə edə bilərsiniz');
    }

    if (promotion.status !== PromotionStatus.ACTIVE) {
      throw new BadRequestException(
        'Yalnız aktiv promosiyalar üçün avtomatik yeniləmə tənzimlənə bilər',
      );
    }

    promotion.autoRenew = autoRenew;
    if (autoRenew) {
      promotion.autoRenewFailedAt = undefined;
    }

    await this.promotionRepository.save(promotion);

    this.logger.log(
      `Auto-renewal ${autoRenew ? 'enabled' : 'disabled'} for promotion ${promotionId}`,
    );

    return promotion;
  }

  /**
   * Cron job - auto-renew promotions that have expired with autoRenew enabled
   * Runs every 5 minutes after the expire job
   */
  @Cron('*/5 * * * *') // Every 5 minutes
  async autoRenewPromotions(): Promise<void> {
    const now = new Date();
    // Use 1-hour window instead of 5 minutes to catch promotions missed due to cron delays
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    try {
      // Find promotions that expired with auto-renew enabled and haven't already failed
      const expiredPromotions = await this.promotionRepository.find({
        where: {
          status: PromotionStatus.EXPIRED,
          autoRenew: true,
          endAt: Between(oneHourAgo, now),
          autoRenewFailedAt: IsNull(), // Only try promotions that haven't already failed
        },
        relations: ['listing', 'listing.owner'],
      });

      if (expiredPromotions.length === 0) {
        return;
      }

      this.logger.log(`Found ${expiredPromotions.length} promotions for auto-renewal`);

      for (const promotion of expiredPromotions) {
        if (!promotion.listing || !promotion.listing.owner) {
          continue;
        }

        const userId = promotion.listing.ownerId;

        try {
          // Try to renew using service balance first, then personal balance
          let newPromotion: Promotion | null = null;

          // Try service balance first
          newPromotion = await this.tryPromoteWithServiceBalance(
            userId,
            promotion.listingId,
            promotion.type,
          );

          // If service balance failed, try personal balance
          if (!newPromotion && this.personalAccountService) {
            try {
              newPromotion = await this.tryPromoteWithPersonalBalance(
                userId,
                promotion.listingId,
                promotion.type,
              );
            } catch (error: unknown) {
              // Personal balance also insufficient
              this.logger.warn(
                `Auto-renewal failed for promotion ${promotion.id}: ${getErrorMessage(error)}`,
              );
            }
          }

          if (newPromotion) {
            // Success - carry over auto-renew setting
            newPromotion.autoRenew = true;
            newPromotion.meta = {
              ...newPromotion.meta,
              renewedAt: now.toISOString(),
              renewalCount: (promotion.meta?.renewalCount || 0) + 1,
            };
            await this.promotionRepository.save(newPromotion);

            this.logger.log(`Auto-renewed promotion ${promotion.id} -> ${newPromotion.id}`);

            // Send success notification
            if (this.notificationService) {
              const email = promotion.listing.owner.profileData?.email;
              if (email) {
                const pricingNameAz = (
                  await this.promotionPricingService.getPricing(promotion.type as PromotionType)
                ).nameAz;
                await this.notificationService.sendEmail({
                  to: email,
                  subject: 'Premium xidmətiniz avtomatik yeniləndi',
                  body: `Hörmətli istifadəçi,

Elanınız "${promotion.listing.title}" üçün "${pricingNameAz}" premium xidməti avtomatik olaraq yeniləndi.

Elan nömrəsi: ${promotion.listing.id}
Premium xidmət: ${pricingNameAz}
Yeni bitmə tarixi: ${newPromotion.endAt.toLocaleDateString('az-AZ')}

Təşəkkürlər!`,
                  html: `
                    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                      <h2 style="color: #16a34a;">Premium xidmətiniz avtomatik yeniləndi ✅</h2>
                      <p>Hörmətli istifadəçi,</p>
                      <p>Elanınız "<strong>${promotion.listing.title}</strong>" üçün "<strong>${pricingNameAz}</strong>" premium xidməti avtomatik olaraq yeniləndi.</p>
                      <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
                        <p><strong>Elan nömrəsi:</strong> ${promotion.listing.id}</p>
                        <p><strong>Premium xidmət:</strong> ${pricingNameAz}</p>
                        <p><strong>Yeni bitmə tarixi:</strong> ${newPromotion.endAt.toLocaleDateString('az-AZ')}</p>
                      </div>
                      <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
                    </div>
                  `,
                });
              }
            }
          } else {
            throw new Error('Balans kifayət etmir');
          }
        } catch (error: unknown) {
          // Mark auto-renewal as failed
          promotion.autoRenewFailedAt = now;
          await this.promotionRepository.save(promotion);

          this.logger.warn(
            `Auto-renewal failed for promotion ${promotion.id}: ${getErrorMessage(error)}`,
          );

          // Send failure notification
          if (this.notificationService) {
            const email = promotion.listing.owner.profileData?.email;
            if (email) {
              const pricingNameAz = (
                await this.promotionPricingService.getPricing(promotion.type as PromotionType)
              ).nameAz;
              await this.notificationService.sendEmail({
                to: email,
                subject: 'Premium xidmət avtomatik yenilənə bilmədi',
                body: `Hörmətli istifadəçi,

Elanınız "${promotion.listing.title}" üçün "${pricingNameAz}" premium xidməti avtomatik yenilənə bilmədi.

Səbəb: ${getErrorMessage(error)}

Zəhmət olmasa balansınızı artırın və əl ilə yeniləyin.

Balansı artırmaq: ${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet

Təşəkkürlər!`,
                html: `
                  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                    <h2 style="color: #dc2626;">Premium xidmət avtomatik yenilənə bilmədi ❌</h2>
                    <p>Hörmətli istifadəçi,</p>
                    <p>Elanınız "<strong>${promotion.listing.title}</strong>" üçün "<strong>${pricingNameAz}</strong>" premium xidməti avtomatik yenilənə bilmədi.</p>
                    <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
                      <p><strong>Səbəb:</strong> ${getErrorMessage(error)}</p>
                    </div>
                    <p>Zəhmət olmasa balansınızı artırın və əl ilə yeniləyin.</p>
                    <a href="${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet"
                       style="display: inline-block; background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
                      Balansı artır
                    </a>
                    <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
                  </div>
                `,
              });
            }
          }
        }
      }

      this.logger.log(`Processed ${expiredPromotions.length} auto-renewal attempts`);
    } catch (error) {
      this.logger.error('Error in auto-renewal job:', error);
    }
  }

  /**
   * Get promotion pricing (from admin-configured DB, cached)
   */
  async getPromotionPricing(type: PromotionType) {
    return this.promotionPricingService.getPricing(type);
  }

  /**
   * Calculate promotion price with package discount
   */
  async calculatePromotionPrice(
    userId: string,
    listingId: string,
    promotionType: PromotionType,
  ): Promise<{ basePrice: number; discount: number; finalPrice: number }> {
    const pricing = await this.promotionPricingService.getPricing(promotionType);
    const basePrice = pricing.price;

    // Get listing to find entity type and ID
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
      relations: ['residentialComplex'],
    });

    if (!listing) {
      return { basePrice, discount: 0, finalPrice: basePrice };
    }

    // Determine entity type and ID
    let entityType: PackageType | null = null;
    let entityId: string | null = null;

    if (listing.residentialComplex) {
      entityType = PackageType.RESIDENTIAL_COMPLEX;
      entityId = listing.residentialComplex.id;
    } else if (listing.ownerType === 'agent') {
      const member = await this.agencyMemberRepository.findOne({
        where: { customerId: userId, isActive: true },
      });
      if (member) {
        entityType = PackageType.AGENCY;
        entityId = member.agencyId;
      } else {
        // Individual agent (fərdi agent) — not part of any agency
        entityType = PackageType.INDIVIDUAL_AGENT;
        entityId = userId;
      }
    }

    // Get package discount if available
    let discount = 0;
    if (entityType && entityId) {
      try {
        if (this.userPackageService) {
          discount = await this.userPackageService.getPackageDiscount(userId, entityType, entityId);
        }
      } catch (error) {
        // Service not available or no active package, use base price
        discount = 0;
      }
    }

    const finalPrice = basePrice * (1 - discount / 100);

    return {
      basePrice,
      discount,
      finalPrice: Math.round(finalPrice * 100) / 100, // Round to 2 decimals
    };
  }

  /**
   * Get all promotion pricing (from admin-configured DB, cached)
   */
  async getAllPromotionPricing() {
    return this.promotionPricingService.getAllPricing();
  }

  /**
   * Increment promotion impressions (atomic update to prevent race conditions)
   */
  async incrementImpressions(promotionId: string): Promise<void> {
    await this.promotionRepository
      .createQueryBuilder()
      .update()
      .set({
        meta: () =>
          `jsonb_set(COALESCE(meta, '{}'), '{impressions}', (COALESCE((meta->>'impressions')::int, 0) + 1)::text::jsonb)`,
      })
      .where('id = :id', { id: promotionId })
      .execute();
  }

  /**
   * Increment promotion clicks (atomic update to prevent race conditions)
   */
  async incrementClicks(promotionId: string): Promise<void> {
    await this.promotionRepository
      .createQueryBuilder()
      .update()
      .set({
        meta: () =>
          `jsonb_set(COALESCE(meta, '{}'), '{clicks}', (COALESCE((meta->>'clicks')::int, 0) + 1)::text::jsonb)`,
      })
      .where('id = :id', { id: promotionId })
      .execute();
  }

  /**
   * Get user's total promotion spending
   */
  async getUserPromotionSpending(userId: string): Promise<number> {
    const listings = await this.listingRepository.find({
      where: { ownerId: userId },
      select: ['id'],
    });

    const listingIds = listings.map((l) => l.id);

    if (listingIds.length === 0) {
      return 0;
    }

    const promotions = await this.promotionRepository
      .createQueryBuilder('promotion')
      .where('promotion.listing_id IN (:...listingIds)', { listingIds })
      .andWhere('promotion.status != :status', { status: PromotionStatus.EXPIRED })
      .getMany();

    return promotions.reduce((total, promo) => total + (promo.meta?.budget || 0), 0);
  }

  /**
   * Check if listing has any active promotion
   */
  async hasActivePromotion(listingId: string): Promise<boolean> {
    const now = new Date();

    const count = await this.promotionRepository.count({
      where: {
        listingId,
        status: PromotionStatus.ACTIVE,
        startAt: LessThan(now),
        endAt: MoreThan(now),
      },
    });

    return count > 0;
  }

  /**
   * Get promoted listings (for homepage, search results, etc.)
   */
  async getPromotedListings(type: PromotionType, limit: number = 10): Promise<string[]> {
    const now = new Date();

    const promotions = await this.promotionRepository.find({
      where: {
        type,
        status: PromotionStatus.ACTIVE,
        startAt: LessThan(now),
        endAt: MoreThan(now),
      },
      order: { startAt: 'DESC' },
      take: limit,
    });

    return promotions.map((p) => p.listingId);
  }

  /**
   * Get all promotions for a user (across all their listings)
   */
  async getUserPromotions(userId: string, status?: PromotionStatus): Promise<Promotion[]> {
    const listings = await this.listingRepository.find({
      where: { ownerId: userId },
      select: ['id'],
    });

    if (listings.length === 0) return [];

    const listingIds = listings.map((l) => l.id);

    const qb = this.promotionRepository
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.listing', 'listing')
      .where('promotion.listingId IN (:...listingIds)', { listingIds });

    if (status) {
      qb.andWhere('promotion.status = :status', { status });
    }

    qb.orderBy('promotion.startAt', 'DESC');

    return qb.getMany();
  }

  /**
   * Renew a promotion (create a new one of the same type for the same listing)
   */
  async renewPromotion(userId: string, listingId: string, type: PromotionType): Promise<Promotion> {
    return this.createPromotion(userId, listingId, type);
  }

  /**
   * Purchase promotions for multiple listings at once (bulk purchase)
   * Uses service balance first, then personal account balance
   */
  async bulkPurchasePromotions(
    userId: string,
    items: Array<{ listingId: string; type: PromotionType }>,
    paymentSource: 'service_balance' | 'personal_balance',
  ): Promise<{
    successful: Promotion[];
    failed: Array<{ listingId: string; type: PromotionType; error: string }>;
  }> {
    const logger = new Logger('PromotionService');
    const successful: Promotion[] = [];
    const failed: Array<{ listingId: string; type: PromotionType; error: string }> = [];

    // Validate all listings belong to user first
    for (const item of items) {
      const listing = await this.listingRepository.findOne({
        where: { id: item.listingId },
      });

      if (!listing) {
        failed.push({ ...item, error: 'Elan tapılmadı' });
        continue;
      }

      if (listing.ownerId !== userId) {
        failed.push({ ...item, error: 'Yalnız öz elanlarınızı promosiya edə bilərsiniz' });
        continue;
      }

      // Check for existing active promotion
      const existingPromotion = await this.promotionRepository.findOne({
        where: {
          listingId: item.listingId,
          type: item.type,
          status: PromotionStatus.ACTIVE,
          endAt: MoreThan(new Date()),
        },
      });

      if (existingPromotion) {
        failed.push({ ...item, error: 'Bu elanın artıq bu növ aktiv promosyonu var' });
        continue;
      }

      // Try to purchase
      try {
        let promotion: Promotion | null = null;

        if (paymentSource === 'service_balance') {
          promotion = await this.tryPromoteWithServiceBalance(userId, item.listingId, item.type);
          if (!promotion) {
            failed.push({ ...item, error: 'Xidmət balansı kifayət etmir' });
            continue;
          }
        } else {
          promotion = await this.tryPromoteWithPersonalBalance(userId, item.listingId, item.type);
          if (!promotion) {
            failed.push({ ...item, error: 'Şəxsi hesab balansı kifayət etmir' });
            continue;
          }
        }

        successful.push(promotion);
        logger.log(`Bulk promotion created for listing ${item.listingId}, type ${item.type}`);
      } catch (error: unknown) {
        failed.push({ ...item, error: getErrorMessage(error) || 'Xəta baş verdi' });
      }
    }

    return { successful, failed };
  }

  /**
   * Get promotion analytics for a user
   * Returns aggregated stats for all user's promotions
   */
  async getUserPromotionAnalytics(userId: string): Promise<{
    totalPromotions: number;
    activePromotions: number;
    expiredPromotions: number;
    totalSpent: number;
    totalImpressions: number;
    totalClicks: number;
    averageCTR: number;
    byType: Record<string, { count: number; impressions: number; clicks: number; spent: number }>;
    recentPerformance: Array<{ date: string; impressions: number; clicks: number }>;
  }> {
    const listings = await this.listingRepository.find({
      where: { ownerId: userId },
      select: ['id'],
    });

    if (listings.length === 0) {
      return {
        totalPromotions: 0,
        activePromotions: 0,
        expiredPromotions: 0,
        totalSpent: 0,
        totalImpressions: 0,
        totalClicks: 0,
        averageCTR: 0,
        byType: {},
        recentPerformance: [],
      };
    }

    const listingIds = listings.map((l) => l.id);
    const now = new Date();

    const promotions = await this.promotionRepository
      .createQueryBuilder('promotion')
      .where('promotion.listingId IN (:...listingIds)', { listingIds })
      .getMany();

    let totalImpressions = 0;
    let totalClicks = 0;
    let totalSpent = 0;
    let activeCount = 0;
    let expiredCount = 0;

    const byType: Record<
      string,
      { count: number; impressions: number; clicks: number; spent: number }
    > = {};

    for (const promo of promotions) {
      const impressions = promo.meta?.impressions || 0;
      const clicks = promo.meta?.clicks || 0;
      const spent = promo.meta?.budget || 0;

      totalImpressions += impressions;
      totalClicks += clicks;
      totalSpent += spent;

      if (promo.status === PromotionStatus.ACTIVE && promo.endAt > now) {
        activeCount++;
      } else if (promo.status === PromotionStatus.EXPIRED || promo.endAt <= now) {
        expiredCount++;
      }

      // Aggregate by type
      if (!byType[promo.type]) {
        byType[promo.type] = { count: 0, impressions: 0, clicks: 0, spent: 0 };
      }
      byType[promo.type].count++;
      byType[promo.type].impressions += impressions;
      byType[promo.type].clicks += clicks;
      byType[promo.type].spent += spent;
    }

    const averageCTR = totalImpressions > 0 ? (totalClicks / totalImpressions) * 100 : 0;

    // Generate recent performance (last 7 days placeholder - would need daily tracking for real data)
    const recentPerformance: Array<{ date: string; impressions: number; clicks: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      recentPerformance.push({
        date: date.toISOString().split('T')[0],
        impressions: Math.round(totalImpressions / 7), // Simplified average
        clicks: Math.round(totalClicks / 7),
      });
    }

    return {
      totalPromotions: promotions.length,
      activePromotions: activeCount,
      expiredPromotions: expiredCount,
      totalSpent: Math.round(totalSpent * 100) / 100,
      totalImpressions,
      totalClicks,
      averageCTR: Math.round(averageCTR * 100) / 100,
      byType,
      recentPerformance,
    };
  }

  /**
   * Calculate total price for bulk promotions
   */
  async calculateBulkPromotionPrice(
    userId: string,
    items: Array<{ listingId: string; type: PromotionType }>,
  ): Promise<{
    items: Array<{
      listingId: string;
      type: PromotionType;
      basePrice: number;
      discount: number;
      finalPrice: number;
    }>;
    totalBasePrice: number;
    totalDiscount: number;
    totalFinalPrice: number;
  }> {
    const results: Array<{
      listingId: string;
      type: PromotionType;
      basePrice: number;
      discount: number;
      finalPrice: number;
    }> = [];

    for (const item of items) {
      const { basePrice, discount, finalPrice } = await this.calculatePromotionPrice(
        userId,
        item.listingId,
        item.type,
      );
      results.push({ ...item, basePrice, discount, finalPrice });
    }

    const totalBasePrice = results.reduce((sum, r) => sum + r.basePrice, 0);
    const totalFinalPrice = results.reduce((sum, r) => sum + r.finalPrice, 0);
    const totalDiscount = totalBasePrice - totalFinalPrice;

    return {
      items: results,
      totalBasePrice: Math.round(totalBasePrice * 100) / 100,
      totalDiscount: Math.round(totalDiscount * 100) / 100,
      totalFinalPrice: Math.round(totalFinalPrice * 100) / 100,
    };
  }
}
