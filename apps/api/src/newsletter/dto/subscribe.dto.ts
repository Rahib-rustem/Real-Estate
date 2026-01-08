import { IsEmail, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SubscribeNewsletterDto {
  @ApiProperty({ example: 'user@example.com', description: 'Email address' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ example: 'footer', description: 'Subscription source', required: false })
  @IsString()
  @IsOptional()
  source?: string;
}

export class UnsubscribeNewsletterDto {
  @ApiProperty({ example: 'token-here', description: 'Unsubscribe token' })
  @IsString()
  @IsNotEmpty()
  token: string;
}
