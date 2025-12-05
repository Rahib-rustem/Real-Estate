import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Matches } from 'class-validator';

export class ForgotPasswordDto {
  @ApiProperty({ example: '+994708346669', description: 'Mobile number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?\d{10,15}$/, {
    message: 'Invalid mobile number format',
  })
  mobileNumber: string;
}

