/**
 * Listings API DTOs - process payment, promote, bulk, schedule.
 */
import { PromotionType } from '@apartments/shared';
import {
  IsString,
  IsNumber,
  IsArray,
  IsOptional,
  IsEnum,
  IsBoolean,
  ValidateNested,
  IsDateString,
  IsIn,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Payment method for listing processing */
export type ListingPaymentMethod =
  | 'free'
  | 'personal_balance'
  | 'agency_package'
  | 'individual_agent_package';

/** POST /listings/my/process-listing-payment */
export class ProcessListingPaymentDto {
  @ApiProperty({ enum: ['free', 'personal_balance', 'agency_package', 'individual_agent_package'] })
  @IsIn(['free', 'personal_balance', 'agency_package', 'individual_agent_package'])
  paymentMethod!: ListingPaymentMethod;
}

/** Promotion payment method */
export type PromotionPaymentMethod =
  | 'bank_card'
  | 'portmanat'
  | 'personal_balance'
  | 'service_balance';

/** POST /listings/:id/promote */
export class PromoteListingDto {
  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type!: PromotionType;

  @ApiPropertyOptional({ enum: ['bank_card', 'portmanat', 'personal_balance'] })
  @IsOptional()
  @IsIn(['bank_card', 'portmanat', 'personal_balance'])
  paymentMethod?: PromotionPaymentMethod;
}

/** POST /listings/promotions/bulk-calculate item */
export class BulkPromotionItemDto {
  @ApiProperty()
  @IsString()
  listingId!: string;

  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type!: PromotionType;
}

/** POST /listings/promotions/bulk-calculate */
export class BulkPromotionCalculateDto {
  @ApiProperty({ type: [BulkPromotionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkPromotionItemDto)
  items!: BulkPromotionItemDto[];
}

/** POST /listings/promotions/bulk-purchase */
export class BulkPromotionPurchaseDto {
  @ApiProperty({ type: [BulkPromotionItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => BulkPromotionItemDto)
  items!: BulkPromotionItemDto[];

  @ApiProperty({ enum: ['service_balance', 'personal_balance'] })
  @IsIn(['service_balance', 'personal_balance'])
  paymentSource!: 'service_balance' | 'personal_balance';
}

/** POST /listings/promotions/schedule */
export class SchedulePromotionDto {
  @ApiProperty()
  @IsString()
  listingId!: string;

  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type!: PromotionType;

  @ApiProperty({ description: 'ISO date string' })
  @IsDateString()
  scheduledStartDate!: string;

  @ApiPropertyOptional({ enum: ['service_balance', 'personal_balance', 'bank_card'] })
  @IsOptional()
  @IsIn(['service_balance', 'personal_balance', 'bank_card'])
  paymentMethod?: 'service_balance' | 'personal_balance' | 'bank_card';
}

/** PATCH /listings/promotions/:id/auto-renew */
export class ToggleAutoRenewDto {
  @ApiProperty()
  @IsBoolean()
  autoRenew!: boolean;
}
