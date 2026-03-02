/**
 * Balance Admin API DTOs.
 */
import { IsString, IsNumber } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** POST /admin/balances/service/adjust */
export class AdjustServiceBalanceDto {
  @ApiProperty()
  @IsString()
  userId!: string;

  @ApiProperty()
  @IsString()
  entityType!: string;

  @ApiProperty()
  @IsString()
  entityId!: string;

  @ApiProperty()
  @IsNumber()
  amount!: number;

  @ApiProperty()
  @IsString()
  reason!: string;
}

/** POST /admin/balances/listing/adjust */
export class AdjustListingBalanceDto {
  @ApiProperty()
  @IsString()
  agencyId!: string;

  @ApiProperty()
  @IsNumber()
  amount!: number;

  @ApiProperty()
  @IsString()
  reason!: string;
}
