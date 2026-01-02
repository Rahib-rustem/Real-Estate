import { Injectable, BadRequestException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron } from '@nestjs/schedule';
import { Repository, MoreThan, LessThan } from 'typeorm';
import { Promotion, Listing } from '@apartments/database';
import { PromotionType, PromotionStatus } from '@apartments/shared';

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

    // Calculate dates
    const pricing = PROMOTION_PRICING[type];
    const startAt = new Date();
    const endAt = new Date();
    endAt.setDate(endAt.getDate() + pricing.durationDays);

    // Create promotion
    const promotion = await this.promotionRepository.save({
      listingId,
      type,
      startAt,
      endAt,
      status: PromotionStatus.ACTIVE,
      paymentRef,
      meta: {
        budget: pricing.price,
        impressions: 0,
        clicks: 0,
      },
    });

    return promotion;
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
      });

      if (expiredPromotions.length > 0) {
        logger.log(`Found ${expiredPromotions.length} expired promotions, updating status...`);

        for (const promotion of expiredPromotions) {
          await this.promotionRepository.update(promotion.id, {
            status: PromotionStatus.EXPIRED,
          });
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
   * Get promotion pricing
   */
  getPromotionPricing(type: PromotionType) {
    return PROMOTION_PRICING[type];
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
}
