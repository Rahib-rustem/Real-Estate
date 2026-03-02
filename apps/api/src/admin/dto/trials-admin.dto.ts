/**
 * Trials Admin API DTOs.
 */
import { IsString, IsNumber, IsEnum, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

/** Entity type for trials */
export enum TrialEntityType {
  AGENCY = 'agency',
  RESIDENTIAL_COMPLEX = 'residential_complex',
}

/** POST /admin/trials/:id/extend */
export class ExtendTrialDto {
  @ApiProperty({ enum: TrialEntityType })
  @IsEnum(TrialEntityType)
  entityType!: TrialEntityType;

  @ApiProperty({ minimum: 1 })
  @IsNumber()
  @Min(1)
  additionalDays!: number;

  @ApiProperty()
  @IsString()
  reason!: string;
}

/** POST /admin/trials/:id/add-quota */
export class AddTrialQuotaDto {
  @ApiProperty({ enum: TrialEntityType })
  @IsEnum(TrialEntityType)
  entityType!: TrialEntityType;

  @ApiProperty({ minimum: 0 })
  @IsNumber()
  @Min(0)
  additionalQuota!: number;

  @ApiProperty()
  @IsString()
  reason!: string;
}

/** POST /admin/trials/:id/start */
export class StartTrialDto {
  @ApiProperty({ enum: TrialEntityType })
  @IsEnum(TrialEntityType)
  entityType!: TrialEntityType;

  @ApiProperty({ minimum: 1 })
  @IsNumber()
  @Min(1)
  durationDays!: number;

  @ApiProperty({ minimum: 0 })
  @IsNumber()
  @Min(0)
  listingQuota!: number;
}
