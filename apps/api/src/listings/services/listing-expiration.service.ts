import { Injectable, Logger, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Listing, Customer } from '@apartments/database';
import { ListingStatus } from '@apartments/shared';
import { UserTierService } from './user-tier.service';
import { AdminNotificationService } from '../../notifications/admin-notification.service';
import { NotificationGateway } from '../../notifications/notification.gateway';
import { NotificationService } from '../../notifications/notification.service';

import { getErrorMessage } from '../../common/types/errors.types';
@Injectable()
export class ListingExpirationService {
  private readonly logger = new Logger(ListingExpirationService.name);

  constructor(
    @InjectRepository(Listing)
    private readonly listingRepository: Repository<Listing>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly userTierService: UserTierService,
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly notificationService: NotificationService,
  ) {}

  /**
   * Cron job - runs every day at midnight to expire listings
   */
  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async expireListings(): Promise<void> {
    this.logger.log('Running listing expiration job...');

    const now = new Date();

    try {
      const expiredListings = await this.listingRepository.find({
        where: {
          status: ListingStatus.PUBLISHED,
          expiresAt: LessThan(now),
        },
      });

      this.logger.log(`Found ${expiredListings.length} expired listings (expiresAt < now)`);

      for (const listing of expiredListings) {
        await this.markListingExpiredAndNotify(listing);
      }

      // Legacy: published but expires_at never set — infer end from publish/create + tier duration
      const publishedMissingExpiresAt = await this.listingRepository.find({
        where: {
          status: ListingStatus.PUBLISHED,
          expiresAt: IsNull(),
        },
      });

      this.logger.log(
        `Found ${publishedMissingExpiresAt.length} published listings with missing expiresAt`,
      );

      for (const listing of publishedMissingExpiresAt) {
        const anchor = listing.publishedAt ?? listing.createdAt;
        if (!anchor) {
          this.logger.warn(
            `Skipping legacy expiry for listing ${listing.id}: no publishedAt or createdAt`,
          );
          continue;
        }

        let durationDays: number;
        try {
          durationDays = await this.userTierService.getListingDuration(listing.ownerId);
        } catch {
          durationDays = 30;
        }

        const inferredExpiry = new Date(anchor);
        inferredExpiry.setDate(inferredExpiry.getDate() + durationDays);

        if (inferredExpiry < now) {
          await this.markListingExpiredAndNotify(listing, { expiresAt: inferredExpiry });
        }
      }

      this.logger.log('Listing expiration job finished');
    } catch (error) {
      this.logger.error('Error during listing expiration:', error);
    }
  }

  private async markListingExpiredAndNotify(
    listing: Listing,
    extraFields?: { expiresAt?: Date },
  ): Promise<void> {
    await this.listingRepository.update(listing.id, {
      status: ListingStatus.EXPIRED,
      ...extraFields,
    });

    this.logger.log(`Expired listing ${listing.id} for user ${listing.ownerId}`);

    try {
      if (listing.ownerId) {
        const customer = await this.customerRepository.findOne({
          where: { id: listing.ownerId },
        });
        const email = customer?.profileData?.email;
        if (email) {
          await this.notificationService.sendListingExpiredNotification(
            email,
            listing.title || 'Başlıqsız elan',
            listing.id,
          );
        }
      }
    } catch (error: unknown) {
      this.logger.error(
        `Error sending listing expired email for ${listing.id}: ${getErrorMessage(error)}`,
      );
    }

    try {
      const notification = await this.adminNotificationService.notifyListingExpired(
        listing.id,
        listing.title || 'Başlıqsız elan',
      );

      try {
        await this.notificationGateway.broadcastNotification(notification);
      } catch (wsError: unknown) {
        this.logger.warn(
          `⚠️ WebSocket broadcast failed for expiration notification:`,
          getErrorMessage(wsError),
        );
      }
    } catch (error: unknown) {
      this.logger.error(
        `❌ Error creating expiration notification for listing ${listing.id}:`,
        error,
      );
    }
  }

  /**
   * Set expiration date for a new listing
   */
  async setExpirationDate(userId: string): Promise<Date> {
    const durationDays = await this.userTierService.getListingDuration(userId);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + durationDays);

