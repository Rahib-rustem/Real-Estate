import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Listing, Customer, BusinessApplication } from '@apartments/database';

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
        entityType === 'agency' ? 'Agentlik' : entityType === 'residential_complex' ? 'Yaşayış Kompleksi' : 'Fərdi agent';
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
    } catch (error: any) {
      this.logger.error(`Error sending business application approved notification: ${error.message || 'Unknown error'}`);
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
        subject: `Müraciətiniz rədd edildi - ${application.companyName}`,
        body: `Hörmətli ${application.name},

Təəssüf ki, "${application.companyName}" üçün müraciətiniz rədd edildi.

Səbəb: ${rejectReason}

Əlavə məlumat və ya suallarınız üçün bizimlə əlaqə saxlaya bilərsiniz.

Təşəkkürlər!`,
        html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2 style="color: #dc2626;">Müraciətiniz rədd edildi ❌</h2>
            <p>Hörmətli <strong>${application.name}</strong>,</p>
            <p>Təəssüf ki, "<strong>${application.companyName}</strong>" üçün müraciətiniz rədd edildi.</p>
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
    } catch (error: any) {
      this.logger.error(`Error sending business application rejected notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending business application note notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending listing approved notification: ${error.message || 'Unknown error'}`);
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
        subject: 'Elanınız rədd edildi',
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
    } catch (error: any) {
      this.logger.error(`Error sending listing rejected notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending listing payment required notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending listing expiring notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending free promotion gift notification: ${error.message || 'Unknown error'}`);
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
        entityType === 'agency' ? 'Agentlik' : entityType === 'residential_complex' ? 'Yaşayış Kompleksi' : 'Fərdi agent';
      const cabinetUrl = `${process.env.PUBLIC_URL || 'http://localhost:9004'}/cabinet?tab=packages`;
      const formattedDate = expiryDate.toLocaleDateString('az-AZ', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

      const urgencyColor = daysRemaining === 1 ? '#dc2626' : daysRemaining === 3 ? '#f59e0b' : '#2563eb';
      const urgencyBg = daysRemaining === 1 ? '#fee2e2' : daysRemaining === 3 ? '#fef3c7' : '#dbeafe';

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
    } catch (error: any) {
      this.logger.error(`Error sending package expiring notification: ${error.message || 'Unknown error'}`);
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
    } catch (error: any) {
      this.logger.error(`Error sending promotion expired notification: ${error.message || 'Unknown error'}`);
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
          this.logger.warn('EMAIL_PROVIDER not configured. Email not sent. Set EMAIL_PROVIDER=sendgrid or ses');
      }
    } catch (error: any) {
      this.logger.error(`Failed to send email: ${error.message}`);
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

    this.logger.log(`Email sent via AWS SES to: ${notification.to}`);
  }
}
