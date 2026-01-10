import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminNotification, NotificationType, NotificationCategory } from '@apartments/database';

export interface CreateAdminNotificationDto {
  adminUserId?: string; // null = for all admins
  type: NotificationType;
  category?: NotificationCategory;
  title: string;
  message: string;
  link?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class AdminNotificationService {
  private readonly logger = new Logger(AdminNotificationService.name);

  constructor(
    @InjectRepository(AdminNotification)
    private notificationRepository: Repository<AdminNotification>,
  ) {}

  /**
   * Create a new admin notification
   */
  async createNotification(dto: CreateAdminNotificationDto): Promise<AdminNotification> {
    const notification = this.notificationRepository.create({
      adminUserId: dto.adminUserId || null,
      type: dto.type,
      category: dto.category,
      title: dto.title,
      message: dto.message,
      link: dto.link,
      metadata: dto.metadata,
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
      
      this.logger.debug(`Query result: Found ${notifications.length} notifications (total: ${total}) for admin ${adminUserId || 'all'}`);

      return { notifications, total };
    } catch (error: any) {
      this.logger.error(`Error getting notifications for admin ${adminUserId}:`, error);
      // If table doesn't exist, return empty array instead of throwing
      if (error.message?.includes('does not exist') || error.message?.includes('relation') || error.code === '42P01') {
        this.logger.warn('Admin notifications table does not exist. Returning empty array.');
        return { notifications: [], total: 0 };
      }
      throw error;
    }
  }

  /**
   * Get unread count for a specific admin user
   */
  async getUnreadCount(adminUserId?: string): Promise<number> {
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

      return await queryBuilder.getCount();
    } catch (error: any) {
      this.logger.error(`Error getting unread count for admin ${adminUserId}:`, error);
      // If table doesn't exist, return 0 instead of throwing
      if (error.message?.includes('does not exist') || error.message?.includes('relation') || error.code === '42P01') {
        this.logger.warn('Admin notifications table does not exist. Returning 0.');
        return 0;
      }
      throw error;
    }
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
  async notifyNewListing(listingId: string, listingTitle: string, ownerId: string): Promise<AdminNotification> {
    const notification = await this.createNotification({
      adminUserId: null, // Explicitly set to null for all admins
      type: 'info',
      category: 'listing',
      title: 'Yeni elan göndərildi',
      message: `"${listingTitle}" adlı elan moderator təsdiqinə göndərildi`,
      link: `/listings/${listingId}`,
      metadata: {
        listingId,
        ownerId,
        action: 'listing.created',
      },
    });
    this.logger.log(`✅ Created notification for new listing ${listingId}: ${notification.id}`);
    return notification;
  }

  /**
   * Create notification for listing approval
   */
  async notifyListingApproved(listingId: string, listingTitle: string): Promise<AdminNotification> {
    return this.createNotification({
      type: 'success',
      category: 'listing',
      title: 'Elan təsdiqləndi',
      message: `"${listingTitle}" adlı elan təsdiqləndi`,
      link: `/listings/${listingId}`,
      metadata: {
        listingId,
        action: 'listing.approved',
      },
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
}

