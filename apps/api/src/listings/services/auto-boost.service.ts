import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Repository, LessThan, IsNull, Not } from 'typeorm';
import { Promotion, Listing } from '@apartments/database';
import { PromotionStatus, PromotionType } from '@apartments/shared';

/**
 * Auto-Boost Service
 * Automatically bumps promoted listings to the top every 24 hours
 * This matches bina.az industry standard behavior
 */
@Injectable()
export class AutoBoostService {
  private readonly logger = new Logger(AutoBoostService.name);
  private readonly MAX_BOOSTS = 2; // Maximum auto-boosts per promotion (bina.az standard)
  private readonly BOOST_INTERVAL_HOURS = 24;

  constructor(
    @InjectRepository(Promotion)
    private promotionRepository: Repository<Promotion>,
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
  ) {}

  /**
   * Cron job - runs every hour to check for promotions that need boosting
   * Actual boost happens every 24 hours per promotion
   */
  @Cron(CronExpression.EVERY_HOUR)
  async autoBoostPromotions(): Promise<void> {
    this.logger.debug('Running auto-boost check...');

    try {
      const now = new Date();
      const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      // Find ACTIVE promotions that:
      // 1. Are FEATURED or TOP_PLACEMENT (HIGHLIGHT doesn't get auto-boost)
      // 2. lastBoostedAt is NULL (never boosted) OR > 24 hours ago
      // 3. boostCount < MAX_BOOSTS
      const promotionsToBoost = await this.promotionRepository
        .createQueryBuilder('promotion')
        .leftJoinAndSelect('promotion.listing', 'listing')
        .where('promotion.status = :status', { status: PromotionStatus.ACTIVE })
        .andWhere('promotion.type IN (:...types)', {
          types: [PromotionType.FEATURED, PromotionType.TOP_PLACEMENT],
        })
        .andWhere(
          '(promotion.meta->\'lastBoostedAt\' IS NULL OR promotion.meta->>\'lastBoostedAt\' < :twentyFourHoursAgo)',
          { twentyFourHoursAgo: twentyFourHoursAgo.toISOString() },
        )
        .andWhere('CAST(COALESCE(promotion.meta->>\'boostCount\', \'0\') AS INTEGER) < :maxBoosts', {
          maxBoosts: this.MAX_BOOSTS,
        })
        .andWhere('promotion.endAt > :now', { now }) // Still active
        .getMany();

      if (promotionsToBoost.length === 0) {
        this.logger.debug('No promotions need boosting at this time');
        return;
      }

      this.logger.log(`Found ${promotionsToBoost.length} promotions eligible for auto-boost`);

      let boostedCount = 0;

      for (const promotion of promotionsToBoost) {
        try {
          await this.boostPromotion(promotion);
          boostedCount++;
        } catch (error) {
          this.logger.error(
            `Failed to boost promotion ${promotion.id}:`,
            error instanceof Error ? error.message : String(error),
          );
        }
      }

      this.logger.log(`Successfully boosted ${boostedCount} out of ${promotionsToBoost.length} promotions`);
    } catch (error) {
      this.logger.error('Error in auto-boost cron job:', error);
    }
  }

  /**
   * Boost a single promotion
   * Updates listing updatedAt to bump it to top of results
   */
  private async boostPromotion(promotion: Promotion): Promise<void> {
    const now = new Date();

    // Get current meta data
    const currentMeta = promotion.meta || {};
    const currentBoostCount = currentMeta.boostCount || 0;

    // Update promotion meta
    const updatedMeta = {
      ...currentMeta,
      lastBoostedAt: now.toISOString(),
      boostCount: currentBoostCount + 1,
      boostHistory: [
        ...(currentMeta.boostHistory || []),
        {
          boostedAt: now.toISOString(),
          boostNumber: currentBoostCount + 1,
        },
      ],
    };

    // Update promotion
    await this.promotionRepository.update(promotion.id, {
      meta: updatedMeta,
    });

    // Bump the listing to top by updating its updatedAt timestamp
    // This makes it appear first in search results sorted by recent
    if (promotion.listing) {
      await this.listingRepository.update(promotion.listing.id, {
        updatedAt: now,
      });

      this.logger.log(
        `Boosted promotion ${promotion.id} (${promotion.type}) for listing ${promotion.listing.id} - Boost #${currentBoostCount + 1}`,
      );
    }
  }

  /**
   * Manual boost endpoint (for admin or testing)
   */
  async manualBoost(promotionId: string): Promise<void> {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
      relations: ['listing'],
    });

    if (!promotion) {
      throw new Error('Promotion not found');
    }

    if (promotion.status !== PromotionStatus.ACTIVE) {
      throw new Error('Only active promotions can be boosted');
    }

    await this.boostPromotion(promotion);
    this.logger.log(`Manual boost executed for promotion ${promotionId}`);
  }

  /**
   * Get boost statistics for a promotion
   */
  async getBoostStats(promotionId: string) {
    const promotion = await this.promotionRepository.findOne({
      where: { id: promotionId },
    });

    if (!promotion) {
      throw new Error('Promotion not found');
    }

    const meta = promotion.meta || {};

    return {
      promotionId: promotion.id,
      type: promotion.type,
      boostCount: meta.boostCount || 0,
      maxBoosts: this.MAX_BOOSTS,
      remainingBoosts: Math.max(0, this.MAX_BOOSTS - (meta.boostCount || 0)),
      lastBoostedAt: meta.lastBoostedAt || null,
      nextBoostAvailable: this.calculateNextBoostTime(meta.lastBoostedAt),
      boostHistory: meta.boostHistory || [],
    };
  }

  /**
   * Calculate when next boost will be available
   */
  private calculateNextBoostTime(lastBoostedAt?: string): Date | null {
    if (!lastBoostedAt) {
      return new Date(); // Available now
    }

    const lastBoost = new Date(lastBoostedAt);
    const nextBoost = new Date(lastBoost.getTime() + this.BOOST_INTERVAL_HOURS * 60 * 60 * 1000);

    return nextBoost > new Date() ? nextBoost : new Date();
  }

  /**
   * Get all promotions eligible for boost (for debugging/monitoring)
   */
  async getEligiblePromotions() {
    const now = new Date();
    const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

    const eligible = await this.promotionRepository
      .createQueryBuilder('promotion')
      .leftJoinAndSelect('promotion.listing', 'listing')
      .where('promotion.status = :status', { status: PromotionStatus.ACTIVE })
      .andWhere('promotion.type IN (:...types)', {
        types: [PromotionType.FEATURED, PromotionType.TOP_PLACEMENT],
      })
      .andWhere(
        '(promotion.meta->\'lastBoostedAt\' IS NULL OR promotion.meta->>\'lastBoostedAt\' < :twentyFourHoursAgo)',
        { twentyFourHoursAgo: twentyFourHoursAgo.toISOString() },
      )
      .andWhere('CAST(COALESCE(promotion.meta->>\'boostCount\', \'0\') AS INTEGER) < :maxBoosts', {
        maxBoosts: this.MAX_BOOSTS,
      })
      .andWhere('promotion.endAt > :now', { now })
      .getMany();

    return eligible.map(p => ({
      id: p.id,
      type: p.type,
      listingId: p.listingId,
      boostCount: p.meta?.boostCount || 0,
      lastBoostedAt: p.meta?.lastBoostedAt || null,
      nextBoostTime: this.calculateNextBoostTime(p.meta?.lastBoostedAt),
    }));
  }
}
