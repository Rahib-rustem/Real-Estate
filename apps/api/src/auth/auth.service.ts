import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { OtpService } from './otp.service';
import { OtpRequestDto, OtpVerifyDto, AuthResponse } from '@apartments/shared';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private otpService: OtpService,
    private configService: ConfigService,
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
}

