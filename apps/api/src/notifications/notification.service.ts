import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, Customer } from '@apartments/database';

export interface EmailNotification {
  to: string;
  subject: string;
  body: string;
  html?: string;
}

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Listing)
    private listingRepository: Repository<Listing>,
    @InjectRepository(Customer)
    private customerRepository: Repository<Customer>,
  ) {}

  /**
   * Send notification when listing is approved
   */
  async sendListingApprovedNotification(listingId: string): Promise<void> {
    try {
      const listing = await this.listingRepository.findOne({
        where: { id: listingId },
        relations: ['owner'],
      });

      if (!listing || !listing.owner) {
        this.logger.warn(`Cannot send notification: Listing ${listingId} or owner not found`);
        return;
      }

      const email = listing.owner.profileData?.email;
      if (!email) {
        this.logger.warn(`Cannot send notification: No email for user ${listing.owner.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: email,
        subject: 'Elanınız təsdiqləndi - Your listing has been approved',
        body: `Hörmətli istifadəçi,

Elanınız "${listing.title}" uğurla təsdiqləndi və indi saytda dərc olunub.

Elan nömrəsi: ${listing.id}
Qiymət: ${listing.price} ₼

Elanı görmək üçün: ${process.env.PUBLIC_URL || 'http://localhost:9004'}/listings/${listing.id}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Elanınız təsdiqləndi ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${listing.title}</strong>" uğurla təsdiqləndi və indi saytda dərc olunub.</p>
            <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Elan nömrəsi:</strong> ${listing.id}</p>
              <p><strong>Qiymət:</strong> ${listing.price} ₼</p>
            </div>
            <a href="${process.env.PUBLIC_URL || 'http://localhost:9004'}/listings/${listing.id}"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Elanı görmək
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
    } catch (error) {
      this.logger.error(`Error sending listing approved notification: ${error.message}`);
    }
  }

  /**
   * Send notification when listing is rejected
   */
  async sendListingRejectedNotification(listingId: string, reason: string): Promise<void> {
    try {
      const listing = await this.listingRepository.findOne({
        where: { id: listingId },
        relations: ['owner'],
      });

      if (!listing || !listing.owner) {
        this.logger.warn(`Cannot send notification: Listing ${listingId} or owner not found`);
        return;
      }

      const email = listing.owner.profileData?.email;
      if (!email) {
        this.logger.warn(`Cannot send notification: No email for user ${listing.owner.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: email,
        subject: 'Elanınız rədd edildi - Your listing was rejected',
        body: `Hörmətli istifadəçi,

Təəssüf ki, elanınız "${listing.title}" rədd edildi.

Səbəb: ${reason}

Elan nömrəsi: ${listing.id}

Zəhmət olmasa elanınızı yenidən nəzərdən keçirin və düzəliş edərək yenidən göndərin.

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Elanınız rədd edildi ❌</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Təəssüf ki, elanınız "<strong>${listing.title}</strong>" rədd edildi.</p>
            <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Səbəb:</strong> ${reason}</p>
            </div>
            <p>Zəhmət olmasa elanınızı yenidən nəzərdən keçirin və düzəliş edərək yenidən göndərin.</p>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
    } catch (error) {
      this.logger.error(`Error sending listing rejected notification: ${error.message}`);
    }
  }

  /**
   * Send notification when listing is about to expire
   */
  async sendListingExpiringNotification(listingId: string, daysRemaining: number): Promise<void> {
    try {
      const listing = await this.listingRepository.findOne({
        where: { id: listingId },
        relations: ['owner'],
      });

      if (!listing || !listing.owner) {
        this.logger.warn(`Cannot send notification: Listing ${listingId} or owner not found`);
        return;
      }

      const email = listing.owner.profileData?.email;
      if (!email) {
        this.logger.warn(`Cannot send notification: No email for user ${listing.owner.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: email,
        subject: `Elanınızın müddəti bitir - ${daysRemaining} gün qalıb`,
        body: `Hörmətli istifadəçi,

Elanınız "${listing.title}" ${daysRemaining} gün sonra bitir.

Elan nömrəsi: ${listing.id}
Qiymət: ${listing.price} ₼

Elanınızı yeniləmək üçün:
${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f59e0b;">Elanınızın müddəti bitir ⏰</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${listing.title}</strong>" <strong>${daysRemaining} gün</strong> sonra bitir.</p>
            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <p><strong>Elan nömrəsi:</strong> ${listing.id}</p>
              <p><strong>Qiymət:</strong> ${listing.price} ₼</p>
              <p><strong>Bitmə tarixi:</strong> ${listing.expiresAt ? new Date(listing.expiresAt).toLocaleDateString('az-AZ') : 'N/A'}</p>
            </div>
            <a href="${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet"
               style="display: inline-block; background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Elanı yenilə
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
    } catch (error) {
      this.logger.error(`Error sending listing expiring notification: ${error.message}`);
    }
  }

  /**
   * Send notification when promotion expires
   */
  async sendPromotionExpiredNotification(listingId: string, promotionType: string): Promise<void> {
    try {
      const listing = await this.listingRepository.findOne({
        where: { id: listingId },
        relations: ['owner'],
      });

      if (!listing || !listing.owner) {
        this.logger.warn(`Cannot send notification: Listing ${listingId} or owner not found`);
        return;
      }

      const email = listing.owner.profileData?.email;
      if (!email) {
        this.logger.warn(`Cannot send notification: No email for user ${listing.owner.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: email,
        subject: 'Premium xidmətin müddəti bitdi - Promotion expired',
        body: `Hörmətli istifadəçi,

Elanınız "${listing.title}" üçün "${promotionType}" premium xidmətin müddəti bitdi.

Elan nömrəsi: ${listing.id}

Premium xidməti yeniləmək üçün:
${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #6b7280;">Premium xidmətin müddəti bitdi</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${listing.title}</strong>" üçün "<strong>${promotionType}</strong>" premium xidmətin müddəti bitdi.</p>
            <a href="${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Premium xidməti yenilə
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
    } catch (error) {
      this.logger.error(`Error sending promotion expired notification: ${error.message}`);
    }
  }

  /**
   * Internal method to send email
   * In production, integrate with email service provider (SendGrid, AWS SES, etc.)
   */
  private async sendEmail(notification: EmailNotification): Promise<void> {
    // TODO: In production, integrate with actual email service
    // For now, just log the notification
    this.logger.log(`Email notification would be sent to: ${notification.to}`);
    this.logger.log(`Subject: ${notification.subject}`);
    this.logger.debug(`Body: ${notification.body}`);

    // Example integration with SendGrid (commented out):
    /*
    const sgMail = require('@sendgrid/mail');
    sgMail.setApiKey(process.env.SENDGRID_API_KEY);

    await sgMail.send({
      to: notification.to,
      from: process.env.FROM_EMAIL || 'noreply@apartments.az',
      subject: notification.subject,
      text: notification.body,
      html: notification.html || notification.body,
    });
    */

    // Example integration with AWS SES (commented out):
    /*
    const AWS = require('aws-sdk');
    const ses = new AWS.SES({ region: 'us-east-1' });

    await ses.sendEmail({
      Source: process.env.FROM_EMAIL || 'noreply@apartments.az',
      Destination: { ToAddresses: [notification.to] },
      Message: {
        Subject: { Data: notification.subject },
        Body: {
          Text: { Data: notification.body },
          Html: { Data: notification.html || notification.body },
        },
      },
    }).promise();
    */
  }
}
