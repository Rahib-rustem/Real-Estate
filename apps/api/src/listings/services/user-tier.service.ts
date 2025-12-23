import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, In } from 'typeorm';
import { UserTier, UserTierConfig, ListingStatus } from '@apartments/shared';
import { Customer, Listing } from '@apartments/database';
import { USER_TIER_CONFIG } from '../../common/constants/validation.constants';

@Injectable()
export class UserTierService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
  ) {}

  /**
   * Get user's current tier
   */
  async getUserTier(userId: string): Promise<UserTier> {
    const user = await this.customerRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      return UserTier.NEW;
    }

    // If tier is already set, return it
    if (user.tier) {
      return user.tier as UserTier;
    }

    // Calculate tier based on user properties
    const tier = await this.calculateUserTier(user);

    // Save calculated tier
    await this.customerRepository.update(userId, { tier });

    return tier;
  }

  /**
   * Calculate user tier based on user properties
   */
  private async calculateUserTier(user: Customer): Promise<UserTier> {
    // If user type is agent, return AGENT tier
    if (user.userType === 'agent') {
      return UserTier.AGENT;
    }

    // Check if user has premium subscription (this would be implemented in payment service)
    // For now, we'll check based on other criteria

    // If phone is verified and account is older than 30 days
    const accountAge = Date.now() - new Date(user.createdAt).getTime();
    const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

    if (user.isVerified && accountAge > thirtyDaysMs) {
      return UserTier.VERIFIED;
    }

    // Default to NEW
    return UserTier.NEW;
  }

  /**
   * Get tier configuration
   */
  getTierConfig(tier: UserTier): UserTierConfig {
    return USER_TIER_CONFIG[tier];
  }

  /**
   * Check if user can create a new listing
   */
  async canCreateListing(userId: string): Promise<{
    canCreate: boolean;
    reason?: string;
    reasonAz?: string;
  }> {
    const tier = await this.getUserTier(userId);
    const config = this.getTierConfig(tier);

    // Check active listings count
    const activeCount = await this.listingRepository.count({
      where: {
        ownerId: userId,
        status: In([ListingStatus.PENDING, ListingStatus.PUBLISHED, ListingStatus.APPROVED]),
      },
    });

    if (activeCount >= config.maxActiveListings) {
      return {
        canCreate: false,
        reason: `You have reached your limit of ${config.maxActiveListings} active listings`,
        reasonAz: `Sizin ${config.maxActiveListings} aktiv elan limitinə çatmısınız`,
      };
    }

    // Check weekly limit
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weeklyCount = await this.listingRepository.count({
      where: {
        ownerId: userId,
        createdAt: MoreThan(weekAgo),
      },
    });

    if (weeklyCount >= config.maxPerWeek) {
      return {
        canCreate: false,
        reason: `You have reached your weekly limit of ${config.maxPerWeek} listings`,
        reasonAz: `Sizin həftəlik ${config.maxPerWeek} elan limitinə çatmısınız`,
      };
    }

    return { canCreate: true };
  }

  /**
   * Enforce listing limits (throws exception if limit reached)
   */
  async enforceLimits(userId: string): Promise<void> {
    const check = await this.canCreateListing(userId);

    if (!check.canCreate) {
      throw new ForbiddenException({
        message: check.reason,
        messageAz: check.reasonAz,
      });
    }
  }

  /**
   * Check if user requires manual approval
   */
  async requiresManualApproval(userId: string): Promise<boolean> {
    const tier = await this.getUserTier(userId);
    const config = this.getTierConfig(tier);
    return config.requiresManualApproval;
  }

  /**
   * Get listing duration for user
   */
  async getListingDuration(userId: string): Promise<number> {
    const tier = await this.getUserTier(userId);
    const config = this.getTierConfig(tier);
    return config.listingDurationDays;
  }

  /**
   * Upgrade user tier
   */
  async upgradeTier(userId: string, newTier: UserTier): Promise<void> {
    await this.customerRepository.update(userId, {
      tier: newTier,
      verifiedAt: new Date(),
    });
  }

  /**
   * Get user statistics
   */
  async getUserStats(userId: string): Promise<{
    tier: UserTier;
    activeListings: number;
    weeklyListings: number;
    totalListings: number;
    rejectedListings: number;
    limits: UserTierConfig;
  }> {
    const tier = await this.getUserTier(userId);
    const limits = this.getTierConfig(tier);

    const user = await this.customerRepository.findOne({
      where: { id: userId },
    });

    const activeListings = await this.listingRepository.count({
      where: {
        ownerId: userId,
        status: In([ListingStatus.PENDING, ListingStatus.PUBLISHED, ListingStatus.APPROVED]),
      },
    });

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);

    const weeklyListings = await this.listingRepository.count({
      where: {
        ownerId: userId,
        createdAt: MoreThan(weekAgo),
      },
    });

    return {
      tier,
      activeListings,
      weeklyListings,
      totalListings: user?.listingsCount || 0,
      rejectedListings: user?.rejectedListingsCount || 0,
      limits,
    };
  }

  /**
   * Increment user's listings count
   */
  async incrementListingsCount(userId: string): Promise<void> {
    await this.customerRepository.increment(
      { id: userId },
      'listingsCount',
      1,
    );
  }

  /**
   * Increment user's rejected listings count
   */
  async incrementRejectedCount(userId: string): Promise<void> {
    await this.customerRepository.increment(
      { id: userId },
      'rejectedListingsCount',
      1,
    );
  }
}
