import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { OtpService } from './otp.service';
import { OtpRequestDto, OtpVerifyDto, AuthResponse } from '@apartments/shared';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Admin, Role } from '@apartments/database';
import { AdminRegisterDto } from './dto/admin-register.dto';
import { AdminLoginDto } from './dto/admin-login.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private otpService: OtpService,
    private configService: ConfigService,
    @InjectRepository(Admin)
    private adminsRepository: Repository<Admin>,
    @InjectRepository(Role)
    private rolesRepository: Repository<Role>,
  ) {}

  async requestOtp(dto: OtpRequestDto): Promise<{ message: string; otp?: string }> {
    // Normalize mobile number (remove spaces, dashes, etc.)
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number');
    }

    const otpCode = await this.otpService.generateOtp(normalizedMobile);

    // Return OTP in response for development
    // TODO: Remove this in production when SMS integration is ready
    return {
      message: 'OTP sent successfully',
      otp: otpCode,
    };
  }

  async verifyOtp(dto: OtpVerifyDto): Promise<AuthResponse> {
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    const isValid = await this.otpService.verifyOtp(normalizedMobile, dto.code);

    if (!isValid) {
      throw new UnauthorizedException('Invalid or expired OTP');
    }

    // Get or create user
    let user = await this.usersService.findByMobileNumber(normalizedMobile);

    if (!user) {
      user = await this.usersService.create({
        mobileNumber: normalizedMobile,
        isVerified: true,
      });
    } else if (!user.isVerified) {
      user = await this.usersService.update(user.id, {
        isVerified: true,
      });
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, normalizedMobile);

    return {
      ...tokens,
      user: {
        id: user.id,
        mobileNumber: user.mobileNumber,
        isVerified: user.isVerified,
        profileData: user.profileData,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }

  async refreshToken(refreshToken: string): Promise<{ accessToken: string }> {
    try {
      const payload = this.jwtService.verify(refreshToken, {
        secret: this.configService.get<string>('JWT_REFRESH_SECRET') || 'refresh-secret',
      });

      const user = await this.usersService.findOne(payload.sub);
      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const tokens = await this.generateTokens(user.id, user.mobileNumber);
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
    return this.usersService.findOne(userId);
  }

  // Admin Authentication Methods
  async adminRegister(dto: AdminRegisterDto): Promise<AuthResponse> {
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    // Check if any admin exists
    const existingAdminCount = await this.adminsRepository.count();
    if (existingAdminCount > 0) {
      throw new ForbiddenException('Admin registration is only allowed for the first admin');
    }

    // Check if user already exists
    let user = await this.usersService.findByMobileNumber(normalizedMobile);
    if (user) {
      throw new ConflictException('User with this mobile number already exists');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Create user
    user = await this.usersService.create({
      mobileNumber: normalizedMobile,
      passwordHash,
      isVerified: true,
      profileData: {
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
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

    // Create admin entry
    const admin = this.adminsRepository.create({
      userId: user.id,
      roleId: superAdminRole.id,
    });
    await this.adminsRepository.save(admin);

    // Generate tokens
    const tokens = await this.generateTokens(user.id, normalizedMobile);

    return {
      ...tokens,
      user: {
        id: user.id,
        mobileNumber: user.mobileNumber,
        isVerified: user.isVerified,
        profileData: user.profileData,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }

  async adminLogin(dto: AdminLoginDto): Promise<AuthResponse> {
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    // Find user
    const user = await this.usersService.findByMobileNumber(normalizedMobile);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user has password
    if (!user.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Verify password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user is admin
    const admin = await this.adminsRepository.findOne({
      where: { userId: user.id },
    });

    if (!admin) {
      throw new UnauthorizedException('Access denied. Admin privileges required.');
    }

    // Generate tokens
    const tokens = await this.generateTokens(user.id, normalizedMobile);

    return {
      ...tokens,
      user: {
        id: user.id,
        mobileNumber: user.mobileNumber,
        isVerified: user.isVerified,
        profileData: user.profileData,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
    };
  }

  async forgotPassword(mobileNumber: string): Promise<{ message: string }> {
    const normalizedMobile = mobileNumber.replace(/\D/g, '');
    
    const user = await this.usersService.findByMobileNumber(normalizedMobile);
    if (!user) {
      // Don't reveal if user exists for security
      return { message: 'If the mobile number exists, a password reset link will be sent.' };
    }

    // Check if user is admin
    const admin = await this.adminsRepository.findOne({
      where: { userId: user.id },
    });

    if (!admin) {
      // Don't reveal if user exists for security
      return { message: 'If the mobile number exists, a password reset link will be sent.' };
    }

    // TODO: Generate reset token and send via SMS/Email
    // For now, we'll just return a message
    // In production, implement:
    // 1. Generate secure reset token
    // 2. Store token with expiry
    // 3. Send SMS/Email with reset link

    return { message: 'Password reset instructions have been sent to your mobile number.' };
  }

  async resetPassword(token: string, newPassword: string): Promise<{ message: string }> {
    // TODO: Implement token verification and password reset
    // For now, this is a placeholder
    // In production, implement:
    // 1. Verify token exists and is not expired
    // 2. Find user associated with token
    // 3. Hash new password
    // 4. Update user password
    // 5. Delete/invalidate token

    throw new BadRequestException('Password reset functionality is not yet implemented');
  }
}

