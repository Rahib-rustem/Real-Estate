import { Controller, Post, Body, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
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

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  // Public OTP endpoints for regular users
  @Post('otp/request')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Request OTP for mobile number (Public users)' })
  @ApiResponse({
    status: 200,
    description: 'OTP sent successfully (includes OTP in response for development)',
  })
  async requestOtp(@Body() dto: OtpRequestDto): Promise<{ message: string; otp?: string }> {
    return this.authService.requestOtp(dto);
  }

  @Post('otp/verify')
  @Public()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Verify OTP and get access token (Public users)' })
  @ApiResponse({ status: 200, description: 'Authentication successful' })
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
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiResponse({ status: 200, description: 'Token refreshed successfully' })
  async refreshToken(@Body('refreshToken') refreshToken: string) {
    return this.authService.refreshToken(refreshToken);
  }
}
