import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import {
  CustomerNotification,
  CustomerNotificationType,
  CustomerNotificationCategory,
  CustomerNotificationPriority,
  Customer,
} from '@apartments/database';
import { NotificationService } from './notification.service';

import { publicSiteOrigin } from '../config/public-urls';
import { getErrorMessage } from '../common/types/errors.types';
export interface CreateNotificationDto {
  customerId: string;
  type: CustomerNotificationType;
  category: CustomerNotificationCategory;
  priority?: CustomerNotificationPriority;
  titleAz: string;
  titleRu?: string;
  titleEn?: string;
  messageAz: string;
  messageRu?: string;
  messageEn?: string;
  link?: string;
  metadata?: Record<string, unknown>;
  sendEmail?: boolean;
  sendSms?: boolean;
}

@Injectable()
export class CustomerNotificationService {
  private readonly logger = new Logger(CustomerNotificationService.name);

  constructor(
    @InjectRepository(CustomerNotification)
    private readonly notificationRepository: Repository<CustomerNotification>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly emailNotificationService: NotificationService,
  ) {}

  /**
   * Create an in-app notification for a customer
   */
  async create(dto: CreateNotificationDto): Promise<CustomerNotification> {
    const notification = this.notificationRepository.create({
      customerId: dto.customerId,
      type: dto.type,
      category: dto.category,
      priority: dto.priority || CustomerNotificationPriority.NORMAL,
      titleAz: dto.titleAz,
      titleRu: dto.titleRu,
      titleEn: dto.titleEn,
      messageAz: dto.messageAz,
      messageRu: dto.messageRu,
      messageEn: dto.messageEn,
      link: dto.link,
      metadata: dto.metadata,
    });

    const saved = await this.notificationRepository.save(notification);

    // Send email if requested
    if (dto.sendEmail) {
      await this.sendEmailForNotification(saved);
    }

    // TODO: Send SMS if requested (future implementation)
    if (dto.sendSms) {
      this.logger.log(`SMS notification queued for customer ${dto.customerId}`);
      // Will be implemented when SMS service is ready
    }

    this.logger.log(`Notification created: ${dto.type} for customer ${dto.customerId}`);
    return saved;
  }

  /**
   * Get all notifications for a customer
   */
  async getCustomerNotifications(
    customerId: string,
    options?: {
      unreadOnly?: boolean;
      category?: CustomerNotificationCategory;
      limit?: number;
      offset?: number;
    },
  ): Promise<{ notifications: CustomerNotification[]; total: number; unreadCount: number }> {
    const where: { customerId: string; read?: boolean; category?: CustomerNotificationCategory } = {
      customerId,
    };

    if (options?.unreadOnly) {
      where.read = false;
    }

    if (options?.category) {
      where.category = options.category;
    }

    const [notifications, total] = await this.notificationRepository.findAndCount({
      where,
      order: { createdAt: 'DESC' },
      take: options?.limit || 50,
      skip: options?.offset || 0,
    });

    const unreadCount = await this.notificationRepository.count({
      where: { customerId, read: false },
    });

    return { notifications, total, unreadCount };
  }

  /**
   * Get unread notification count
   */
  async getUnreadCount(customerId: string): Promise<number> {
    return this.notificationRepository.count({
      where: { customerId, read: false },
    });
  }

  /**
   * Mark a notification as read
   */
  async markAsRead(
    notificationId: string,
    customerId: string,
  ): Promise<CustomerNotification | null> {
    const notification = await this.notificationRepository.findOne({
      where: { id: notificationId, customerId },
    });

    if (!notification) {
      return null;
    }

    notification.read = true;
    notification.readAt = new Date();
    return this.notificationRepository.save(notification);
  }

  /**
   * Mark all notifications as read for a customer
   */
  async markAllAsRead(customerId: string): Promise<number> {
    const result = await this.notificationRepository.update(
      { customerId, read: false },
      { read: true, readAt: new Date() },
    );
    return result.affected || 0;
  }

  /**
   * Delete old notifications (cleanup job)
   */
  async deleteOldNotifications(daysOld: number = 90): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await this.notificationRepository.delete({
      createdAt: LessThan(cutoffDate),
      read: true,
    });

    if (result.affected && result.affected > 0) {
      this.logger.log(`Deleted ${result.affected} old notifications`);
    }

