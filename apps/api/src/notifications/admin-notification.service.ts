import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  AdminNotification,
  NotificationType,
  NotificationCategory,
  Listing,
  Customer,
} from '@apartments/database';

import { getErrorMessage } from '../common/types/errors.types';
export interface CreateAdminNotificationDto {
  adminUserId?: string; // null = for all admins
  type: NotificationType;
  category?: NotificationCategory;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, unknown>;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
}

@Injectable()
export class AdminNotificationService {
  private readonly logger = new Logger(AdminNotificationService.name);

  constructor(
    @InjectRepository(AdminNotification)
    private notificationRepository: Repository<AdminNotification>,
    @InjectRepository(Listing)
    private listingsRepository: Repository<Listing>,
    @InjectRepository(Customer)
    private customersRepository: Repository<Customer>,
  ) {}

  /**
   * Fetch listing with relations and enrich metadata with owner, image, price, location, etc.
   */
  private async enrichListingMetadata(
    listingId: string,
    baseMetadata: Record<string, unknown>,
  ): Promise<Record<string, unknown>> {
    try {
      const listing = await this.listingsRepository.findOne({
        where: { id: listingId },
        relations: ['owner', 'media', 'address'],
      });

      if (!listing) return baseMetadata;

      const metadata = { ...baseMetadata };

      // Owner info
      const owner = listing.owner;
      if (owner) {
        const profileData =
          (owner as { profileData?: { firstName?: string; lastName?: string; avatarUrl?: string } })
            .profileData || {};
        metadata.ownerId = owner.id;
        metadata.ownerName =
          profileData.firstName && profileData.lastName
            ? `${profileData.firstName} ${profileData.lastName}`
            : profileData.firstName ||
              profileData.lastName ||
              owner.mobileNumber ||
              'Naməlum istifadəçi';
        metadata.ownerAvatar = profileData.avatarUrl || null;
      }

      // Listing image — prefer primary, then first image, then first media
      if (listing.media && listing.media.length > 0) {
        const firstImage =
          listing.media.find(
            (m: { type?: string; isPrimary?: boolean }) => m.type === 'image' && m.isPrimary,
          ) ||
          listing.media.find((m: { type?: string }) => m.type === 'image') ||
          listing.media[0];

        if (firstImage) {
          if (firstImage.id) {
            metadata.listingImage = `${process.env.API_URL || 'http://localhost:9002'}/api/v1/media/${firstImage.id}`;
          } else if (firstImage.thumbUrl) {
            metadata.listingImage = firstImage.thumbUrl.startsWith('http')
              ? firstImage.thumbUrl
              : `${process.env.API_URL || 'http://localhost:9002'}/api/v1/media/${firstImage.id}/thumb`;
          } else if (firstImage.url) {
            if (
              firstImage.url.includes('/api/v1/media/') ||
              firstImage.url.includes('/api/media/')
            ) {
              metadata.listingImage = firstImage.url;
            } else {
              metadata.listingImage = firstImage.url;
            }
          }
        }
      }

      // Price
      if (listing.price) {
        metadata.listingPrice = listing.price;
      }

      // Location
      if (listing.address) {
        const addressParts = [];
        if (listing.address.city) addressParts.push(listing.address.city);
        if (listing.address.district) addressParts.push(listing.address.district);
        if (listing.address.street) addressParts.push(listing.address.street);
        metadata.listingLocation = addressParts.join(', ') || null;
      }

      // Property details
      if (listing.propertyCategory) {
        metadata.propertyType = listing.propertyCategory;
      }
      if (listing.propertyDetails?.roomCount) {
        metadata.rooms = listing.propertyDetails.roomCount;
      }
      if (listing.propertyDetails?.area) {
        metadata.area = listing.propertyDetails.area;
      }

      return metadata;
    } catch (error: unknown) {
      this.logger.warn(
        `⚠️ Could not fetch rich metadata for listing ${listingId}:`,
        getErrorMessage(error),
      );
      return baseMetadata;
    }
  }

  /**
   * Create a new admin notification
   */
  async createNotification(dto: CreateAdminNotificationDto): Promise<AdminNotification> {
    // Add priority to metadata if provided
    const metadata = {
      ...dto.metadata,
      ...(dto.priority && { priority: dto.priority }),
    };

    const notification = this.notificationRepository.create({
      adminUserId: dto.adminUserId || null,
      type: dto.type,
      category: dto.category,
      title: dto.title,
      message: dto.message,
      link: dto.link,
      metadata,
      read: false,
    });

    const saved = await this.notificationRepository.save(notification);
    this.logger.log(`Created admin notification: ${saved.id} - ${saved.title}`);
    return saved;
  }

