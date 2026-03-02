/**
 * Promotions Admin API DTOs.
 */
import { PromotionType } from '@apartments/shared';
import { IsString, IsNumber, IsArray, IsOptional, IsIn, IsEnum, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /admin/promotions/:id/extend */
export class ExtendPromotionDto {
  @ApiProperty({ minimum: 1 })
  @IsNumber()
  @Min(1)
  additionalDays!: number;
}

/** POST /admin/promotions/create-free */
export class CreateFreePromotionDto {
  @ApiProperty()
  @IsString()
  listingId!: string;

  @ApiProperty({ enum: PromotionType })
  @IsEnum(PromotionType)
  type!: PromotionType;

  @ApiProperty({ minimum: 1 })
  @IsNumber()
  @Min(1)
  durationDays!: number;
}

/** POST /admin/promotions/bulk-deactivate */
export class BulkDeactivatePromotionsDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  promotionIds!: string[];
}

/** POST /admin/promotions/:id/renew */
export class RenewPromotionDto {
  @ApiPropertyOptional({ minimum: 1, default: 7 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  durationDays?: number;
}

/** POST /admin/promotions/:id/refund */
export class RefundPromotionDto {
  @ApiProperty({ enum: ['full', 'partial'] })
  @IsIn(['full', 'partial'])
  refundType!: 'full' | 'partial';

  @ApiProperty()
  @IsString()
  reason!: string;
}
