import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, Customer, BusinessApplication } from '@apartments/database';
import { getErrorMessage } from '../common/types/errors.types';

export interface EmailNotification {
  to: string;
  subject: string;
  body: string;
  html?: string;
}

/**
 * Escape HTML special characters to prevent XSS in email templates
 */
function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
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
   * Send notification when business application is approved
   */
  async sendBusinessApplicationApprovedNotification(
    application: BusinessApplication,
    entityType: 'agency' | 'residential_complex' | 'individual_agent',
  ): Promise<void> {
    try {
      if (!application.email) {
        this.logger.warn(`Cannot send notification: No email for application ${application.id}`);
        return;
      }

      const entityName =
        entityType === 'agency'
          ? 'Agentlik'
          : entityType === 'residential_complex'
            ? 'Yaşayış Kompleksi'
            : 'Fərdi agent';
      const displayName = application.companyName || 'Fərdi agent';
      const dashboardUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet/business`;

      const listItems =
        entityType === 'individual_agent'
          ? '- Paket ala bilərsiniz\n- Elanlar yerləşdirə bilərsiniz (Vasitəçi kimi)'
          : `- ${entityName} səhifənizi redaktə edə bilərsiniz\n- Paket ala bilərsiniz\n- Elanlar yerləşdirə bilərsiniz`;

      const notification: EmailNotification = {
        to: application.email,
        subject: `Müraciətiniz təsdiqləndi - ${displayName}`,
        body: `Hörmətli ${application.name},

Təbrik edirik! "${displayName}" üçün ${entityName} müraciətiniz təsdiqləndi.

İndi siz:
${listItems}

Kabinete daxil olmaq üçün: ${dashboardUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Müraciətiniz təsdiqləndi ✅</h2>
            <p>Hörmətli <strong>${application.name}</strong>,</p>
            <p>Təbrik edirik! "<strong>${displayName}</strong>" üçün ${entityName} müraciətiniz təsdiqləndi.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <p><strong>İndi siz:</strong></p>
              <ul style="margin: 10px 0; padding-left: 20px;">
                ${entityType === 'individual_agent' ? '<li>Paket ala bilərsiniz</li><li>Elanlar yerləşdirə bilərsiniz (Vasitəçi kimi)</li>' : `<li>${entityName} səhifənizi redaktə edə bilərsiniz</li><li>Paket ala bilərsiniz</li><li>Elanlar yerləşdirə bilərsiniz</li>`}
              </ul>
            </div>
            <a href="${dashboardUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Business application approved notification sent to ${application.email}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending business application approved notification: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Send notification when business application is rejected
   */
  async sendBusinessApplicationRejectedNotification(
    application: BusinessApplication,
    rejectReason: string,
  ): Promise<void> {
    try {
      if (!application.email) {
        this.logger.warn(`Cannot send notification: No email for application ${application.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: application.email,
        subject: `Müraciətiniz imtina edildi - ${application.companyName}`,
        body: `Hörmətli ${application.name},

Təəssüf ki, "${application.companyName}" üçün müraciətiniz imtina edildi.

Səbəb: ${rejectReason}

Əlavə məlumat və ya suallarınız üçün bizimlə əlaqə saxlaya bilərsiniz.

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Müraciətiniz imtina edildi ❌</h2>
            <p>Hörmətli <strong>${application.name}</strong>,</p>
            <p>Təəssüf ki, "<strong>${application.companyName}</strong>" üçün müraciətiniz imtina edildi.</p>
            <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Səbəb:</strong></p>
              <p>${rejectReason}</p>
            </div>
            <p>Əlavə məlumat və ya suallarınız üçün bizimlə əlaqə saxlaya bilərsiniz.</p>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Business application rejected notification sent to ${application.email}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending business application rejected notification: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Send notification when admin sends a note to applicant
   */
  async sendBusinessApplicationNoteNotification(
    application: BusinessApplication,
    note: string,
  ): Promise<void> {
    try {
      if (!application.email) {
        this.logger.warn(`Cannot send notification: No email for application ${application.id}`);
        return;
      }

      const notification: EmailNotification = {
        to: application.email,
        subject: `Müraciətiniz haqqında qeyd - ${application.companyName}`,
        body: `Hörmətli ${application.name},

"${application.companyName}" üçün müraciətiniz haqqında yeni qeyd var:

${note}

Əlavə suallarınız varsa, bizimlə əlaqə saxlaya bilərsiniz.

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Müraciətiniz haqqında qeyd 📝</h2>
            <p>Hörmətli <strong>${application.name}</strong>,</p>
            <p>"<strong>${application.companyName}</strong>" üçün müraciətiniz haqqında yeni qeyd var:</p>
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
              <p>${note}</p>
            </div>
            <p>Əlavə suallarınız varsa, bizimlə əlaqə saxlaya bilərsiniz.</p>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Business application note notification sent to ${application.email}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending business application note notification: ${getErrorMessage(error)}`,
      );
    }
  }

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
        subject: 'Elanınız təsdiqləndi',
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
    } catch (error: unknown) {
      this.logger.error(`Error sending listing approved notification: ${getErrorMessage(error)}`);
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
        subject: 'Elanınız imtina edildi',
        body: `Hörmətli istifadəçi,

Təəssüf ki, elanınız "${listing.title}" imtina edildi.

Səbəb: ${reason}

Elan nömrəsi: ${listing.id}

Zəhmət olmasa elanınızı yenidən nəzərdən keçirin və düzəliş edərək yenidən göndərin.

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Elanınız imtina edildi ❌</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Təəssüf ki, elanınız "<strong>${listing.title}</strong>" imtina edildi.</p>
            <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Səbəb:</strong> ${reason}</p>
            </div>
            <p>Zəhmət olmasa elanınızı yenidən nəzərdən keçirin və düzəliş edərək yenidən göndərin.</p>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
    } catch (error: unknown) {
      this.logger.error(`Error sending listing rejected notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when listing is approved but payment is required (bina.az flow)
   * Link to cabinet to top up and pay for listing
   */
  async sendListingPaymentRequiredNotification(listingId: string, amountAz: number): Promise<void> {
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
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;
      const paymentPendingUrl = `${cabinetUrl}?tab=listings&filter=payment_pending`;
      const addBalanceUrl = paymentPendingUrl;

      const notification: EmailNotification = {
        to: email || '',
        subject: `Elanınız təsdiqləndi – dərc üçün ${amountAz} AZN ödəyin`,
        body: `Hörmətli istifadəçi,

Elanınız "${listing.title}" təsdiqləndi. Dərc etmək üçün ${amountAz} AZN ödəyin.

Balansı artırmaq: ${addBalanceUrl}
Ödəniş gözləyən elanlar: ${paymentPendingUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Elanınız təsdiqləndi ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${listing.title}</strong>" təsdiqləndi. Saytda dərc etmək üçün <strong>${amountAz} AZN</strong> ödəyin.</p>
            <div style="background: #eff6ff; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
              <p><strong>Ödəniş məbləği:</strong> ${amountAz} AZN</p>
            </div>
            <a href="${addBalanceUrl}"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Balansı artır
            </a>
            <p style="margin-top: 20px;"><a href="${paymentPendingUrl}">Ödəniş gözləyən elanlar</a></p>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      if (email) {
        await this.sendEmail(notification);
        this.logger.log(`Payment required notification sent for listing ${listingId}`);
      }
    } catch (error: unknown) {
      this.logger.error(
        `Error sending listing payment required notification: ${getErrorMessage(error)}`,
      );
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
    } catch (error: unknown) {
      this.logger.error(`Error sending listing expiring notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when admin gifts a free promotion
   */
  async sendFreePromotionGiftNotification(
    listingId: string,
    promotionType: string,
    durationDays: number,
  ): Promise<void> {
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

      const promotionNames: Record<string, string> = {
        highlight: 'Vurğulanmış Elan',
        featured: 'Seçilmiş Elan',
        top_placement: 'Ən Yuxarı Yerləşdirmə',
      };

      const promotionName = promotionNames[promotionType] || promotionType;
      const listingUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/listings/${listing.id}`;

      const notification: EmailNotification = {
        to: email,
        subject: `Hədiyyə: ${promotionName} xidməti aktivləşdirildi`,
        body: `Hörmətli istifadəçi,

Təbrik edirik! Elanınız "${listing.title}" üçün "${promotionName}" premium xidməti hədiyyə olaraq aktivləşdirildi.

Xidmət müddəti: ${durationDays} gün

Elan nömrəsi: ${listing.id}

Elanı görmək üçün: ${listingUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Hədiyyə: Premium xidmət aktivləşdirildi 🎁</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Təbrik edirik! Elanınız "<strong>${listing.title}</strong>" üçün "<strong>${promotionName}</strong>" premium xidməti hədiyyə olaraq aktivləşdirildi.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <p><strong>Xidmət:</strong> ${promotionName}</p>
              <p><strong>Müddət:</strong> ${durationDays} gün</p>
              <p><strong>Elan nömrəsi:</strong> ${listing.id}</p>
            </div>
            <a href="${listingUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Elanı görmək
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Free promotion gift notification sent to ${email} for listing ${listingId}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending free promotion gift notification: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Send notification when package is about to expire
   */
  async sendPackageExpiringNotification(
    email: string,
    packageName: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex' | 'individual_agent',
    daysRemaining: number,
    expiryDate: Date,
  ): Promise<void> {
    try {
      const entityTypeName =
        entityType === 'agency'
          ? 'Agentlik'
          : entityType === 'residential_complex'
            ? 'Yaşayış Kompleksi'
            : 'Fərdi agent';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedDate = expiryDate.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const urgencyColor =
        daysRemaining === 1 ? '#dc2626' : daysRemaining === 3 ? '#f59e0b' : '#2563eb';
      const urgencyBg =
        daysRemaining === 1 ? '#fee2e2' : daysRemaining === 3 ? '#fef3c7' : '#dbeafe';

      const notification: EmailNotification = {
        to: email,
        subject: `Paketinizin müddəti bitir - ${daysRemaining} gün qalıb`,
        body: `Hörmətli istifadəçi,

"${entityName}" üçün "${packageName}" paketinizin müddəti ${daysRemaining} gün sonra (${formattedDate}) bitir.

Paketin bitməsi ilə:
${entityType !== 'individual_agent' ? '- Xidmət balansınız sıfırlanacaq\n' : ''}- Paket endirimləri dayandırılacaq
${entityType === 'agency' || entityType === 'individual_agent' ? '- Elan limiti sıfırlanacaq' : ''}

Paketi yeniləmək üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${urgencyColor};">Paketinizin müddəti bitir ⏰</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${entityName}</strong>" (${entityTypeName}) üçün "<strong>${packageName}</strong>" paketinizin müddəti <strong>${daysRemaining} gün</strong> sonra bitir.</p>
            <div style="background: ${urgencyBg}; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${urgencyColor};">
              <p><strong>Bitmə tarixi:</strong> ${formattedDate}</p>
              <p><strong>Qalan gün:</strong> ${daysRemaining}</p>
            </div>
            <p><strong>Paketin bitməsi ilə:</strong></p>
            <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280;">
              ${entityType !== 'individual_agent' ? '<li>Xidmət balansınız sıfırlanacaq</li>' : ''}
              <li>Paket endirimləri dayandırılacaq</li>
              ${entityType === 'agency' || entityType === 'individual_agent' ? '<li>Elan limiti sıfırlanacaq</li>' : ''}
            </ul>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: ${urgencyColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Paketi yenilə
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Package expiring notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending package expiring notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when business trial is expiring
   */
  async sendTrialExpiringNotification(
    email: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex',
    daysRemaining: number,
    expiryDate: Date,
    quotaUsed: number,
    quotaTotal: number,
  ): Promise<void> {
    try {
      const entityTypeName = entityType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedDate = expiryDate.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const urgencyColor = daysRemaining === 1 ? '#dc2626' : '#f59e0b';
      const urgencyBg = daysRemaining === 1 ? '#fee2e2' : '#fef3c7';

      const notification: EmailNotification = {
        to: email,
        subject: `Sınaq müddətiniz bitir - ${daysRemaining} gün qalıb`,
        body: `Hörmətli istifadəçi,

"${entityName}" (${entityTypeName}) üçün sınaq müddətiniz ${daysRemaining} gün sonra (${formattedDate}) bitir.

Elan limiti: ${quotaUsed}/${quotaTotal} istifadə olunub.

Sınaq bitdikdən sonra:
- Yeni elan yerləşdirə bilməyəcəksiniz
- ${entityTypeName} səhifəniz deaktiv olacaq

Xidmətdən istifadəni davam etdirmək üçün paket alın: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${urgencyColor};">Sınaq müddətiniz bitir ⏰</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${entityName}</strong>" (${entityTypeName}) üçün sınaq müddətiniz <strong>${daysRemaining} gün</strong> sonra bitir.</p>
            <div style="background: ${urgencyBg}; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${urgencyColor};">
              <p><strong>Bitmə tarixi:</strong> ${formattedDate}</p>
              <p><strong>Qalan gün:</strong> ${daysRemaining}</p>
              <p><strong>Elan limiti:</strong> ${quotaUsed}/${quotaTotal} istifadə olunub</p>
            </div>
            <p><strong>Sınaq bitdikdən sonra:</strong></p>
            <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280;">
              <li>Yeni elan yerləşdirə bilməyəcəksiniz</li>
              <li>${entityTypeName} səhifəniz deaktiv olacaq</li>
            </ul>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: ${urgencyColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Paket al
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(
        `Trial expiring notification sent to ${email} (${daysRemaining} days remaining)`,
      );
    } catch (error: unknown) {
      this.logger.error(`Error sending trial expiring notification: ${getErrorMessage(error)}`);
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
        subject: 'Premium xidmətin müddəti bitdi',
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
    } catch (error: unknown) {
      this.logger.error(`Error sending promotion expired notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send welcome email to newly registered user
   */
  async sendWelcomeEmail(email: string, name: string, mobileNumber: string): Promise<void> {
    try {
      const safeName = escapeHtml(name);
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;

      const notification: EmailNotification = {
        to: email,
        subject: 'Apartments.az-a xoş gəlmisiniz!',
        body: `Hörmətli ${name},

Apartments.az platformasına qeydiyyatınız uğurla tamamlandı!

Telefon nömrəniz: ${mobileNumber}

İndi siz:
- Əmlak elanları yerləşdirə bilərsiniz
- Elanları axtarıb seçə bilərsiniz
- Biznes müraciəti göndərə bilərsiniz

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Apartments.az-a xoş gəlmisiniz! 🎉</h2>
            <p>Hörmətli <strong>${safeName}</strong>,</p>
            <p>Apartments.az platformasına qeydiyyatınız uğurla tamamlandı!</p>
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
              <p><strong>İndi siz:</strong></p>
              <ul style="margin: 10px 0; padding-left: 20px;">
                <li>Əmlak elanları yerləşdirə bilərsiniz</li>
                <li>Elanları axtarıb seçə bilərsiniz</li>
                <li>Biznes müraciəti göndərə bilərsiniz</li>
              </ul>
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Welcome email sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending welcome email: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when listing has expired
   */
  async sendListingExpiredNotification(
    email: string,
    listingTitle: string,
    listingId: string,
  ): Promise<void> {
    try {
      const safeTitle = escapeHtml(listingTitle);
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;

      const notification: EmailNotification = {
        to: email,
        subject: 'Elanınızın müddəti bitdi',
        body: `Hörmətli istifadəçi,

Elanınız "${listingTitle}" müddəti bitdi və artıq saytda görünmür.

Elan nömrəsi: ${listingId}

Elanınızı yeniləmək üçün kabinetə daxil olun: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #f59e0b;">Elanınızın müddəti bitdi ⏰</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${safeTitle}</strong>" müddəti bitdi və artıq saytda görünmür.</p>
            <div style="background: #fef3c7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #f59e0b;">
              <p><strong>Elan nömrəsi:</strong> ${listingId}</p>
            </div>
            <p>Elanınızı yenidən dərc etmək üçün kabinetdən yeniləyin.</p>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #f59e0b; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Elanı yenilə
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Listing expired notification sent to ${email} for listing ${listingId}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending listing expired notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when package is purchased
   */
  async sendPackagePurchasedNotification(
    email: string,
    packageName: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex' | 'individual_agent',
    price: number,
    durationDays: number,
    startDate: Date,
    endDate: Date,
  ): Promise<void> {
    try {
      const safeEntityName = escapeHtml(entityName);
      const safePackageName = escapeHtml(packageName);
      const entityTypeName =
        entityType === 'agency'
          ? 'Agentlik'
          : entityType === 'residential_complex'
            ? 'Yaşayış Kompleksi'
            : 'Fərdi agent';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedStart = startDate.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const formattedEnd = endDate.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const notification: EmailNotification = {
        to: email,
        subject: `Paket alındı - ${packageName}`,
        body: `Hörmətli istifadəçi,

"${entityName}" (${entityTypeName}) üçün "${packageName}" paketi uğurla alındı.

Məbləğ: ${price} AZN
Müddət: ${durationDays} gün
Başlanğıc: ${formattedStart}
Bitmə: ${formattedEnd}

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Paket uğurla alındı ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${safeEntityName}</strong>" (${entityTypeName}) üçün "<strong>${safePackageName}</strong>" paketi uğurla alındı.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <p><strong>Məbləğ:</strong> ${price} AZN</p>
              <p><strong>Müddət:</strong> ${durationDays} gün</p>
              <p><strong>Başlanğıc:</strong> ${formattedStart}</p>
              <p><strong>Bitmə:</strong> ${formattedEnd}</p>
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Paketi idarə et
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Package purchased notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending package purchased notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when package is activated
   */
  async sendPackageActivatedNotification(
    email: string,
    packageName: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex' | 'individual_agent',
    serviceBalance: number,
    listingBalance?: number,
  ): Promise<void> {
    try {
      const safeEntityName = escapeHtml(entityName);
      const safePackageName = escapeHtml(packageName);
      const entityTypeName =
        entityType === 'agency'
          ? 'Agentlik'
          : entityType === 'residential_complex'
            ? 'Yaşayış Kompleksi'
            : 'Fərdi agent';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;

      const balanceItems =
        entityType !== 'individual_agent'
          ? `<p><strong>Xidmət balansı:</strong> ${serviceBalance} AZN</p>${listingBalance ? `<p><strong>Elan limiti:</strong> ${listingBalance}</p>` : ''}`
          : listingBalance
            ? `<p><strong>Elan limiti:</strong> ${listingBalance}</p>`
            : '';

      const notification: EmailNotification = {
        to: email,
        subject: `Paketiniz aktivləşdirildi - ${packageName}`,
        body: `Hörmətli istifadəçi,

"${entityName}" (${entityTypeName}) üçün "${packageName}" paketi aktivləşdirildi.

${entityType !== 'individual_agent' ? `Xidmət balansı: ${serviceBalance} AZN\n` : ''}${listingBalance ? `Elan limiti: ${listingBalance}\n` : ''}

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Paketiniz aktivləşdirildi ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${safeEntityName}</strong>" (${entityTypeName}) üçün "<strong>${safePackageName}</strong>" paketi aktivləşdirildi.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              ${balanceItems}
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Package activated notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending package activated notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when promotion is purchased
   */
  async sendPromotionPurchasedNotification(
    email: string,
    listingTitle: string,
    promotionTypeName: string,
    price: number,
    startAt: Date,
    endAt: Date,
  ): Promise<void> {
    try {
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;
      const formattedStart = startAt.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });
      const formattedEnd = endAt.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const notification: EmailNotification = {
        to: email,
        subject: `Premium xidmət alındı - ${promotionTypeName}`,
        body: `Hörmətli istifadəçi,

Elanınız "${listingTitle}" üçün "${promotionTypeName}" premium xidməti uğurla aktivləşdirildi.

Məbləğ: ${price} AZN
Başlanğıc: ${formattedStart}
Bitmə: ${formattedEnd}

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Premium xidmət aktivləşdirildi ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Elanınız "<strong>${escapeHtml(listingTitle)}</strong>" üçün "<strong>${escapeHtml(promotionTypeName)}</strong>" premium xidməti uğurla aktivləşdirildi.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <p><strong>Məbləğ:</strong> ${price} AZN</p>
              <p><strong>Başlanğıc:</strong> ${formattedStart}</p>
              <p><strong>Bitmə:</strong> ${formattedEnd}</p>
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Promotion purchased notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending promotion purchased notification: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Send confirmation when balance is topped up
   */
  async sendBalanceTopUpConfirmation(
    email: string,
    amount: number,
    newBalance: number,
    transactionId: string,
  ): Promise<void> {
    try {
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;

      const notification: EmailNotification = {
        to: email,
        subject: `Balans artırıldı - ${amount} AZN`,
        body: `Hörmətli istifadəçi,

Şəxsi hesabınıza ${amount} AZN uğurla əlavə edildi.

Yeni balans: ${newBalance.toFixed(2)} AZN
Əməliyyat ID: ${transactionId}

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #16a34a;">Balans uğurla artırıldı ✅</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>Şəxsi hesabınıza <strong>${amount} AZN</strong> uğurla əlavə edildi.</p>
            <div style="background: #dcfce7; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #16a34a;">
              <p><strong>Əlavə edilən məbləğ:</strong> ${amount} AZN</p>
              <p><strong>Yeni balans:</strong> ${newBalance.toFixed(2)} AZN</p>
              <p><strong>Əməliyyat ID:</strong> ${transactionId}</p>
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #16a34a; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Balance top-up confirmation sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending balance top-up confirmation: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when trial period starts
   */
  async sendTrialStartedNotification(
    email: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex',
    trialEndAt: Date,
    listingQuota: number,
  ): Promise<void> {
    try {
      const entityTypeName = entityType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedEnd = trialEndAt.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const notification: EmailNotification = {
        to: email,
        subject: `Sınaq müddəti başladı - ${entityName}`,
        body: `Hörmətli istifadəçi,

"${entityName}" (${entityTypeName}) üçün sınaq müddəti başladı!

Sınaq müddəti: ${formattedEnd} tarixinə qədər
Elan limiti: ${listingQuota}

Sınaq müddəti bitdikdən sonra xidmətdən istifadəni davam etdirmək üçün paket alın.

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Sınaq müddəti başladı 🚀</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${escapeHtml(entityName)}</strong>" (${entityTypeName}) üçün sınaq müddəti başladı!</p>
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
              <p><strong>Sınaq müddəti:</strong> ${formattedEnd} tarixinə qədər</p>
              <p><strong>Elan limiti:</strong> ${listingQuota}</p>
            </div>
            <p>Sınaq müddəti bitdikdən sonra xidmətdən istifadəni davam etdirmək üçün paket alın.</p>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Paketlərə bax
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Trial started notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending trial started notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when trial expired and grace period started
   */
  async sendTrialExpiredNotification(
    email: string,
    entityName: string,
    entityType: 'agency' | 'residential_complex',
    gracePeriodEndAt: Date,
  ): Promise<void> {
    try {
      const entityTypeName = entityType === 'agency' ? 'Agentlik' : 'Yaşayış Kompleksi';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedGraceEnd = gracePeriodEndAt.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const notification: EmailNotification = {
        to: email,
        subject: `Sınaq müddəti bitdi - ${entityName}`,
        body: `Hörmətli istifadəçi,

"${entityName}" (${entityTypeName}) üçün sınaq müddəti bitdi.

Güzəşt müddəti: ${formattedGraceEnd} tarixinə qədər

Güzəşt müddəti ərzində:
- Yeni elan yerləşdirə bilməyəcəksiniz
- ${entityTypeName} səhifəniz hələ görünür

Güzəşt müddəti bitdikdən sonra ${entityTypeName.toLowerCase()} səhifəniz deaktiv olacaq.

Xidmətdən istifadəni davam etdirmək üçün paket alın: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Sınaq müddəti bitdi ⚠️</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${escapeHtml(entityName)}</strong>" (${entityTypeName}) üçün sınaq müddəti bitdi.</p>
            <div style="background: #fee2e2; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Güzəşt müddəti:</strong> ${formattedGraceEnd} tarixinə qədər</p>
            </div>
            <p><strong>Güzəşt müddəti ərzində:</strong></p>
            <ul style="margin: 10px 0; padding-left: 20px; color: #6b7280;">
              <li>Yeni elan yerləşdirə bilməyəcəksiniz</li>
              <li>${entityTypeName} səhifəniz hələ görünür</li>
            </ul>
            <p>Güzəşt müddəti bitdikdən sonra ${entityTypeName.toLowerCase()} səhifəniz deaktiv olacaq.</p>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #dc2626; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Paket al
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Trial expired notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(`Error sending trial expired notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Send notification when agency join request is received (to agency owner)
   */
  async sendAgencyJoinRequestNotification(
    email: string,
    agencyName: string,
    requesterName: string,
    message?: string,
  ): Promise<void> {
    try {
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=business`;

      const notification: EmailNotification = {
        to: email,
        subject: `Yeni üzvlük müraciəti - ${agencyName}`,
        body: `Hörmətli istifadəçi,

"${agencyName}" agentliyinə yeni üzvlük müraciəti daxil oldu.

Müraciət edən: ${requesterName}
${message ? `Mesaj: ${message}\n` : ''}

Müraciətə baxmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #2563eb;">Yeni üzvlük müraciəti 📋</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${escapeHtml(agencyName)}</strong>" agentliyinə yeni üzvlük müraciəti daxil oldu.</p>
            <div style="background: #dbeafe; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #2563eb;">
              <p><strong>Müraciət edən:</strong> ${escapeHtml(requesterName)}</p>
              ${message ? `<p><strong>Mesaj:</strong> ${escapeHtml(message)}</p>` : ''}
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: #2563eb; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Müraciətə bax
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(`Agency join request notification sent to ${email}`);
    } catch (error: unknown) {
      this.logger.error(
        `Error sending agency join request notification: ${getErrorMessage(error)}`,
      );
    }
  }

  /**
   * Send notification when agency join request is approved or rejected (to requester)
   */
  async sendAgencyJoinResultNotification(
    email: string,
    agencyName: string,
    approved: boolean,
  ): Promise<void> {
    try {
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet`;
      const statusText = approved ? 'təsdiqləndi' : 'imtina edildi';
      const statusColor = approved ? '#16a34a' : '#dc2626';
      const statusBg = approved ? '#dcfce7' : '#fee2e2';
      const statusIcon = approved ? '✅' : '❌';

      const notification: EmailNotification = {
        to: email,
        subject: `Üzvlük müraciətiniz ${statusText} - ${agencyName}`,
        body: `Hörmətli istifadəçi,

"${agencyName}" agentliyinə üzvlük müraciətiniz ${statusText}.

${approved ? 'İndi siz agentliyin üzvü kimi elanlar yerləşdirə bilərsiniz.' : 'Əlavə məlumat üçün agentlik ilə əlaqə saxlaya bilərsiniz.'}

Kabinetə daxil olmaq üçün: ${cabinetUrl}

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: ${statusColor};">Üzvlük müraciətiniz ${statusText} ${statusIcon}</h2>
            <p>Hörmətli istifadəçi,</p>
            <p>"<strong>${escapeHtml(agencyName)}</strong>" agentliyinə üzvlük müraciətiniz ${statusText}.</p>
            <div style="background: ${statusBg}; padding: 15px; border-radius: 8px; margin: 20px 0; border-left: 4px solid ${statusColor};">
              <p>${approved ? 'İndi siz agentliyin üzvü kimi elanlar yerləşdirə bilərsiniz.' : 'Əlavə məlumat üçün agentlik ilə əlaqə saxlaya bilərsiniz.'}</p>
            </div>
            <a href="${cabinetUrl}"
               style="display: inline-block; background: ${statusColor}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; margin-top: 10px;">
              Kabinetə daxil ol
            </a>
            <p style="margin-top: 30px; color: #6b7280;">Təşəkkürlər!</p>
          </div>
        `,
      };

      await this.sendEmail(notification);
      this.logger.log(
        `Agency join result (${approved ? 'approved' : 'rejected'}) notification sent to ${email}`,
      );
    } catch (error: unknown) {
      this.logger.error(`Error sending agency join result notification: ${getErrorMessage(error)}`);
    }
  }

  /**
   * Public method to send email
   * Supports SendGrid and AWS SES based on EMAIL_PROVIDER env variable
   */
  async sendEmail(notification: EmailNotification): Promise<void> {
    const provider = process.env.EMAIL_PROVIDER || 'log'; // 'sendgrid', 'ses', or 'log'

    try {
      switch (provider.toLowerCase()) {
        case 'sendgrid':
          await this.sendEmailViaSendGrid(notification);
          break;
        case 'ses':
          await this.sendEmailViaSES(notification);
          break;
        default:
          // Development mode - just log
          this.logger.log(`[EMAIL] To: ${notification.to}`);
          this.logger.log(`[EMAIL] Subject: ${notification.subject}`);
          this.logger.debug(`[EMAIL] Body: ${notification.body}`);
          this.logger.warn(
            'EMAIL_PROVIDER not configured. Email not sent. Set EMAIL_PROVIDER=sendgrid or ses',
          );
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to send email: ${getErrorMessage(error)}`);
      // Don't throw - we don't want to break the main flow if email fails
    }
  }

  /**
   * Send email via SendGrid
   * Required env vars: SENDGRID_API_KEY, FROM_EMAIL
   */
  private async sendEmailViaSendGrid(notification: EmailNotification): Promise<void> {
    const apiKey = process.env.SENDGRID_API_KEY;
    if (!apiKey) {
      throw new Error('SENDGRID_API_KEY not configured');
    }

    // Dynamic import to avoid requiring sendgrid in development
    const sgMail = await import('@sendgrid/mail');
    sgMail.default.setApiKey(apiKey);

    await sgMail.default.send({
      to: notification.to,
      from: process.env.FROM_EMAIL || 'noreply@apartments.az',
      subject: notification.subject,
      text: notification.body,
      html: notification.html || notification.body,
    });

    this.logger.log(`Email sent via SendGrid to: ${notification.to}`);
  }

  /**
   * Send email via AWS SES
   * Required env vars: AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, FROM_EMAIL
   */
  private async sendEmailViaSES(notification: EmailNotification): Promise<void> {
    const region = process.env.AWS_REGION || 'us-east-1';

    // Dynamic import to avoid requiring aws-sdk in development
    const AWS = await import('aws-sdk');
    const ses = new AWS.SES({ region });

    await ses
      .sendEmail({
        Source: process.env.FROM_EMAIL || 'noreply@apartments.az',
        Destination: { ToAddresses: [notification.to] },
        Message: {
          Subject: { Data: notification.subject },
          Body: {
            Text: { Data: notification.body },
            Html: { Data: notification.html || notification.body },
          },
        },
      })
      .promise();

    this.logger.log(`Email sent via AWS SES to: ${notification.to}`);
  }
}
