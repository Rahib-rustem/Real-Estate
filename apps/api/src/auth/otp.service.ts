import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class OtpService {
  private readonly logger = new Logger(OtpService.name);
  private readonly otpExpiry = 2 * 60 * 1000; // 2 minutes
  private readonly otpStore = new Map<string, { code: string; expiresAt: number }>();

  constructor(private configService: ConfigService) {}

  /**
   * Generate and store OTP for mobile number
   * In production, this should integrate with SMS service (Twilio, AWS SNS, etc.)
   */
  async generateOtp(mobileNumber: string): Promise<string> {
    // Normalize mobile number (remove all non-digits) to ensure consistent storage
    const normalizedMobile = mobileNumber.replace(/\D/g, '');

    // Rate limiting check (simple in-memory, use Redis in production)
    const existing = this.otpStore.get(normalizedMobile);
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

    // Store OTP with expiry using normalized mobile number
    this.otpStore.set(normalizedMobile, {
      code,
      expiresAt: Date.now() + this.otpExpiry,
    });

    // Send OTP via SMS
    await this.sendSMS(mobileNumber, `Apartments.az - Sizin OTP kodunuz: ${code}. 2 dəqiqə ərzində etibarlıdır.`);

    return code;
  }

  /**
   * Check if OTP exists for mobile number (without verifying)
   */
  async checkOtpExists(mobileNumber: string): Promise<boolean> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    const stored = this.otpStore.get(normalizedMobile);
    
    if (!stored) {
      return false;
    }
    
    if (stored.expiresAt < Date.now()) {
      this.otpStore.delete(normalizedMobile);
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
    const stored = this.otpStore.get(normalizedMobile);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      this.otpStore.delete(normalizedMobile);
      return false;
    }

    if (stored.code !== code) {
      return false;
    }

    // OTP verified, remove it
    this.otpStore.delete(normalizedMobile);
    return true;
  }

  /**
   * Clean expired OTPs (should be called periodically)
   */
  cleanExpiredOtps(): void {
    const now = Date.now();
    for (const [mobileNumber, data] of this.otpStore.entries()) {
      if (data.expiresAt < now) {
        this.otpStore.delete(mobileNumber);
      }
    }
  }

  /**
   * Generate password reset code for admin users
   * Similar to OTP but for password reset
   */
  async generatePasswordResetCode(mobileNumber: string): Promise<string> {
    // Rate limiting check
    const existing = this.otpStore.get(`reset_${mobileNumber}`);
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

    // Store reset code with expiry (1 minute for password reset)
    const resetExpiry = 1 * 60 * 1000; // 1 minute
    this.otpStore.set(`reset_${mobileNumber}`, {
      code,
      expiresAt: Date.now() + resetExpiry,
    });

    // Send reset code via SMS
    await this.sendSMS(mobileNumber, `Apartments.az - Şifrə sıfırlama kodu: ${code}. 1 dəqiqə ərzində etibarlıdır.`);

    return code;
  }

  /**
   * Verify password reset code
   */
  async verifyPasswordResetCode(mobileNumber: string, code: string): Promise<boolean> {
    const stored = this.otpStore.get(`reset_${mobileNumber}`);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      this.otpStore.delete(`reset_${mobileNumber}`);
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
  invalidatePasswordResetCode(mobileNumber: string): void {
    this.otpStore.delete(`reset_${mobileNumber}`);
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
          this.logger.warn('SMS_PROVIDER not configured. SMS not sent. Set SMS_PROVIDER=twilio, sns, or azercell');
      }
    } catch (error: any) {
      this.logger.error(`Failed to send SMS: ${error.message}`);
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

    await sns.publish({
      Message: message,
      PhoneNumber: mobileNumber,
    }).promise();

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
        'Authorization': `Bearer ${apiKey}`,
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
