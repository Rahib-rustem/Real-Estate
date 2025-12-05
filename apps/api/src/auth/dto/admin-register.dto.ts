import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, MinLength, Matches } from 'class-validator';

export class AdminRegisterDto {
  @ApiProperty({ example: '+994708346669', description: 'Mobile number (username)' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^\+?\d{10,15}$/, {
    message: 'Invalid mobile number format. Must be 10-15 digits, optionally prefixed with +',
  })
  mobileNumber: string;

  @ApiProperty({ example: 'SecurePassword123!', description: 'Password' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({ example: 'John', description: 'First name', required: false })
  @IsString()
  firstName?: string;

  @ApiProperty({ example: 'Doe', description: 'Last name', required: false })
  @IsString()
  lastName?: string;
}

