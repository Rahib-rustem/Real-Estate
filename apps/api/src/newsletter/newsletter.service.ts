import {
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NewsletterSubscriber } from '@apartments/database';
import { SubscribeNewsletterDto } from './dto/subscribe.dto';
import { randomBytes } from 'crypto';
import { NotificationService } from '../notifications/notification.service';

@Injectable()
export class NewsletterService {
  constructor(
    @InjectRepository(NewsletterSubscriber)
    private newsletterRepository: Repository<NewsletterSubscriber>,
    private notificationService: NotificationService,
  ) {}

  async subscribe(dto: SubscribeNewsletterDto): Promise<NewsletterSubscriber> {
    // Check if email already exists
    const existing = await this.newsletterRepository.findOne({
      where: { email: dto.email.toLowerCase() },
    });

    if (existing) {
      if (existing.isActive && existing.isVerified) {
        // Still send verification email in case they want to resubscribe
        // But don't throw error - just return existing subscriber
        return existing;
      }
      // If unsubscribed or not verified, reactivate and send new verification
      existing.isActive = false; // Will be activated after verification
      existing.unsubscribedAt = undefined;
      existing.subscriptionSource = dto.source || 'footer';
      existing.verificationToken = this.generateVerificationToken();
      existing.isVerified = false;
      const subscriber = await this.newsletterRepository.save(existing);
      
      // Send verification email
      await this.sendVerificationEmail(subscriber.email, subscriber.verificationToken);
      
      return subscriber;
    }

    // Create new subscriber (inactive until verified)
    const subscriber = this.newsletterRepository.create({
      email: dto.email.toLowerCase(),
      subscriptionSource: dto.source || 'footer',
      verificationToken: this.generateVerificationToken(),
      isActive: false, // Will be activated after email verification
      isVerified: false,
    });

    const saved = await this.newsletterRepository.save(subscriber);
    
    // Send verification email
    await this.sendVerificationEmail(saved.email, saved.verificationToken);
    
    return saved;
  }

  async unsubscribe(token: string): Promise<void> {
    const subscriber = await this.newsletterRepository.findOne({
      where: { verificationToken: token },
    });

    if (!subscriber) {
      throw new NotFoundException('Invalid unsubscribe token');
    }

    subscriber.isActive = false;
    subscriber.unsubscribedAt = new Date();
    await this.newsletterRepository.save(subscriber);
  }

  async verify(token: string): Promise<void> {
    const subscriber = await this.newsletterRepository.findOne({
      where: { verificationToken: token },
    });

    if (!subscriber) {
      throw new NotFoundException('Invalid verification token');
    }

    if (subscriber.isVerified) {
      throw new BadRequestException('Email is already verified');
    }

    // Activate and verify the subscription
    subscriber.isVerified = true;
    subscriber.isActive = true; // Activate after verification
    subscriber.verifiedAt = new Date();
    await this.newsletterRepository.save(subscriber);
  }

  async findAll(activeOnly: boolean = false): Promise<NewsletterSubscriber[]> {
    const where = activeOnly ? { isActive: true } : {};
    return this.newsletterRepository.find({
      where,
      order: { createdAt: 'DESC' },
    });
  }

  async getStats() {
    const [total, active, verified] = await Promise.all([
      this.newsletterRepository.count(),
      this.newsletterRepository.count({ where: { isActive: true } }),
      this.newsletterRepository.count({ where: { isVerified: true, isActive: true } }),
    ]);

    return {
      total,
      active,
      verified,
      unsubscribed: total - active,
    };
  }

  async getActiveSubscribers(): Promise<NewsletterSubscriber[]> {
    return this.newsletterRepository.find({
      where: { isActive: true, isVerified: true },
      order: { createdAt: 'DESC' },
    });
  }

  async deleteSubscriber(id: string): Promise<void> {
    const result = await this.newsletterRepository.delete(id);
    if (result.affected === 0) {
      throw new NotFoundException('Subscriber not found');
    }
  }

  async approveSubscriber(id: string): Promise<NewsletterSubscriber> {
    const subscriber = await this.newsletterRepository.findOne({
      where: { id },
    });

    if (!subscriber) {
      throw new NotFoundException('Subscriber not found');
    }

    if (subscriber.isVerified && subscriber.isActive) {
      throw new BadRequestException('Subscriber is already approved');
    }

    // Manually approve and activate
    subscriber.isVerified = true;
    subscriber.isActive = true;
    subscriber.verifiedAt = new Date();
    
    return this.newsletterRepository.save(subscriber);
  }

  private generateVerificationToken(): string {
    return randomBytes(32).toString('hex');
  }

  private async sendVerificationEmail(email: string, token: string): Promise<void> {
    const baseUrl = process.env.FRONTEND_URL || process.env.PUBLIC_URL || 'http://localhost:3000';
    const verificationUrl = `${baseUrl}/newsletter/verify/${token}`;

    const html = `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Email Verification</title>
      </head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
        <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 30px; text-align: center; border-radius: 10px 10px 0 0;">
          <h1 style="color: white; margin: 0;">Xəbərlərə Abunə Olun</h1>
        </div>
        <div style="background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px;">
          <p style="font-size: 16px; margin-bottom: 20px;">Salam,</p>
          <p style="font-size: 16px; margin-bottom: 20px;">
            Xəbərlərə abunə olmaq üçün e-poçt ünvanınızı təsdiqləməyiniz lazımdır. Aşağıdakı düyməyə klikləyin:
          </p>
          <div style="text-align: center; margin: 30px 0;">
            <a href="${verificationUrl}" style="display: inline-block; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 15px 30px; text-decoration: none; border-radius: 5px; font-weight: bold; font-size: 16px;">
              E-poçtu Təsdiqlə
            </a>
          </div>
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            Əgər düymə işləmirsə, aşağıdakı linki brauzerinizə kopyalayın:
          </p>
          <p style="font-size: 12px; color: #999; word-break: break-all;">
            ${verificationUrl}
          </p>
          <p style="font-size: 14px; color: #666; margin-top: 30px;">
            Bu e-poçtu siz göndərməmisinizsə, onu nəzərə almayın.
          </p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 30px 0;">
          <p style="font-size: 12px; color: #999; text-align: center;">
            Bu e-poçt avtomatik olaraq göndərilmişdir. Zəhmət olmasa cavab verməyin.
          </p>
        </div>
      </body>
      </html>
    `;

    const text = `
Xəbərlərə Abunə Olun

Salam,

Xəbərlərə abunə olmaq üçün e-poçt ünvanınızı təsdiqləməyiniz lazımdır. Aşağıdakı linkə klikləyin:

${verificationUrl}

Əgər bu e-poçtu siz göndərməmisinizsə, onu nəzərə almayın.
    `;

    await this.notificationService.sendEmail({
      to: email,
      subject: 'Xəbərlərə abunə olmaq üçün e-poçtu təsdiqləyin',
      body: text,
      html: html,
    });
  }
}
