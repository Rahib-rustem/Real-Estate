import { Injectable, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan, In } from 'typeorm';
import { UserTier, UserTierConfig, ListingStatus } from '@apartments/shared';
import { Customer, Listing, UserTierEntity } from '@apartments/database';
import { USER_TIER_CONFIG } from '../../common/constants/validation.constants';

@Injectable()
export class UserTierService {
  constructor(
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(UserTierEntity)
    private readonly userTierRepository: Repository<UserTierEntity>,
  ) {}

  /**
   * Get user's current tier
   */
  async getUserTier(userId: string): Promise<UserTier> {
    // Try to find existing tier record
    let userTier = await this.userTierRepository.findOne({
      where: { customerId: userId },
    });

    // If no tier record exists, create one
    if (!userTier) {
      userTier = await this.createUserTierRecord(userId);
    }

    return userTier.tier as UserTier;
  }

  /**
   * Create initial tier record for user
   */
  private async createUserTierRecord(userId: string): Promise<UserTierEntity> {
    const user = await this.customerRepository.findOne({
      where: { id: userId },
    });

    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    // Calculate initial tier
    const tier = await this.calculateUserTier(user);

    const userTier = this.userTierRepository.create({
      customerId: userId,
      tier,
      upgradedAt: new Date(),
    });

    return this.userTierRepository.save(userTier);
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
    await this.userTierRepository.update(
      { customerId: userId },
      {
        tier: newTier,
        upgradedAt: new Date(),
      }
    );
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

    const totalListings = await this.listingRepository.count({
      where: { ownerId: userId },
    });

    const rejectedListings = await this.listingRepository.count({
      where: {
        ownerId: userId,
        status: ListingStatus.REJECTED,
      },
    });

    return {
      tier,
      activeListings,
      weeklyListings,
      totalListings,
      rejectedListings,
      limits,
    };
  }

  /**
   * Increment user's listings count
   * Note: We calculate stats dynamically from listings table, so this just ensures tier record exists
   */
  async incrementListingsCount(userId: string): Promise<void> {
    // Ensure tier record exists
    let userTier = await this.userTierRepository.findOne({
      where: { customerId: userId },
    });

    if (!userTier) {
      await this.createUserTierRecord(userId);
    }

    // Stats are calculated dynamically from listings table in getUserStats()
    // No need to maintain counters in user_tiers table
  }

  /**
   * Increment user's rejected listings count
   * Note: We calculate stats dynamically from listings table, so this just ensures tier record exists
   */
  async incrementRejectedCount(userId: string): Promise<void> {
    // Ensure tier record exists
    let userTier = await this.userTierRepository.findOne({
      where: { customerId: userId },
    });

    if (!userTier) {
      await this.createUserTierRecord(userId);
    }

    // Stats are calculated dynamically from listings table in getUserStats()
    // No need to maintain counters in user_tiers table
  }
}
