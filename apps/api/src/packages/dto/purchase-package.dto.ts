/**
 * Packages API DTOs.
 */
import { PackageType } from '@apartments/database';
import { IsString, IsEnum, IsOptional, IsNumber, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /packages/purchase */
export class PurchasePackageDto {
  @ApiProperty({ description: 'Package ID to purchase' })
  @IsString()
  packageId!: string;

  @ApiProperty({ enum: PackageType, description: 'Entity type (agency, user, etc.)' })
  @IsEnum(PackageType)
  entityType!: PackageType;

  @ApiProperty({ description: 'Entity ID (agency ID, user ID, etc.)' })
  @IsString()
  entityId!: string;

  @ApiPropertyOptional({ description: 'Subscription duration in days (30, 60, 90)', default: 30 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  durationDays?: number;

  @ApiPropertyOptional({ description: 'External payment reference' })
  @IsOptional()
  @IsString()
  paymentRef?: string;
}