    return expiresAt;
  }

  /**
   * Renew an expired listing
   */
  async renewListing(userId: string, listingId: string): Promise<Listing> {
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new BadRequestException('Listing not found');
    }

    // Verify ownership
    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only renew your own listings');
    }

    // Check if listing is expired
    if (listing.status !== ListingStatus.EXPIRED) {
      throw new BadRequestException({
        message: 'Only expired listings can be renewed',
        messageAz: 'Yalnız müddəti bitmiş elanlar yenilənə bilər',
      });
    }

    // Check user limits before renewing
    await this.userTierService.enforceLimits(userId);

    // Calculate new expiration date
    const newExpiresAt = await this.setExpirationDate(userId);

    // Check if user requires manual approval
    const requiresApproval = await this.userTierService.requiresManualApproval(userId);

    // Update listing
    await this.listingRepository.update(listingId, {
      status: requiresApproval ? ListingStatus.PENDING : ListingStatus.PUBLISHED,
      publishedAt: requiresApproval ? null : new Date(),
      expiresAt: newExpiresAt,
    });

    const renewedListing = await this.listingRepository.findOne({ where: { id: listingId } });

    if (!renewedListing) {
      throw new BadRequestException('Listing not found after renewal');
    }

    // Create admin notification for listing renewal
    try {
      const notification = await this.adminNotificationService.notifyListingRenewed(
        listingId,
        renewedListing.title || 'Başlıqsız elan',
        requiresApproval,
      );

      // Broadcast notification via WebSocket
      try {
        await this.notificationGateway.broadcastNotification(notification);
      } catch (wsError: unknown) {
        this.logger.warn(
          `⚠️ WebSocket broadcast failed for renewal notification:`,
          getErrorMessage(wsError),
        );
      }
    } catch (error: unknown) {
      this.logger.error(`❌ Error creating renewal notification for listing ${listingId}:`, error);
    }

    return renewedListing;
  }

  /**
   * Extend listing duration (for premium users)
   */
  async extendDuration(userId: string, listingId: string, additionalDays: number): Promise<void> {
    const listing = await this.listingRepository.findOne({
      where: { id: listingId },
    });

    if (!listing) {
      throw new BadRequestException('Listing not found');
    }

    // Verify ownership
    if (listing.ownerId !== userId) {
      throw new ForbiddenException('You can only extend your own listings');
    }

    // Calculate new expiration date
    const currentExpiry = listing.expiresAt || new Date();
    const newExpiresAt = new Date(currentExpiry);
    newExpiresAt.setDate(newExpiresAt.getDate() + additionalDays);

    await this.listingRepository.update(listingId, {
      expiresAt: newExpiresAt,
    });

    this.logger.log(`Extended listing ${listingId} duration by ${additionalDays} days`);
  }

  /**
   * Get expiring soon listings (within 7 days)
   */
  async getExpiringSoon(userId: string): Promise<Listing[]> {
    const sevenDaysFromNow = new Date();
    sevenDaysFromNow.setDate(sevenDaysFromNow.getDate() + 7);

    return this.listingRepository.find({
      where: {
        ownerId: userId,
        status: ListingStatus.PUBLISHED,
        expiresAt: LessThan(sevenDaysFromNow),
      },
      order: { expiresAt: 'ASC' },
    });
  }

  /**
   * Get days until expiration
   */
  getDaysUntilExpiration(listing: Listing): number | null {
    if (!listing.expiresAt) {
      return null;
    }

    const now = new Date();
    const expiresAt = new Date(listing.expiresAt);
    const diffTime = expiresAt.getTime() - now.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    return diffDays;
  }

  /**
   * Check if listing is expiring soon (within 3 days)
   */
  isExpiringSoon(listing: Listing): boolean {
    const daysUntilExpiration = this.getDaysUntilExpiration(listing);
    return daysUntilExpiration !== null && daysUntilExpiration <= 3 && daysUntilExpiration >= 0;
  }

  /**
   * Manual expiration (admin action)
   */
  async expireListingManually(listingId: string, adminId: string): Promise<void> {
    await this.listingRepository.update(listingId, {
      status: ListingStatus.EXPIRED,
    });

    this.logger.log(`Admin ${adminId} manually expired listing ${listingId}`);

    // TODO: Log in audit trail
  }
}