  /**
   * Get notifications for a specific admin user (or all if adminUserId is null)
   */
  async getNotifications(
    adminUserId?: string,
    options?: {
      limit?: number;
      offset?: number;
      read?: boolean;
      category?: NotificationCategory;
      type?: string;
      metadataSource?: string; // Filter by metadata.source (e.g. 'backup', 'error')
    },
  ): Promise<{ notifications: AdminNotification[]; total: number }> {
    try {
      const queryBuilder = this.notificationRepository.createQueryBuilder('notification');

      // Filter by admin user (null = for all admins)
      if (adminUserId) {
        queryBuilder.where(
          '(notification.adminUserId = :adminUserId OR notification.adminUserId IS NULL)',
          { adminUserId },
        );
      } else {
        queryBuilder.where('notification.adminUserId IS NULL');
      }

      // Filter by read status
      if (options?.read !== undefined) {
        queryBuilder.andWhere('notification.read = :read', { read: options.read });
      }

      // Filter by category
      if (options?.category) {
        queryBuilder.andWhere('notification.category = :category', { category: options.category });
      }

      // Filter by type
      if (options?.type) {
        queryBuilder.andWhere('notification.type = :type', { type: options.type });
      }

      // Filter by metadata.source
      if (options?.metadataSource) {
        queryBuilder.andWhere("notification.metadata->>'source' = :metadataSource", {
          metadataSource: options.metadataSource,
        });
      }

      // Get total count
      const total = await queryBuilder.getCount();

      // Apply pagination
      if (options?.limit) {
        queryBuilder.limit(options.limit);
      }
      if (options?.offset) {
        queryBuilder.offset(options.offset);
      }

      // Order by created date (newest first)
      queryBuilder.orderBy('notification.createdAt', 'DESC');

      const notifications = await queryBuilder.getMany();

      this.logger.debug(
        `Query result: Found ${notifications.length} notifications (total: ${total}) for admin ${adminUserId || 'all'}`,
      );

      return { notifications, total };
    } catch (error: unknown) {
      this.logger.error(`Error getting notifications for admin ${adminUserId}:`, error);
      // If table doesn't exist, return empty array instead of throwing
      if (
        getErrorMessage(error)?.includes('does not exist') ||
        getErrorMessage(error)?.includes('relation') ||
        (error as { code?: string })?.code === '42P01'
      ) {
        this.logger.warn('Admin notifications table does not exist. Returning empty array.');
        return { notifications: [], total: 0 };
      }
      throw error;
    }
  }

  /**
   * Get unread count for a specific admin user
   */
  async getUnreadCount(adminUserId?: string, categories?: string[]): Promise<number> {
    try {
      const queryBuilder = this.notificationRepository.createQueryBuilder('notification');

      if (adminUserId) {
        queryBuilder.where(
          '(notification.adminUserId = :adminUserId OR notification.adminUserId IS NULL)',
          { adminUserId },
        );
      } else {
        queryBuilder.where('notification.adminUserId IS NULL');
      }

      queryBuilder.andWhere('notification.read = false');

      if (categories && categories.length > 0) {
        queryBuilder.andWhere('notification.category IN (:...categories)', { categories });
      }

      return await queryBuilder.getCount();
    } catch (error: unknown) {
      this.logger.error(`Error getting unread count for admin ${adminUserId}:`, error);
      // If table doesn't exist, return 0 instead of throwing
      if (
        getErrorMessage(error)?.includes('does not exist') ||
        getErrorMessage(error)?.includes('relation') ||
        (error as { code?: string })?.code === '42P01'
      ) {
        this.logger.warn('Admin notifications table does not exist. Returning 0.');
        return 0;
      }
      throw error;
    }
  }

