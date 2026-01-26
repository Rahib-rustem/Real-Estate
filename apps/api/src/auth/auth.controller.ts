import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiBody } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { AuthResponse } from '@apartments/shared';
import { OtpRequestDto } from './dto/otp-request.dto';
import { OtpVerifyDto } from './dto/otp-verify.dto';
import { AdminRegisterDto } from './dto/admin-register.dto';
import { AdminLoginDto } from './dto/admin-login.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { Public } from './decorators/public.decorator';
import { CurrentUser } from './decorators/current-user.decorator';
import { AdminGuard } from '../admin/guards/admin.guard';
import { AdminUser } from '@apartments/database';
import { rateLimitConfigs } from '../common/throttler/throttler.config';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Public OTP endpoints for regular users
  @Post('otp/request')
  @Public()
  @Throttle({ default: { limit: rateLimitConfigs.otpRequest.limit, ttl: rateLimitConfigs.otpRequest.ttl } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Request OTP for mobile number (Public users)',
    description: 'Sends a one-time password (OTP) to the provided mobile number. Rate limited to 3 requests per 15 minutes per IP address.'
  })
  @ApiBody({ 
    type: OtpRequestDto,
    description: 'Mobile number in international format (e.g., +994501234567)',
    examples: {
      example1: {
        value: { mobileNumber: '+994501234567' },
        summary: 'Example request',
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'OTP sent successfully. In development mode, the OTP code is included in the response.',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string', example: 'OTP sent successfully' },
        otp: { type: 'string', example: '123456', description: 'Only included in development mode' },
      },
    },
  })
  @ApiResponse({ status: 429, description: 'Too many requests. Rate limit exceeded.' })
  @ApiResponse({ status: 400, description: 'Invalid mobile number format' })
  async requestOtp(@Body() dto: OtpRequestDto): Promise<{ message: string; otp?: string }> {
    return this.authService.requestOtp(dto);
  }

  @Post('otp/verify')
  @Public()
  @Throttle({ default: { limit: rateLimitConfigs.otpVerify.limit, ttl: rateLimitConfigs.otpVerify.ttl } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ 
    summary: 'Verify OTP and get access token (Public users)',
    description: 'Verifies the OTP code and returns JWT access and refresh tokens. Rate limited to 10 attempts per 15 minutes per IP address.'
  })
  @ApiBody({ 
    type: OtpVerifyDto,
    description: 'Mobile number and OTP code',
    examples: {
      example1: {
        value: { mobileNumber: '+994501234567', code: '123456' },
        summary: 'Example verification request',
      },
    },
  })
  @ApiResponse({ 
    status: 200, 
    description: 'Authentication successful. Returns access token, refresh token, and user data.',
    schema: {
      type: 'object',
      properties: {
        accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        refreshToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        user: { type: 'object' },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Invalid or expired OTP code' })
  @ApiResponse({ status: 429, description: 'Too many verification attempts. Rate limit exceeded.' })
  async verifyOtp(@Body() dto: OtpVerifyDto): Promise<AuthResponse> {
    return this.authService.verifyOtp(dto);
  }

  // Admin authentication endpoints
  @Post('admin/register')
  @Public()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register first super admin (Only works if no admin exists)' })
  @ApiResponse({ status: 201, description: 'Super admin created successfully' })
  async adminRegister(@Body() dto: AdminRegisterDto): Promise<AuthResponse> {
    return this.authService.adminRegister(dto);
  }

  @Post('admin/login')
  @Public()
  @Throttle({ default: { limit: rateLimitConfigs.login.limit, ttl: rateLimitConfigs.login.ttl } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Admin login with username (mobile number) and password' })
  @ApiResponse({ status: 200, description: 'Admin authentication successful' })
  async adminLogin(@Body() dto: AdminLoginDto): Promise<AuthResponse> {
    return this.authService.adminLogin(dto);
  }

  @Post('admin/forgot-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request password reset for admin account' })
  @ApiResponse({
    status: 200,
    description: 'Password reset code sent (includes resetCode in response for development)',
  })
  async forgotPassword(
    @Body() dto: ForgotPasswordDto,
  ): Promise<{ message: string; resetCode?: string }> {
    return this.authService.forgotPassword(dto.mobileNumber);
  }

  @Post('admin/reset-password')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reset admin password with reset code' })
  @ApiResponse({ status: 200, description: 'Password reset successful' })
  async resetPassword(@Body() dto: ResetPasswordDto): Promise<{ message: string }> {
    return this.authService.resetPassword(dto.mobileNumber, dto.code, dto.newPassword);
  }

  @Post('admin/change-password')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Change password for authenticated admin user' })
  @ApiResponse({ status: 200, description: 'Password changed successfully' })
  @ApiResponse({ status: 400, description: 'Invalid request or validation failed' })
  @ApiResponse({ status: 401, description: 'Current password is incorrect' })
  async changePassword(
    @CurrentUser() user: AdminUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    return this.authService.changePassword(user.id, dto.currentPassword, dto.newPassword);
  }

  @Post('refresh')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }
}
