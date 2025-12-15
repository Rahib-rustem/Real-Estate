import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches, IsOptional, IsIn, IsEmail } from 'class-validator';
import { OtpVerifyDto as OtpVerifyDtoInterface } from '@apartments/shared';

export class OtpVerifyDto implements OtpVerifyDtoInterface {
  @ApiProperty({ example: '+1234567890', description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?\d{10,15}$/, {
    message: 'Invalid mobile number format. Must be 10-15 digits, optionally prefixed with +',
  })
  mobileNumber: string;

  @ApiProperty({ example: '123456', description: '6-digit OTP code' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'OTP must be 6 digits' })
  code: string;

  @ApiProperty({ example: 'owner', description: 'User type: owner or agent', required: false })
  @IsString()
  @IsOptional()
  @IsIn(['owner', 'agent'], { message: 'userType must be either owner or agent' })
  userType?: 'owner' | 'agent';

  @ApiProperty({ example: 'John', description: 'First name', required: false })
  @IsString()
  @IsOptional()
  firstName?: string;

  @ApiProperty({ example: 'Doe', description: 'Last name', required: false })
  @IsString()
  @IsOptional()
  lastName?: string;

  @ApiProperty({ example: 'john@example.com', description: 'Email address', required: false })
  @IsEmail()
  @IsOptional()
  email?: string;
}