  /**
   * Get a single notification by ID
   */
  async getNotificationById(
    notificationId: string,
    adminUserId?: string,
  ): Promise<AdminNotification | null> {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId },
    });

    if (!notification) return null;

    // Check access: notification is for this admin or for all admins
    if (adminUserId && notification.adminUserId && notification.adminUserId !== adminUserId) {
      return null;
    }

    return notification;
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, adminUserId?: string): Promise<AdminNotification> {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new Error(`Notification ${notificationId} not found`);
    }

    // Check if notification is for this admin or for all admins
    if (adminUserId && notification.adminUserId && notification.adminUserId !== adminUserId) {
      throw new Error('Notification does not belong to this admin user');
    }

    notification.read = true;
    notification.readAt = new Date();

    return this.notificationRepository.save(notification);
  }

  /**
   * Mark all notifications as read for a specific admin user
   */
  async markAllAsRead(adminUserId?: string): Promise<number> {
    const queryBuilder = this.notificationRepository.createQueryBuilder('notification');

    if (adminUserId) {
      queryBuilder.where(
        '(notification.adminUserId = :adminUserId OR notification.adminUserId IS NULL)',
        { adminUserId },
      );
    } else {
      queryBuilder.where('notification.adminUserId IS NULL');
    }

    queryBuilder.andWhere('notification.read = false');

    const result = await queryBuilder
      .update(AdminNotification)
      .set({
        read: true,
        readAt: () => 'CURRENT_TIMESTAMP',
      })
      .execute();

    return result.affected || 0;
  }

  /**
   * Delete a notification
   */
  async deleteNotification(notificationId: string, adminUserId?: string): Promise<void> {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId },
    });

    if (!notification) {
      throw new Error(`Notification ${notificationId} not found`);
    }

    // Check if notification is for this admin or for all admins
    if (adminUserId && notification.adminUserId && notification.adminUserId !== adminUserId) {
      throw new Error('Notification does not belong to this admin user');
    }

    await this.notificationRepository.remove(notification);
    this.logger.log(`Deleted admin notification: ${notificationId}`);
  }

  /**
   * Create notification for new listing submission
   */
  async notifyNewListing(
    listingId: string,
    listingTitle: string,
    ownerId: string,
  ): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      ownerId,
      action: 'listing.created',
      priority: 'normal',
    });

    const ownerName = richMetadata.ownerName || 'İstifadəçi';
    const message = richMetadata.ownerName
      ? `${ownerName} yeni elan yaratdı: "${listingTitle}"`
      : `"${listingTitle}" adlı elan moderator təsdiqinə göndərildi`;

    const notification = await this.createNotification({
      adminUserId: null,
      type: 'info',
      category: 'listing',
      title: 'Yeni elan göndərildi',
      message,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
    this.logger.log(`✅ Created notification for new listing ${listingId}: ${notification.id}`);
    return notification;
  }

  /**
   * Create notification for listing approval
   */
  async notifyListingApproved(listingId: string, listingTitle: string): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      action: 'listing.approved',
      priority: 'normal',
    });

    return this.createNotification({
      type: 'success',
      category: 'listing',
      title: 'Elan təsdiqləndi',
      message: `"${listingTitle}" adlı elan təsdiqləndi və dərc edildi`,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
  }

  /**
   * Create notification for listing rejection
   */
  async notifyListingRejected(
    listingId: string,
    listingTitle: string,
    reason: string,
  ): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      action: 'listing.rejected',
      rejectionReason: reason,
      priority: 'normal',
    });

    return this.createNotification({
      type: 'warning',
      category: 'listing',
      title: 'Elan imtina edildi',
      message: `"${listingTitle}" adlı elan imtina edildi. Səbəb: ${reason}`,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
  }

  /**
   * Create notification for pending moderation
   */
  async notifyPendingModeration(count: number): Promise<AdminNotification> {
    return this.createNotification({
      type: 'warning',
      category: 'moderation',
      title: 'Gözləyən moderasiya',
      message: `${count} elan moderasiya gözləyir`,
      link: '/moderation-queue',
      metadata: {
        count,
        action: 'moderation.pending',
      },
    });
  }

  /**
   * Create notification for listing expiration
   */
  async notifyListingExpired(listingId: string, listingTitle: string): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      action: 'listing.expired',
      priority: 'normal',
    });

    return this.createNotification({
      type: 'warning',
      category: 'listing',
      title: 'Elanın müddəti bitdi',
      message: `"${listingTitle}" adlı elanın müddəti bitdi`,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
  }

  /**
   * Create notification for listing renewal
   */
  async notifyListingRenewed(
    listingId: string,
    listingTitle: string,
    requiresApproval: boolean,
  ): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      action: 'listing.renewed',
      requiresApproval,
      priority: 'normal',
    });

    return this.createNotification({
      type: requiresApproval ? 'warning' : 'success',
      category: 'listing',
      title: 'Elan yeniləndi',
      message: `"${listingTitle}" adlı elan yeniləndi${requiresApproval ? ' və təsdiq gözləyir' : ''}`,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
  }

  /**
   * Create notification for listing edit requiring re-moderation
   */
  async notifyListingEdited(
    listingId: string,
    listingTitle: string,
    ownerId: string,
  ): Promise<AdminNotification> {
    const richMetadata = await this.enrichListingMetadata(listingId, {
      listingId,
      action: 'listing.edited',
      ownerId,
      priority: 'normal',
    });

    return this.createNotification({
      type: 'warning',
      category: 'listing',
      title: 'Elan redaktə edildi',
      message: `"${listingTitle}" adlı elan redaktə edildi və yenidən təsdiq gözləyir`,
      link: `/listings/${listingId}`,
      metadata: richMetadata,
    });
  }

  /**
   * Create notification for new user registration
   */
  async notifyNewUser(
    userId: string,
    userName: string,
    userEmail?: string,
  ): Promise<AdminNotification> {
    return this.createNotification({
      type: 'info',
      category: 'user',
      title: 'Yeni istifadəçi qeydiyyatdan keçdi',
      message: `${userName} adlı istifadəçi qeydiyyatdan keçdi${userEmail ? ` (${userEmail})` : ''}`,
      link: '/users',
      metadata: {
        userId,
        userName,
        userEmail,
        action: 'user.created',
        priority: 'normal',
      },
    });
  }

  /**
   * Create notification for user verification
   */
  async notifyUserVerified(userId: string, userName: string): Promise<AdminNotification> {
    return this.createNotification({
      type: 'success',
      category: 'user',
      title: 'Istifadəçi təsdiqləndi',
      message: `${userName} adlı istifadəçi təsdiqləndi`,
      link: '/users',
      metadata: {
        userId,
        userName,
        action: 'user.verified',
        priority: 'normal',
      },
    });
  }

  /**
   * Create notification for user report
   */
  async notifyUserReported(
    userId: string,
    userName: string,
    reason: string,
    reportedBy: string,
  ): Promise<AdminNotification> {
    return this.createNotification({
      type: 'error',
      category: 'user',
      title: 'Istifadəçi şikayət edildi',
      message: `${userName} adlı istifadəçi şikayət edildi. Səbəb: ${reason}`,
      link: '/users',
      metadata: {
        userId,
        userName,
        reason,
        reportedBy,
        action: 'user.reported',
        priority: 'high',
      },
    });
  }

  /**
   * Create system notification
   */
  async notifySystemEvent(
    title: string,
    message: string,
    type: 'info' | 'warning' | 'error' = 'info',
    metadata?: Record<string, any>,
  ): Promise<AdminNotification> {
    return this.createNotification({
      type,
      category: 'system',
      title,
      message,
      link: metadata?.link,
      metadata: {
        ...metadata,
        action: 'system.event',
        priority: type === 'error' ? 'high' : 'normal',
      },
    });
  }

  /**
   * Create transaction notification
   */
  async notifyTransaction(
    transactionId: string,
    type: 'payment_received' | 'payment_failed' | 'refund_processed',
    amount: number,
    userId: string,
  ): Promise<AdminNotification> {
    const typeMap = {
      payment_received: { title: 'Ödəniş alındı', type: 'success' as const },
      payment_failed: { title: 'Ödəniş uğursuz oldu', type: 'error' as const },
      refund_processed: { title: 'Geri qaytarma edildi', type: 'warning' as const },
    };

    const config = typeMap[type];

    return this.createNotification({
      type: config.type,
      category: 'transaction',
      title: config.title,
      message: `${amount} ₼ məbləğində ${type === 'payment_received' ? 'ödəniş alındı' : type === 'payment_failed' ? 'ödəniş uğursuz oldu' : 'geri qaytarma edildi'}`,
      link: '/transactions',
      metadata: {
        transactionId,
        userId,
        amount,
        action: `transaction.${type}`,
        priority: type === 'payment_failed' ? 'high' : 'normal',
      },
    });
  }
}
