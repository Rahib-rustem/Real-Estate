import { Injectable, BadRequestException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class OtpService {
  private readonly otpExpiry = 5 * 60 * 1000; // 5 minutes
  private readonly otpStore = new Map<string, { code: string; expiresAt: number }>();

  constructor(private configService: ConfigService) {}

  /**
   * Generate and store OTP for mobile number
   * In production, this should integrate with SMS service (Twilio, AWS SNS, etc.)
   */
  async generateOtp(mobileNumber: string): Promise<string> {
    // Rate limiting check (simple in-memory, use Redis in production)
    const existing = this.otpStore.get(mobileNumber);
    if (existing && existing.expiresAt > Date.now()) {
      const timeLeft = Math.ceil((existing.expiresAt - Date.now()) / 1000);
      throw new BadRequestException(
        `OTP already sent. Please wait ${timeLeft} seconds before requesting again.`,
      );
    }

    // Generate 6-digit OTP
    const code = crypto.randomInt(100000, 999999).toString();

    // Store OTP with expiry
    this.otpStore.set(mobileNumber, {
      code,
      expiresAt: Date.now() + this.otpExpiry,
    });

    // In production, send SMS here
    // For development, log the OTP
    if (process.env.NODE_ENV === 'development') {
      console.log(`[OTP] ${mobileNumber}: ${code}`);
    }

    // TODO: Integrate with SMS service
    // await this.sendSms(mobileNumber, code);

    return code;
  }

  /**
   * Verify OTP code
   */
  async verifyOtp(mobileNumber: string, code: string): Promise<boolean> {
    const stored = this.otpStore.get(mobileNumber);

    if (!stored) {
      return false;
    }

    if (stored.expiresAt < Date.now()) {
      this.otpStore.delete(mobileNumber);
      return false;
    }

    if (stored.code !== code) {
      return false;
    }

    // OTP verified, remove it
    this.otpStore.delete(mobileNumber);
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
}

