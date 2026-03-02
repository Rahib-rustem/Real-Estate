import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { CustomersService } from '../users/users.service';
import { AdminUsersService } from '../admin-users/admin-users.service';
import { OtpService } from './otp.service';
import { OtpRequestDto, OtpVerifyDto, AuthResponse, Customer } from '@apartments/shared';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin, Role } from '@apartments/database';
import { AdminRegisterDto } from './dto/admin-register.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { AdminNotificationService } from '../notifications/admin-notification.service';
import { NotificationGateway } from '../notifications/notification.gateway';
import { NotificationService } from '../notifications/notification.service';

import { getErrorMessage } from '../common/types/errors.types';
@Injectable()
export class AuthService {
  constructor(
    private customersService: CustomersService,
    private adminUsersService: AdminUsersService,
    private jwtService: JwtService,
    private otpService: OtpService,
    private configService: ConfigService,
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
    private readonly adminNotificationService: AdminNotificationService,
    private readonly notificationGateway: NotificationGateway,
    private readonly emailNotificationService: NotificationService,
  ) {}

  async requestOtp(dto: OtpRequestDto): Promise<{ message: string; otp?: string }> {
    // Sanitize mobile number (remove any HTML/script tags)
    dto.mobileNumber = dto.mobileNumber.replace(/[<>\s]/g, '');
    // Normalize mobile number (remove spaces, dashes, etc.)
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number');
    }

    const otpCode = await this.otpService.generateOtp(normalizedMobile);

    // SECURITY: Only return OTP in development mode
    // In production, OTP is sent via SMS and never exposed in API response
    const isProduction = this.configService.get('NODE_ENV') === 'production';
    const smsEnabled = this.configService.get('SMS_ENABLED') === 'true';

    if (isProduction || smsEnabled) {
      // In production, send SMS (handled by OtpService) and don't return code
      console.log(`[AUTH] OTP generated for ${normalizedMobile.substring(0, 4)}****`);
      return {
        message: 'OTP sent successfully',
      };
    }

