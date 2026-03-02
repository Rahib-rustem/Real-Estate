import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { RedisService } from '../common/redis/redis.service';

import { getErrorMessage } from '../common/types/errors.types';
interface OtpData {
  code: string;
  expiresAt: number;
}

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly otpExpiry = 2 * 60; // 2 minutes in seconds
  private readonly resetCodeExpiry = 1 * 60; // 1 minute in seconds

  // Key prefixes for Redis
  private readonly OTP_PREFIX = 'otp:';
  private readonly RESET_PREFIX = 'reset:';

  constructor(
    private configService: ConfigService,
    private redisService: RedisService,
  ) {}

  /**
   * Generate and store OTP for mobile number
   * Uses Redis for distributed storage (supports multiple server instances)
   */
  async generateOtp(mobileNumber: string): Promise<string> {
    // Normalize mobile number (remove all non-digits) to ensure consistent storage
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.OTP_PREFIX}${normalizedMobile}`;

    // Rate limiting check using Redis
    const existing = await this.redisService.getJson<OtpData>(redisKey);
    if (existing && existing.expiresAt > Date.now()) {
      const timeLeft = Math.ceil((existing.expiresAt - Date.now()) / 1000);
      throw new BadRequestException(
        `OTP already sent. Please wait ${timeLeft} seconds before requesting again.`,
      );
    }

    // Generate 6-digit OTP (100000-999999)
    // Use crypto.randomBytes for better compatibility across Node versions
    const randomBytes = crypto.randomBytes(4);
    const randomValue = randomBytes.readUIntBE(0, 4);
    const code = String(100000 + (randomValue % 900000));

    // Store OTP in Redis with expiry
    const otpData: OtpData = {
      code,
      expiresAt: Date.now() + this.otpExpiry * 1000,
    };
    await this.redisService.setJson(redisKey, otpData, this.otpExpiry);

    // Send OTP via SMS
    await this.sendSMS(
      mobileNumber,
      `Apartments.az - Sizin OTP kodunuz: ${code}. 2 dəqiqə ərzində etibarlıdır.`,
    );

    return code;
  }

  /**
   * Check if OTP exists for mobile number (without verifying)
   */
  async checkOtpExists(mobileNumber: string): Promise<boolean> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.OTP_PREFIX}${normalizedMobile}`;

    const stored = await this.redisService.getJson<OtpData>(redisKey);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      await this.redisService.del(redisKey);
      return false;
    }

    return true;
  }

  /**
   * Verify OTP code
   */
  async verifyOtp(mobileNumber: string, code: string): Promise<boolean> {
    // Normalize mobile number (remove all non-digits) to ensure consistent lookup
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.OTP_PREFIX}${normalizedMobile}`;

    const stored = await this.redisService.getJson<OtpData>(redisKey);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      await this.redisService.del(redisKey);
      return false;
    }

    if (stored.code !== code) {
      return false;
    }

    // OTP verified, remove it from Redis
    await this.redisService.del(redisKey);
    return true;
  }

  /**
   * Clean expired OTPs
   * Note: With Redis TTL, expired keys are automatically removed
   * This method is kept for compatibility but is no longer necessary
   */
  cleanExpiredOtps(): void {
    // Redis automatically handles expiry with TTL
    // No manual cleanup needed
    this.logger.debug('OTP cleanup skipped - Redis TTL handles expiry automatically');
  }

  /**
   * Generate password reset code for admin users
   * Uses Redis for distributed storage
   */
  async generatePasswordResetCode(mobileNumber: string): Promise<string> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.RESET_PREFIX}${normalizedMobile}`;

    // Rate limiting check using Redis
    const existing = await this.redisService.getJson<OtpData>(redisKey);
    if (existing && existing.expiresAt > Date.now()) {
      const timeLeft = Math.ceil((existing.expiresAt - Date.now()) / 1000);
      throw new BadRequestException(
        `Reset code already sent. Please wait ${timeLeft} seconds before requesting again.`,
      );
    }

    // Generate 6-digit reset code (100000-999999)
    const randomBytes = crypto.randomBytes(4);
    const randomValue = randomBytes.readUIntBE(0, 4);
    const code = String(100000 + (randomValue % 900000));

    // Store reset code in Redis with expiry
    const resetData: OtpData = {
      code,
      expiresAt: Date.now() + this.resetCodeExpiry * 1000,
    };
    await this.redisService.setJson(redisKey, resetData, this.resetCodeExpiry);

    // Send reset code via SMS
    await this.sendSMS(
      mobileNumber,
      `Apartments.az - Şifrə sıfırlama kodu: ${code}. 1 dəqiqə ərzində etibarlıdır.`,
    );

    return code;
  }

  /**
   * Verify password reset code
   */
  async verifyPasswordResetCode(mobileNumber: string, code: string): Promise<boolean> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.RESET_PREFIX}${normalizedMobile}`;

    const stored = await this.redisService.getJson<OtpData>(redisKey);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      await this.redisService.del(redisKey);
      return false;
    }

    if (stored.code !== code) {
      return false;
    }

    // Reset code verified, but don't delete yet - wait until password is actually reset
    return true;
  }

  /**
   * Invalidate password reset code after successful password reset
   */
  async invalidatePasswordResetCode(mobileNumber: string): Promise<void> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const redisKey = `${this.RESET_PREFIX}${normalizedMobile}`;
    await this.redisService.del(redisKey);
  }

  /**
   * Send SMS via configured provider
   * Supports Twilio, AWS SNS, or custom Azerbaijani provider
   */
  private async sendSMS(mobileNumber: string, message: string): Promise<void> {
    const provider = process.env.SMS_PROVIDER || 'log'; // 'twilio', 'sns', 'azercell', or 'log'

    try {
      switch (provider.toLowerCase()) {
        case 'twilio':
          await this.sendSMSViaTwilio(mobileNumber, message);
          break;
        case 'sns':
          await this.sendSMSViaSNS(mobileNumber, message);
          break;
        case 'azercell':
          await this.sendSMSViaAzercell(mobileNumber, message);
          break;
        default:
          // Development mode - log to console
          this.logger.log('\n===========================================');
          this.logger.log('📱 SMS MESSAGE (Development Mode)');
          this.logger.log('===========================================');
          this.logger.log(`To: ${mobileNumber}`);
          this.logger.log(`Message: ${message}`);
          this.logger.log('===========================================\n');
          this.logger.warn(
            'SMS_PROVIDER not configured. SMS not sent. Set SMS_PROVIDER=twilio, sns, or azercell',
          );
      }
    } catch (error: unknown) {
      this.logger.error(`Failed to send SMS: ${getErrorMessage(error)}`);
      // Don't throw - we don't want to break the main flow if SMS fails
      // In production, you might want to retry or queue the message
    }
  }

  /**
   * Send SMS via Twilio
   * Required env vars: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_PHONE_NUMBER
   */
  private async sendSMSViaTwilio(mobileNumber: string, message: string): Promise<void> {
    const accountSid = process.env.TWILIO_ACCOUNT_SID;
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    const fromNumber = process.env.TWILIO_PHONE_NUMBER;

    if (!accountSid || !authToken || !fromNumber) {
      throw new Error('Twilio credentials not configured');
    }

    // Dynamic import to avoid requiring twilio in development
    const twilio = await import('twilio');
    const client = twilio.default(accountSid, authToken);

    await client.messages.create({
      body: message,
      from: fromNumber,
      to: mobileNumber,
    });

    this.logger.log(`SMS sent via Twilio to: ${mobileNumber}`);
  }

  /**
   * Send SMS via AWS SNS
   * Required env vars: AWS_REGION, AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY
   */
  private async sendSMSViaSNS(mobileNumber: string, message: string): Promise<void> {
    const region = process.env.AWS_REGION || 'us-east-1';

    // Dynamic import to avoid requiring aws-sdk in development
    const AWS = await import('aws-sdk');
    const sns = new AWS.SNS({ region });

    await sns
      .publish({
        Message: message,
        PhoneNumber: mobileNumber,
      })
      .promise();

    this.logger.log(`SMS sent via AWS SNS to: ${mobileNumber}`);
  }

  /**
   * Send SMS via Azerbaijani mobile operator (Azercell/Bakcell)
   * Required env vars: AZERCELL_API_URL, AZERCELL_API_KEY, AZERCELL_SENDER
   *
   * NOTE: This is a placeholder. Update with actual Azercell/Bakcell API integration
   * Contact your mobile operator for API documentation and credentials
   */
  private async sendSMSViaAzercell(mobileNumber: string, message: string): Promise<void> {
    const apiUrl = process.env.AZERCELL_API_URL;
    const apiKey = process.env.AZERCELL_API_KEY;
    const sender = process.env.AZERCELL_SENDER || 'Apartments';

    if (!apiUrl || !apiKey) {
      throw new Error('Azercell API credentials not configured');
    }

    // Example HTTP request (update with actual Azercell API format)
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        sender: sender,
        receiver: mobileNumber,
        message: message,
      }),
    });

    if (!response.ok) {
      throw new Error(`Azercell API error: ${response.statusText}`);
    }

    this.logger.log(`SMS sent via Azercell to: ${mobileNumber}`);
  }
}
