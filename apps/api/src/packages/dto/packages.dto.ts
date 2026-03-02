/**
 * Packages API DTOs - purchase, top-up, upgrade.
 */
import { PackageType, PackageTier } from '@apartments/database';
import { IsString, IsEnum, IsOptional, IsNumber, IsBoolean, IsArray, Min } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** PATCH /packages/my-packages/:id/auto-renew */
export class TogglePackageAutoRenewDto {
  @ApiProperty()
  @IsBoolean()
  autoRenew!: boolean;
}

/** POST /packages/balance/service/top-up */
export class ServiceBalanceTopUpDto {
  @ApiProperty({ enum: PackageType })
  @IsEnum(PackageType)
  entityType!: PackageType;

  @ApiProperty()
  @IsString()
  entityId!: string;

  @ApiProperty({ minimum: 0.01 })
  @IsNumber()
  @Min(0.01)
  amount!: number;
}

/** POST /packages/my-packages/:id/upgrade */
export class UpgradePackageDto {
  @ApiProperty()
  @IsString()
  newPackageId!: string;
}

/** POST /admin/packages - Admin create package */
export class CreatePackageDto {
  @ApiProperty({ enum: PackageType })
  @IsEnum(PackageType)
  type!: PackageType;

  @ApiProperty({ enum: PackageTier })
  @IsEnum(PackageTier)
  tier!: PackageTier;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiProperty()
  @IsString()
  nameAz!: string;

  @ApiProperty()
  @IsNumber()
  price!: number;

  @ApiProperty()
  @IsNumber()
  durationDays!: number;

  @ApiProperty()
  @IsNumber()
  serviceBalance!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  listingBalance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  discountPercent?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

/** PUT /admin/packages/:id - Admin update package */
export class UpdatePackageDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(PackageType)
  type?: PackageType;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(PackageTier)
  tier?: PackageTier;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nameAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  price?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  durationDays?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  serviceBalance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  listingBalance?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  discountPercent?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  descriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
