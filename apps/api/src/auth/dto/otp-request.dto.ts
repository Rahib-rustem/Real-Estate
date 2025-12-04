import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';
import { OtpRequestDto as OtpRequestDtoInterface } from '@apartments/shared';

export class OtpRequestDto implements OtpRequestDtoInterface {
  @ApiProperty({ example: '+1234567890', description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?[1-9]\d{1,14}$/, {
    message: 'Invalid mobile number format',
  })
  mobileNumber: string;
}