    return result.affected || 0;
  }

  /**
   * Send email for a notification
   */
  private async sendEmailForNotification(notification: CustomerNotification): Promise<void> {
    try {
      const customer = await this.customerRepository.findOne({
        where: { id: notification.customerId },
      });

      const email = customer?.profileData?.email;
      if (!email) {
        this.logger.warn(`Cannot send email: No email for customer ${notification.customerId}`);
        return;
      }

      await this.emailNotificationService.sendEmail({
        to: email,
        subject: notification.titleAz,
        body: notification.messageAz,
        html: this.generateEmailHtml(notification),
      });

      notification.emailSent = true;
      notification.emailSentAt = new Date();
      await this.notificationRepository.save(notification);
    } catch (error: unknown) {
      this.logger.error(`Error sending email for notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Generate HTML email from notification
   */
  private generateEmailHtml(notification: CustomerNotification): string {
    const linkHtml = notification.link
      ? `<a href="${publicSiteOrigin()}${notification.link}"
           style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 15px;">
           Daha ətraflı
         </a>`
      : '';

    return `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #1f2937;">${notification.titleAz}</h2>
        <p style="color: #4b5563; line-height: 1.6;">${notification.messageAz}</p>
        ${linkHtml}
        <p style="margin-top: 30px; color: #9ca3af; font-size: 12px;">Bu bildiriş avtomatik göndərilib.</p>
      </div>
    `;
  }

  // ============ Convenience methods for common notification types ============

  /**
   * Notify user about business request submission
   */
  async notifyBusinessRequestSubmitted(customerId: string, companyName: string): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.BUSINESS_REQUEST_SUBMITTED,
      category: CustomerNotificationCategory.BUSINESS,
      titleAz: 'Müraciətiniz qəbul edildi',
      messageAz: `"${companyName}" üçün biznes müraciətiniz qəbul edildi. Baxılması 1-3 iş günü çəkə bilər.`,
      link: '/cabinet?tab=business',
      metadata: { companyName },
    });
  }

  /**
   * Notify user about business request approval
   */
  async notifyBusinessRequestApproved(
    customerId: string,
    companyName: string,
    entityType: 'agency' | 'residential_complex' | 'individual_agent',
  ): Promise<void> {
    const entityName =
      entityType === 'agency'
        ? 'Agentlik'
        : entityType === 'residential_complex'
          ? 'Yaşayış Kompleksi'
          : 'Fərdi agent';
    const messageAz =
      entityType === 'individual_agent'
        ? `Təbrik edirik! Fərdi agent müraciətiniz təsdiqləndi. İndi paket alıb elanlar yerləşdirə bilərsiniz (Vasitəçi kimi).`
        : `Təbrik edirik! "${companyName}" üçün ${entityName} müraciətiniz təsdiqləndi. İndi biznes səhifənizi idarə edə bilərsiniz.`;
    await this.create({
      customerId,
      type: CustomerNotificationType.BUSINESS_REQUEST_APPROVED,
      category: CustomerNotificationCategory.BUSINESS,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Müraciətiniz təsdiqləndi',
      messageAz,
      link: '/cabinet?tab=business',
      metadata: { companyName, entityType },
      sendEmail: true,
    });
  }

  /**
   * Notify user about business request rejection
   */
  async notifyBusinessRequestRejected(
    customerId: string,
    companyName: string,
    reason?: string,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.BUSINESS_REQUEST_REJECTED,
      category: CustomerNotificationCategory.BUSINESS,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Müraciətiniz imtina edildi',
      messageAz: `Təəssüf ki, "${companyName}" üçün müraciətiniz imtina edildi.${reason ? ` Səbəb: ${reason}` : ''}`,
      link: '/cabinet?tab=business',
      metadata: { companyName, reason },
      sendEmail: true,
    });
  }

  /**
   * Notify user that entity is ready for review
   */
  async notifyEntityReadyForReview(
    customerId: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex',
  ): Promise<void> {
    const typeName = entityType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi';
    await this.create({
      customerId,
      type: CustomerNotificationType.ENTITY_READY_FOR_REVIEW,
      category: CustomerNotificationCategory.BUSINESS,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: `${typeName} səhifəniz hazırdır`,
      messageAz: `"${entityName}" səhifəniz admin tərəfindən yaradıldı. Zəhmət olmasa nəzərdən keçirin və dərc edin.`,
      link: '/cabinet?tab=business',
      metadata: { entityName, entityType },
      sendEmail: true,
    });
  }

  /**
   * Notify user about package purchase
   */
  async notifyPackagePurchased(
    customerId: string,
    packageName: string,
    price: number,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.PACKAGE_PURCHASED,
      category: CustomerNotificationCategory.PACKAGE,
      titleAz: 'Paket satın alındı',
      messageAz: `"${packageName}" paketi uğurla satın alındı. Qiymət: ${price} ₼`,
      link: '/cabinet?tab=packages',
      metadata: { packageName, price },
    });
  }

  /**
   * Notify user about package activation
   */
  async notifyPackageActivated(
    customerId: string,
    packageName: string,
    expiresAt: Date,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.PACKAGE_ACTIVATED,
      category: CustomerNotificationCategory.PACKAGE,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Paket aktivləşdirildi',
      messageAz: `"${packageName}" paketi aktivləşdirildi. Bitmə tarixi: ${expiresAt.toLocaleDateString('az-AZ')}`,
      link: '/cabinet?tab=packages',
      metadata: { packageName, expiresAt: expiresAt.toISOString() },
      sendEmail: true,
    });
  }

  /**
   * Notify user about package expiring soon
   */
  async notifyPackageExpiringSoon(
    customerId: string,
    packageName: string,
    daysRemaining: number,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.PACKAGE_EXPIRING_SOON,
      category: CustomerNotificationCategory.PACKAGE,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Paket bitməyə yaxındır',
      messageAz: `"${packageName}" paketinin müddəti ${daysRemaining} gün sonra bitir. Yeniləmək üçün paketlər bölməsinə daxil olun.`,
      link: '/packages',
      metadata: { packageName, daysRemaining },
      sendEmail: true,
    });
  }

  /**
   * Notify user about balance top-up
   */
  async notifyBalanceToppedUp(
    customerId: string,
    amount: number,
    newBalance: number,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.BALANCE_TOPPED_UP,
      category: CustomerNotificationCategory.BALANCE,
      titleAz: 'Balans artırıldı',
      messageAz: `Hesabınıza ${amount} ₼ əlavə edildi. Cari balans: ${newBalance} ₼`,
      link: '/cabinet?tab=packages',
      metadata: { amount, newBalance },
    });
  }

  /**
   * Notify user about listing approval
   */
  async notifyListingApproved(
    customerId: string,
    listingId: string,
    listingTitle: string,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.LISTING_APPROVED,
      category: CustomerNotificationCategory.LISTING,
      titleAz: 'Elan təsdiqləndi',
      messageAz: `"${listingTitle}" elanınız təsdiqləndi və saytda dərc olundu.`,
      link: `/listings/${listingId}`,
      metadata: { listingId, listingTitle },
      sendEmail: true,
    });
  }

  /**
   * Notify user about listing rejection
   */
  async notifyListingRejected(
    customerId: string,
    listingId: string,
    listingTitle: string,
    reason: string,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.LISTING_REJECTED,
      category: CustomerNotificationCategory.LISTING,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Elan imtina edildi',
      messageAz: `"${listingTitle}" elanınız imtina edildi. Səbəb: ${reason}`,
      link: `/cabinet`,
      metadata: { listingId, listingTitle, reason },
      sendEmail: true,
    });
  }

  /**
   * Send welcome notification to new users
   */
  async notifyWelcome(customerId: string, userName?: string): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.WELCOME,
      category: CustomerNotificationCategory.SYSTEM,
      titleAz: 'Xoş gəldiniz!',
      messageAz: `${userName ? `Hörmətli ${userName}, ` : ''}Platformamıza xoş gəldiniz! Elan yerləşdirmək və digər xidmətlərdən yararlanmaq üçün kabinetinizə daxil olun.`,
      link: '/cabinet',
      metadata: { userName },
    });
  }

  // ============ Agency notification methods ============

  /**
   * Notify user that they received an invitation from an agency
   */
  async notifyAgencyInvitationReceived(
    customerId: string,
    agencyName: string,
    message?: string,
  ): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.AGENCY_INVITATION_RECEIVED,
      category: CustomerNotificationCategory.AGENCY,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Agentlikdən dəvət aldınız',
      messageAz: `"${agencyName}" agentliyi sizi üzv olmağa dəvət edir.${message ? ` Mesaj: ${message}` : ''}`,
      link: '/cabinet?tab=join-requests',
      metadata: { agencyName, message },
      sendEmail: true,
    });
  }

  /**
   * Notify agency owner that a user accepted their invitation
   */
  async notifyAgencyInvitationAccepted(
    ownerId: string,
    agencyName: string,
    userName: string,
    userPhone: string,
  ): Promise<void> {
    await this.create({
      customerId: ownerId,
      type: CustomerNotificationType.AGENCY_INVITATION_ACCEPTED,
      category: CustomerNotificationCategory.AGENCY,
      titleAz: 'Dəvət qəbul edildi',
      messageAz: `${userName || userPhone} dəvətinizi qəbul etdi və "${agencyName}" agentliyinə qoşuldu.`,
      link: '/cabinet?tab=business',
      metadata: { agencyName, userName, userPhone },
    });
  }

  /**
   * Notify agency owner that a user rejected their invitation
   */
  async notifyAgencyInvitationRejected(
    ownerId: string,
    agencyName: string,
    userName: string,
    userPhone: string,
  ): Promise<void> {
    await this.create({
      customerId: ownerId,
      type: CustomerNotificationType.AGENCY_INVITATION_REJECTED,
      category: CustomerNotificationCategory.AGENCY,
      titleAz: 'Dəvət imtina edildi',
      messageAz: `${userName || userPhone} "${agencyName}" agentliyinə qoşulmaq dəvətini imtina etdi.`,
      link: '/cabinet?tab=business',
      metadata: { agencyName, userName, userPhone },
    });
  }

  /**
   * Notify agency owner that a user requested to join their agency
   */
  async notifyAgencyJoinRequestReceived(
    ownerId: string,
    agencyName: string,
    userName: string,
    userPhone: string,
    message?: string,
  ): Promise<void> {
    await this.create({
      customerId: ownerId,
      type: CustomerNotificationType.AGENCY_JOIN_REQUEST_RECEIVED,
      category: CustomerNotificationCategory.AGENCY,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Yeni qoşulma müraciəti',
      messageAz: `${userName || userPhone} "${agencyName}" agentliyinə qoşulmaq üçün müraciət göndərdi.${message ? ` Mesaj: ${message}` : ''}`,
      link: '/cabinet?tab=business',
      metadata: { agencyName, userName, userPhone, message },
      sendEmail: true,
    });
  }

  /**
   * Notify user that their join request was approved
   */
  async notifyAgencyJoinRequestApproved(customerId: string, agencyName: string): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.AGENCY_JOIN_REQUEST_APPROVED,
      category: CustomerNotificationCategory.AGENCY,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Müraciətiniz qəbul edildi',
      messageAz: `"${agencyName}" agentliyinə qoşulmaq müraciətiniz qəbul edildi. İndi agentliyin üzvüsünüz!`,
      link: '/cabinet?tab=business',
      metadata: { agencyName },
      sendEmail: true,
    });
  }

  /**
   * Notify user that their join request was rejected
   */
  async notifyAgencyJoinRequestRejected(customerId: string, agencyName: string): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.AGENCY_JOIN_REQUEST_REJECTED,
      category: CustomerNotificationCategory.AGENCY,
      titleAz: 'Müraciətiniz imtina edildi',
      messageAz: `"${agencyName}" agentliyinə qoşulmaq müraciətiniz imtina edildi.`,
      link: '/cabinet',
      metadata: { agencyName },
    });
  }

  /**
   * Notify user that they were removed from an agency
   */
  async notifyAgencyMemberRemoved(customerId: string, agencyName: string): Promise<void> {
    await this.create({
      customerId,
      type: CustomerNotificationType.AGENCY_MEMBER_REMOVED,
      category: CustomerNotificationCategory.AGENCY,
      priority: CustomerNotificationPriority.HIGH,
      titleAz: 'Agentlikdən çıxarıldınız',
      messageAz: `"${agencyName}" agentliyindən çıxarıldınız.`,
      link: '/cabinet',
      metadata: { agencyName },
      sendEmail: true,
    });
  }

  /**
   * Notify agency owner that a member left
   */
  async notifyAgencyMemberLeft(
    ownerId: string,
    agencyName: string,
    memberName: string,
    memberPhone: string,
  ): Promise<void> {
    await this.create({
      customerId: ownerId,
      type: CustomerNotificationType.AGENCY_MEMBER_LEFT,
      category: CustomerNotificationCategory.AGENCY,
      titleAz: 'Üzv agentlikdən ayrıldı',
      messageAz: `${memberName || memberPhone} "${agencyName}" agentliyindən ayrıldı.`,
      link: '/cabinet?tab=business',
      metadata: { agencyName, memberName, memberPhone },
    });
  }
}
