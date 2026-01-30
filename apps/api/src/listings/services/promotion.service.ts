import { Injectable, BadRequestException, ForbiddenException, Logger, Inject, forwardRef, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, MoreThan, LessThan, Between } from 'typeorm';
import { Promotion, Listing, PackageType, AgencyMember } from '@apartments/database';
import { PromotionType, PromotionStatus } from '@apartments/shared';
import { NotificationService } from '../../notifications/notification.service';
import { UserPackageService } from '../../packages/user-package.service';
import { BalanceService } from '../../packages/balance.service';
import { PersonalAccountService } from '../../packages/personal-account.service';

// Promotion Pricing Configuration
export const PROMOTION_PRICING = {
  [PromotionType.HIGHLIGHT]: {
    price: 3,
    durationDays: 7,
    name: 'Highlighted Listing',
    nameAz: 'Vurğulanmış Elan',
    description: 'Your listing will be highlighted with a special background color',
    descriptionAz: 'Elanınız xüsusi fon rəngi ilə vurğulanacaq',
  },
  [PromotionType.FEATURED]: {
    price: 5,
    durationDays: 7,
    name: 'Featured Listing',
    nameAz: 'Seçilmiş Elan',
    description: 'Your listing will appear in the featured section on the homepage',
    descriptionAz: 'Elanınız əsas səhifədə seçilmiş bölmədə görünəcək',
  },
  [PromotionType.TOP_PLACEMENT]: {
    price: 10,
    durationDays: 7,
    name: 'Top Placement',
    nameAz: 'Ən Yuxarı Yerləşdirmə',
    description: 'Your listing will always appear at the top of search results',
    descriptionAz: 'Elanınız həmişə axtarış nəticələrinin ən yuxarısında görünəcək',
  },
};

@Injectable()
export class PromotionService {
  constructor(
    @InjectRepository(Promotion)
    private readonly promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(AgencyMember)
    private readonly agencyMemberRepository: Repository<AgencyMember>,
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

    // Calculate dates and price
    const pricing = PROMOTION_PRICING[type];
    const startAt = new Date();
    const endAt = new Date();
    endAt.setDate(endAt.getDate() + pricing.durationDays);

    // Deduct from service balance only if NOT paid externally
    const { finalPrice, entityType, entityId } = await this.resolvePromotionPayment(userId, listingId, type);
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
    const basePrice = PROMOTION_PRICING[type].price;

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
    const { finalPrice, entityType, entityId } = await this.resolvePromotionPayment(userId, listingId, type);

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

    if (!PROMOTION_PRICING[type]) {
      throw new BadRequestException('Promosyon növü yanlışdır');
    }

    const { finalPrice } = await this.calculatePromotionPrice(userId, listingId, type);
    const account = await this.personalAccountService.getOrCreateAccount(userId);
    if (Number(account.balance) < finalPrice) {
      throw new BadRequestException('Şəxsi hesab balansı kifayət etmir');
    }

    const transaction = await this.personalAccountService.deduct(
      userId,
      finalPrice,
      `Promosyon ödənişi: ${PROMOTION_PRICING[type].nameAz}`,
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
              await this.notificationService.sendPromotionExpiredNotification(
                promotion.listingId,
                PROMOTION_PRICING[promotion.type].nameAz || promotion.type,
              );
            } catch (notifError) {
              logger.warn(`Failed to send expiry notification for promotion ${promotion.id}:`, notifError);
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
        logger.log(`Found ${expiringPromotions.length} promotions expiring in 2 days, sending notifications...`);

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
                  (promotion.endAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
                );

                // Send email notification
                const email = promotion.listing.owner.profileData?.email;
                if (email && this.notificationService) {
                  await this.notificationService.sendEmail({
                    to: email,
                    subject: `Premium xidmətin müddəti bitir - ${daysRemaining} gün qalıb`,
                    body: `Hörmətli istifadəçi,

Elanınız "${promotion.listing.title}" üçün "${PROMOTION_PRICING[promotion.type].nameAz}" premium xidmətin müddəti ${daysRemaining} gün sonra bitir.

Elan nömrəsi: ${promotion.listing.id}
Premium xidmət: ${PROMOTION_PRICING[promotion.type].nameAz}
Bitmə tarixi: ${promotion.endAt.toLocaleDateString('az-AZ')}

Premium xidməti yeniləmək üçün:
${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet

Təşəkkürlər!`,
                    html: `
                      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
                        <h2 style="color: #f59e0b;">Premium xidmətin müddəti bitir ⏰</h2>
                        <p>Hörmətli istifadəçi,</p>
                        <p>Elanınız "<strong>${promotion.listing.title}</strong>" üçün "<strong>${PROMOTION_PRICING[promotion.type].nameAz}</strong>" premium xidmətin müddəti <strong>${daysRemaining} gün</strong> sonra bitir.</p>
                        <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
                          <p><strong>Elan nömrəsi:</strong> ${promotion.listing.id}</p>
                          <p><strong>Premium xidmət:</strong> ${PROMOTION_PRICING[promotion.type].nameAz}</p>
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
              logger.warn(`Failed to send expiry notification for promotion ${promotion.id}:`, notifError);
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
   * Get promotion pricing
   */
  getPromotionPricing(type: PromotionType) {
    return PROMOTION_PRICING[type];
  }

  /**
   * Calculate promotion price with package discount
   */
  async calculatePromotionPrice(
    userId: string,
    listingId: string,
    promotionType: PromotionType,
  ): Promise<{ basePrice: number; discount: number; finalPrice: number }> {
    const basePrice = PROMOTION_PRICING[promotionType].price;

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
      }
    }

    // Get package discount if available
    let discount = 0;
    if (entityType && entityId) {
      try {
        if (this.userPackageService) {
          discount = await this.userPackageService.getPackageDiscount(
            userId,
            entityType,
            entityId,
          );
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
   * Get all promotion pricing
   */
  getAllPromotionPricing() {
    return PROMOTION_PRICING;
  }

  /**
   * Increment promotion impressions
   */
  async incrementImpressions(promotionId: string): Promise<void> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
    });

    if (promotion && promotion.meta) {
      const impressions = (promotion.meta.impressions || 0) + 1;
      await this.promotionRepository.update(promotionId, {
        meta: { ...promotion.meta, impressions },
      });
    }
  }

  /**
   * Increment promotion clicks
   */
  async incrementClicks(promotionId: string): Promise<void> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
    });

    if (promotion && promotion.meta) {
      const clicks = (promotion.meta.clicks || 0) + 1;
      await this.promotionRepository.update(promotionId, {
        meta: { ...promotion.meta, clicks },
      });
    }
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
  async renewPromotion(
    userId: string,
    listingId: string,
    type: PromotionType,
  ): Promise<Promotion> {
    return this.createPromotion(userId, listingId, type);
  }
}
