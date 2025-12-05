import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { OtpRequestDto as OtpRequestDtoInterface } from '@apartments/shared';

export class OtpRequestDto implements OtpRequestDtoInterface {
  @ApiProperty({ example: '+1234567890', description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?\d{10,15}$/, {
    message: 'Invalid mobile number format. Must be 10-15 digits, optionally prefixed with +',
  })
  mobileNumber: string;
}