    // Development only: return OTP for testing (when SMS is not configured)
    console.warn(
      '[AUTH] Development mode: OTP returned in response. This should not happen in production.',
    );
    return {
      message: 'OTP sent successfully',
      otp: otpCode,
    };
  }

  async verifyOtp(dto: OtpVerifyDto): Promise<AuthResponse> {
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    // Check if OTP exists before verifying
    const otpExists = await this.otpService.checkOtpExists(normalizedMobile);
    const isValid = await this.otpService.verifyOtp(normalizedMobile, dto.code);

    if (!isValid) {
      if (otpExists) {
        // OTP exists but code is wrong
        throw new UnauthorizedException({
          message: 'OTP kodu yanlışdır. Zəhmət olmasa düzgün kodu daxil edin.',
          messageAz: 'OTP kodu yanlışdır. Zəhmət olmasa düzgün kodu daxil edin.',
          code: 'INVALID_OTP',
        });
      } else {
        // OTP doesn't exist or expired
        throw new UnauthorizedException({
          message: 'OTP kodu müddəti bitib və ya mövcud deyil. Zəhmət olmasa yeni kod istəyin.',
          messageAz: 'OTP kodu müddəti bitib və ya mövcud deyil. Zəhmət olmasa yeni kod istəyin.',
          code: 'EXPIRED_OTP',
        });
      }
    }

    // Get or create customer
    let customer = await this.customersService.findByMobileNumber(normalizedMobile);

    // Prepare profile data from name and email if provided
    const profileData: { firstName?: string; lastName?: string; email?: string } = {};
    if (dto.firstName || dto.lastName) {
      if (dto.firstName) profileData.firstName = dto.firstName.trim();
      if (dto.lastName) profileData.lastName = dto.lastName.trim();
    }
    if (dto.email) {
      profileData.email = dto.email.trim();
    }

    const isNewUser = !customer;
    const wasVerified = customer?.isVerified || false;

    if (!customer) {
      // Create new customer with profile data
      // CRITICAL: New users are NOT verified by default - requires admin approval
      customer = await this.customersService.create({
        mobileNumber: normalizedMobile,
        isVerified: false, // Changed: Users must be approved by admin, not auto-verified
        userType: dto.userType || 'owner',
        profileData: Object.keys(profileData).length > 0 ? profileData : undefined,
      });

      // Send welcome email to new user
      if (profileData.email) {
        try {
          const welcomeName = profileData.firstName || profileData.lastName || normalizedMobile;
          await this.emailNotificationService.sendWelcomeEmail(
            profileData.email,
            welcomeName,
            normalizedMobile,
          );
        } catch (error: unknown) {
          console.error('Error sending welcome email:', error);
        }
      }

      // Create admin notification for new user
      try {
        const userName =
          profileData.firstName && profileData.lastName
            ? `${profileData.firstName} ${profileData.lastName}`
            : profileData.firstName || profileData.lastName || normalizedMobile;
        const notification = await this.adminNotificationService.notifyNewUser(
          customer.id,
          userName,
          profileData.email,
        );

        // Broadcast notification via WebSocket
        try {
          await this.notificationGateway.broadcastNotification(notification);
        } catch (wsError: unknown) {
          console.warn(
            `⚠️ WebSocket broadcast failed for new user notification:`,
            getErrorMessage(wsError),
          );
        }
      } catch (error: unknown) {
        console.error('❌ Error creating new user notification:', error);
        // Don't fail registration if notification fails
      }
    } else {
      // Update existing customer - merge profile data if provided
      // CRITICAL: Do NOT auto-verify on OTP verification - only admins can verify users
      const updateData: { userType?: 'owner' | 'agent'; profileData?: Record<string, unknown> } = {};
      if (dto.userType && customer.userType !== dto.userType) {
        updateData.userType = dto.userType as 'owner' | 'agent';
      }

      // Update profile data if provided and not already set
      if (Object.keys(profileData).length > 0) {
        const existingProfileData = customer.profileData || {};
        const mergedProfileData = { ...existingProfileData };

        // Only update fields that are not already set
        if (profileData.firstName && !mergedProfileData.firstName) {
          mergedProfileData.firstName = profileData.firstName;
        }
        if (profileData.lastName && !mergedProfileData.lastName) {
          mergedProfileData.lastName = profileData.lastName;
        }
        if (profileData.email && !mergedProfileData.email) {
          mergedProfileData.email = profileData.email;
        }

        updateData.profileData = mergedProfileData;
      }

      customer = await this.customersService.update(customer.id, updateData);

      // Create admin notification if user was just verified
      if (!wasVerified && customer.isVerified) {
        try {
          const profileData = customer.profileData || {};
          const userName =
            profileData.firstName && profileData.lastName
              ? `${profileData.firstName} ${profileData.lastName}`
              : profileData.firstName || profileData.lastName || customer.mobileNumber;
          const notification = await this.adminNotificationService.notifyUserVerified(
            customer.id,
            userName,
          );

          // Broadcast notification via WebSocket
          try {
            await this.notificationGateway.broadcastNotification(notification);
          } catch (wsError: unknown) {
            console.warn(
              `⚠️ WebSocket broadcast failed for user verification notification:`,
              getErrorMessage(wsError),
            );
          }
        } catch (error: unknown) {
          console.error('❌ Error creating user verification notification:', error);
          // Don't fail verification if notification fails
        }
      }
    }

    // Generate tokens
    const tokens = await this.generateTokens(customer.id, normalizedMobile);

    return {
      ...tokens,
      user: {
        id: customer.id,
        mobileNumber: customer.mobileNumber,
        isVerified: customer.isVerified,
        profileData: customer.profileData,
        userType: customer.userType || 'owner',
        // Agency fields are now stored in Agency entity, not Customer
        // These will be populated by ListingsService when fetching listings
        agencyName: undefined,
        agencyDescription: undefined,
        agencyLogoUrl: undefined,
        agencyBannerUrl: undefined,
        agencyAddress: undefined,
        agencyWorkingHours: undefined,
        agencyId: undefined,
        createdAt: customer.createdAt,
        updatedAt: customer.updatedAt,
      },
    };
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret',
      });

      const customer = await this.customersService.findOne(payload.sub);
      if (!customer) {
        throw new UnauthorizedException('Customer not found');
      }

      const tokens = await this.generateTokens(customer.id, customer.mobileNumber);
      return { accessToken: tokens.accessToken };
    } catch (error) {
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  private async generateTokens(
    userId: string,
    mobileNumber: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = { sub: userId, mobileNumber };

    const accessToken = this.jwtService.sign(payload);
    const refreshToken = this.jwtService.sign(payload, {
      secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret',
      expiresIn: this.configService.get<string>('JWT_REFRESH_EXPIRES_IN') || '7d',
    });

    return { accessToken, refreshToken };
  }

  async validateUser(userId: string) {
    // Try to find as admin user first, then as customer
    const adminUser = await this.adminUsersService.findOne(userId);
    if (adminUser) {
      // Return in Customer format for compatibility
      return {
        id: adminUser.id,
        mobileNumber: adminUser.mobileNumber,
        isVerified: true,
        profileData: adminUser.profileData,
        createdAt: adminUser.createdAt,
        updatedAt: adminUser.updatedAt,
      } as Customer;
    }

    // Fall back to customer
    return this.customersService.findOne(userId);
  }

  // Admin Authentication Methods
  async adminRegister(dto: AdminRegisterDto): Promise<AuthResponse> {
    // Normalize mobile number - remove all non-digits
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number format');
    }

    try {
      // Check if any admin exists
      const existingAdminCount = await this.adminsRepository.count();
      if (existingAdminCount > 0) {
        throw new ForbiddenException('Admin registration is only allowed for the first admin');
      }

      // Check if admin user already exists (separate from public users)
      const existingAdminUser = await this.adminUsersService.findByMobileNumber(normalizedMobile);
      if (existingAdminUser) {
        throw new ConflictException('Admin user with this mobile number already exists');
      }

      // Trim password to avoid whitespace issues
      const trimmedPassword = dto.password?.trim();
      if (!trimmedPassword || trimmedPassword.length < 8) {
        throw new BadRequestException('Password must be at least 8 characters long');
      }

      // Hash password
      const passwordHash = await bcrypt.hash(trimmedPassword, 10);

      // Create admin user (separate from public users)
      const adminUser = await this.adminUsersService.create({
        mobileNumber: normalizedMobile,
        passwordHash,
        profileData: {
          firstName: dto.firstName,
          lastName: dto.lastName,
        },
        isActive: true,
      });

      // Verify passwordHash was saved correctly
      const savedUser = await this.adminUsersService.findOne(adminUser.id);
      if (!savedUser?.passwordHash || savedUser.passwordHash.trim() === '') {
        console.error('Password hash was not saved correctly during registration');
        throw new BadRequestException('Failed to save password. Please try again.');
      }

      // Get or create super_admin role
      let superAdminRole = await this.rolesRepository.findOne({
        where: { name: 'super_admin' },
      });

      if (!superAdminRole) {
        superAdminRole = this.rolesRepository.create({
          name: 'super_admin',
          description: 'Super Administrator with all permissions',
        });
        superAdminRole = await this.rolesRepository.save(superAdminRole);
      }

      // Create admin entry linking admin user to role
      const admin = this.adminsRepository.create({
        adminUserId: adminUser.id,
        roleId: superAdminRole.id,
      });
      await this.adminsRepository.save(admin);

      // Generate tokens (using adminUser.id as sub)
      const tokens = await this.generateTokens(adminUser.id, normalizedMobile);

      return {
        ...tokens,
        user: {
          id: adminUser.id,
          mobileNumber: adminUser.mobileNumber,
          isVerified: true, // Admin users are always verified
          profileData: adminUser.profileData,
          userType: 'owner' as const, // Admin users don't have userType, use 'owner' as default
          agencyName: undefined,
          agencyDescription: undefined,
          agencyLogoUrl: undefined,
          agencyBannerUrl: undefined,
          agencyAddress: undefined,
          agencyWorkingHours: undefined,
          createdAt: adminUser.createdAt,
          updatedAt: adminUser.updatedAt,
        },
      };
    } catch (error: unknown) {
      // Handle specific database errors
      const dbError = error as { code?: string; detail?: string };
      if (dbError?.code === '23505') {
        // Unique constraint violation
        if (dbError.detail?.includes('mobile_number')) {
          throw new ConflictException('Admin user with this mobile number already exists');
        }
        if (dbError.detail?.includes('admin_user_id')) {
          throw new ConflictException('Admin with this user already exists');
        }
        throw new ConflictException('A record with this information already exists');
      }

      if (dbError?.code === '23503') {
        // Foreign key violation
        throw new BadRequestException('Invalid role or user reference');
      }

      // If it's already a known exception, re-throw it
      if (
        error instanceof ForbiddenException ||
        error instanceof ConflictException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      // Log the error for debugging
      console.error('Admin registration error:', error);

      // Return a generic error message
      throw new BadRequestException(
        getErrorMessage(error) ||
          'Failed to register admin. Please check your input and try again.',
      );
    }
  }

  async adminLogin(dto: AdminLoginDto): Promise<AuthResponse> {
    try {
      console.log('Admin login attempt:', { mobileNumber: dto.mobileNumber });
      const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');
      console.log('Normalized mobile:', normalizedMobile);

      // Trim password to avoid whitespace issues
      const trimmedPassword = dto.password?.trim();
      if (!trimmedPassword) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Find admin user (separate from public users)
      console.log('Looking up admin user...');
      const adminUser = await this.adminUsersService.findByMobileNumber(normalizedMobile);
      console.log('Admin user found:', adminUser ? 'YES' : 'NO');
      if (!adminUser) {
        throw new UnauthorizedException('Invalid credentials');
      }

      // Check if admin user is active (if field exists)
      if (adminUser.isActive !== undefined && !adminUser.isActive) {
        throw new UnauthorizedException('Admin account is inactive');
      }

      // Verify password - check if passwordHash exists
      if (!adminUser.passwordHash || adminUser.passwordHash.trim() === '') {
        console.error('Admin user found but passwordHash is missing or empty:', adminUser.id);
        throw new UnauthorizedException('Invalid credentials');
      }

      // Debug logging for password comparison
      console.log('Password comparison debug:', {
        passwordLength: trimmedPassword?.length,
        passwordHashLength: adminUser.passwordHash?.length,
        passwordHashPrefix: adminUser.passwordHash?.substring(0, 20),
        passwordHashIsEmpty: !adminUser.passwordHash || adminUser.passwordHash.trim() === '',
      });

      // Check if passwordHash is valid
      if (!adminUser.passwordHash || adminUser.passwordHash.trim() === '') {
        console.error('Admin user has empty or null passwordHash:', adminUser.id);
        throw new UnauthorizedException('Account password not set. Please use password reset.');
      }

      const trimmedHash = adminUser.passwordHash.trim();
      const isPasswordValid = await bcrypt.compare(trimmedPassword, trimmedHash);
      console.log('Password comparison result:', isPasswordValid);

      if (!isPasswordValid) {
        console.error('Password comparison failed for admin user:', {
          userId: adminUser.id,
          mobileNumber: normalizedMobile,
          passwordProvided: !!trimmedPassword,
          passwordHashExists: !!adminUser.passwordHash,
          passwordHashLength: adminUser.passwordHash?.length,
        });

        // Try comparing without trimming the hash (in case it was stored with spaces)
        const isPasswordValidNoTrim = await bcrypt.compare(trimmedPassword, adminUser.passwordHash);
        console.log('Password comparison (no hash trim) result:', isPasswordValidNoTrim);

        if (!isPasswordValidNoTrim) {
          throw new UnauthorizedException('Invalid credentials');
        }
      }

      // Check if admin user has admin role
      const admin = await this.adminsRepository.findOne({
        where: { adminUserId: adminUser.id },
      });

      if (!admin) {
        throw new UnauthorizedException('Access denied. Admin privileges required.');
      }

      // Generate tokens
      const tokens = await this.generateTokens(adminUser.id, normalizedMobile);

      return {
        ...tokens,
        user: {
          id: adminUser.id,
          mobileNumber: adminUser.mobileNumber,
          isVerified: true, // Admin users are always verified
          profileData: adminUser.profileData,
          userType: 'owner' as const, // Admin users don't have userType, use 'owner' as default
          agencyName: undefined,
          agencyDescription: undefined,
          agencyLogoUrl: undefined,
          agencyBannerUrl: undefined,
          agencyAddress: undefined,
          agencyWorkingHours: undefined,
          createdAt: adminUser.createdAt,
          updatedAt: adminUser.updatedAt,
        },
      };
    } catch (error: unknown) {
      // If it's already an UnauthorizedException, re-throw it
      if (error instanceof UnauthorizedException) {
        throw error;
      }

      // Log the error for debugging
      console.error('Admin login error:', error);
      console.error('Error stack:', error instanceof Error ? error.stack : undefined);
      console.error('Error message:', getErrorMessage(error));

      // Return a generic error message
      throw new BadRequestException(
        getErrorMessage(error) || 'Failed to login. Please check your credentials and try again.',
      );
    }
  }

  async forgotPassword(mobileNumber: string): Promise<{ message: string; resetCode?: string }> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');

    // SECURITY: Check environment configuration
    const isProduction = this.configService.get('NODE_ENV') === 'production';
    const smsEnabled = this.configService.get('SMS_ENABLED') === 'true';
    const shouldHideCode = isProduction || smsEnabled;

    // Check admin users (not public users)
    const adminUser = await this.adminUsersService.findByMobileNumber(normalizedMobile);

    // In production, don't generate code if user doesn't exist (prevent enumeration)
    if (!adminUser) {
      if (shouldHideCode) {
        // Don't generate code, just return generic message
        console.log(
          `[AUTH] Password reset requested for non-existent user: ${normalizedMobile.substring(0, 4)}****`,
        );
        return {
          message: 'If the mobile number exists, a password reset code will be sent.',
        };
      }
      // Development only: generate and return code for testing
      const resetCode = await this.otpService.generatePasswordResetCode(normalizedMobile);
      console.warn('[AUTH] Development mode: Reset code returned for non-existent user.');
      return {
        message: 'If the mobile number exists, a password reset link will be sent.',
        resetCode,
      };
    }

    // Check if admin user has admin role
    const admin = await this.adminsRepository.findOne({
      where: { adminUserId: adminUser.id },
    });

    if (!admin) {
      if (shouldHideCode) {
        // Don't generate code, just return generic message
        console.log(
          `[AUTH] Password reset requested for non-admin user: ${normalizedMobile.substring(0, 4)}****`,
        );
        return {
          message: 'If the mobile number exists, a password reset code will be sent.',
        };
      }
      // Development only: generate and return code for testing
      const resetCode = await this.otpService.generatePasswordResetCode(normalizedMobile);
      console.warn('[AUTH] Development mode: Reset code returned for non-admin user.');
      return {
        message: 'If the mobile number exists, a password reset link will be sent.',
        resetCode,
      };
    }

    // User exists and has admin role - generate reset code
    const resetCode = await this.otpService.generatePasswordResetCode(normalizedMobile);

    // In production, send code via SMS and don't include in response
    if (shouldHideCode) {
      // TODO: Send SMS with resetCode here when SMS service is configured
      console.log(
        `[AUTH] Password reset code generated for admin: ${normalizedMobile.substring(0, 4)}****`,
      );
      return {
        message: 'Password reset code has been sent to your mobile number.',
      };
    }

    // Development only: return code for testing
    console.warn('[AUTH] Development mode: Reset code returned in response.');
    return {
      message: 'Password reset code has been sent to your mobile number.',
      resetCode,
    };
  }

  async resetPassword(
    mobileNumber: string,
    code: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');

    // Verify reset code
    const isValidCode = await this.otpService.verifyPasswordResetCode(normalizedMobile, code);
    if (!isValidCode) {
      throw new UnauthorizedException('Invalid or expired reset code');
    }

    // Find admin user
    let adminUser = await this.adminUsersService.findByMobileNumber(normalizedMobile);

    // If admin user doesn't exist, check if we can create the first admin
    if (!adminUser) {
      const existingAdminCount = await this.adminsRepository.count();

      // For development: if no admins exist, allow creating first admin via password reset
      // In production, this should not be allowed - users must register first
      if (existingAdminCount === 0) {
        // Create the first admin user
        const passwordHash = await bcrypt.hash(newPassword, 10);
        adminUser = await this.adminUsersService.create({
          mobileNumber: normalizedMobile,
          passwordHash,
          isActive: true,
        });

        // Get or create super_admin role
        let superAdminRole = await this.rolesRepository.findOne({
          where: { name: 'super_admin' },
        });

        if (!superAdminRole) {
          superAdminRole = this.rolesRepository.create({
            name: 'super_admin',
            description: 'Super Administrator with all permissions',
          });
          superAdminRole = await this.rolesRepository.save(superAdminRole);
        }

        // Create admin entry linking admin user to role
        const admin = this.adminsRepository.create({
          adminUserId: adminUser.id,
          roleId: superAdminRole.id,
        });
        await this.adminsRepository.save(admin);

        // Invalidate reset code after successful password reset
        this.otpService.invalidatePasswordResetCode(normalizedMobile);

        return { message: 'Admin account created and password set successfully.' };
      } else {
        throw new BadRequestException(
          'Admin user not found. Please register first or use the correct mobile number.',
        );
      }
    }

    // Admin user exists - check if they have admin role
    let admin = await this.adminsRepository.findOne({
      where: { adminUserId: adminUser.id },
    });

    // If admin user exists but doesn't have admin role, create one for them
    if (!admin) {
      // Get or create super_admin role
      let superAdminRole = await this.rolesRepository.findOne({
        where: { name: 'super_admin' },
      });

      if (!superAdminRole) {
        superAdminRole = this.rolesRepository.create({
          name: 'super_admin',
          description: 'Super Administrator with all permissions',
        });
        superAdminRole = await this.rolesRepository.save(superAdminRole);
      }

      // Create admin entry linking admin user to super_admin role
      admin = this.adminsRepository.create({
        adminUserId: adminUser.id,
        roleId: superAdminRole.id,
      });
      await this.adminsRepository.save(admin);
      console.log('Created admin role entry for user:', adminUser.id);
    }

    // Trim password to avoid whitespace issues
    const trimmedPassword = newPassword?.trim();
    if (!trimmedPassword || trimmedPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters long');
    }

    // Hash new password
    const passwordHash = await bcrypt.hash(trimmedPassword, 10);

    // Update admin user password
    await this.adminUsersService.update(adminUser.id, {
      passwordHash,
    });

    // Verify passwordHash was saved correctly
    const updatedUser = await this.adminUsersService.findOne(adminUser.id);
    if (!updatedUser?.passwordHash || updatedUser.passwordHash.trim() === '') {
      console.error('Password hash was not saved correctly during password reset');
      throw new BadRequestException('Failed to save password. Please try again.');
    }

    // Verify the new password works by comparing it
    const verifyHash = await bcrypt.compare(trimmedPassword, updatedUser.passwordHash);
    if (!verifyHash) {
      console.error('Password hash verification failed after reset');
      throw new BadRequestException('Password reset failed verification. Please try again.');
    }

    // Invalidate reset code after successful password reset
    this.otpService.invalidatePasswordResetCode(normalizedMobile);

    return { message: 'Password has been reset successfully.' };
  }

  /**
   * Change password for authenticated admin user
   * Requires current password verification
   */
  async changePassword(
    adminUserId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<{ message: string }> {
    // Find the admin user
    const adminUser = await this.adminUsersService.findOne(adminUserId);
    if (!adminUser) {
      throw new BadRequestException('Admin user not found');
    }

    // Verify current password
    if (!adminUser.passwordHash || adminUser.passwordHash.trim() === '') {
      throw new BadRequestException('Account has no password set. Please use password reset.');
    }

    const trimmedCurrentPassword = currentPassword?.trim();
    if (!trimmedCurrentPassword) {
      throw new BadRequestException('Current password is required');
    }

    const isCurrentPasswordValid = await bcrypt.compare(
      trimmedCurrentPassword,
      adminUser.passwordHash.trim(),
    );

    if (!isCurrentPasswordValid) {
      throw new UnauthorizedException('Current password is incorrect');
    }

    // Validate new password
    const trimmedNewPassword = newPassword?.trim();
    if (!trimmedNewPassword || trimmedNewPassword.length < 8) {
      throw new BadRequestException('New password must be at least 8 characters long');
    }

    // Check that new password is different from current
    const isSamePassword = await bcrypt.compare(trimmedNewPassword, adminUser.passwordHash);
    if (isSamePassword) {
      throw new BadRequestException('New password must be different from current password');
    }

    // Hash and save new password
    const passwordHash = await bcrypt.hash(trimmedNewPassword, 10);
    await this.adminUsersService.update(adminUserId, { passwordHash });

    // Verify password was saved correctly
    const updatedUser = await this.adminUsersService.findOne(adminUserId);
    if (!updatedUser?.passwordHash) {
      throw new BadRequestException('Failed to save new password. Please try again.');
    }

    const verifyHash = await bcrypt.compare(trimmedNewPassword, updatedUser.passwordHash);
    if (!verifyHash) {
      throw new BadRequestException('Password change verification failed. Please try again.');
    }

    return { message: 'Password changed successfully.' };
  }
}
