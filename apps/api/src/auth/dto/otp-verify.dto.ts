import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, Matches } from 'class-validator';
import { OtpVerifyDto as OtpVerifyDtoInterface } from '@apartments/shared';

export class OtpVerifyDto implements OtpVerifyDtoInterface {
  @ApiProperty({ example: '+1234567890', description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[1-9]\d{1,14}$/, {
    message: 'Invalid mobile number format',
  })
  mobileNumber: string;

  @ApiProperty({ example: '123456', description: '6-digit OTP code' })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6, { message: 'OTP must be 6 digits' })
  code: string;
}

