/**
 * Personal Account API DTOs.
 */
import { PaymentMethod } from '@apartments/database';
import { IsNumber, IsEnum, IsOptional, IsString, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /personal-account/top-up */
export class TopUpDto {
  @ApiProperty({ description: 'Amount in AZN' })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({ enum: PaymentMethod, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @ApiPropertyOptional({ description: 'External payment reference' })
  @IsOptional()
  @IsString()
  paymentRef?: string;
}

/** POST /personal-account/top-up/intent */
export class CreateTopUpIntentDto {
  @ApiProperty({ description: 'Amount in AZN' })
  @IsNumber()
  @Min(0.01)
  amount!: number;

  @ApiProperty({ enum: PaymentMethod, description: 'Payment method' })
  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;
}
