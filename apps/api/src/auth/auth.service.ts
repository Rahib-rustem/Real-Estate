import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { UsersService } from '../users/users.service';
import { OtpService } from './otp.service';
import { OtpRequestDto, OtpVerifyDto, AuthResponse } from '@apartments/shared';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private otpService: OtpService,
    private configService: ConfigService,
  ) {}

  async requestOtp(dto: OtpRequestDto): Promise<{ message: string }> {
    // Normalize mobile number (remove spaces, dashes, etc.)
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number');
    }

    await this.otpService.generateOtp(normalizedMobile);

    return {
      message: 'OTP sent successfully',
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

  async register(dto: RegisterDto): Promise<AuthResponse> {
    // Normalize mobile number
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number');
    }

    // Check if user already exists
    const existingUser = await this.usersService.findByMobileNumber(normalizedMobile);
    if (existingUser) {
      throw new ConflictException('User with this mobile number already exists');
    }

    // Hash password
    const saltRounds = 10;
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    // Create user with profile data
    const user = await this.usersService.create({
      mobileNumber: normalizedMobile,
      isVerified: true,
      profileData: {
        firstName: dto.firstName,
        lastName: dto.lastName,
      },
    });

    // Update user with password hash
    await this.usersService.update(user.id, { passwordHash });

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

  async login(dto: LoginDto): Promise<AuthResponse> {
    // Normalize mobile number
    const normalizedMobile = dto.mobileNumber.replace(/\D/g, '');

    if (normalizedMobile.length < 10) {
      throw new BadRequestException('Invalid mobile number');
    }

    // Find user
    const user = await this.usersService.findByMobileNumber(normalizedMobile);
    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    // Check if user has a password
    if (!user.passwordHash) {
      throw new UnauthorizedException('Please use OTP login or register first');
    }

    // Validate password
    const isPasswordValid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials');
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
}

