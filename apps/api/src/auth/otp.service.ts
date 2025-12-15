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

    // For development, log the OTP to console
    // TODO: In production, integrate with mobile operator to send SMS
    console.log('\n===========================================');
    console.log('📱 OTP CODE (Development Mode)');
    console.log('===========================================');
    console.log(`Mobile Number: ${mobileNumber}`);
    console.log(`OTP Code: ${code}`);
    console.log(`Expires in: 5 minutes`);
    console.log('===========================================\n');

    return code;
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

    // For development, log the reset code to console
    // TODO: In production, send SMS via mobile operator
    console.log('\n===========================================');
    console.log('🔐 PASSWORD RESET CODE (Development Mode)');
    console.log('===========================================');
    console.log(`Mobile Number: ${mobileNumber}`);
    console.log(`Reset Code: ${code}`);
    console.log(`Expires in: 1 minute`);
    console.log('===========================================\n');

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
}
