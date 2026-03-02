/**
 * Business applications public API DTOs - my-agency, my-complex.
 */
import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  IsObject,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';

/** PATCH /business/my-agency */
export class UpdateMyAgencyDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  bannerUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  workingHours?: string;
}

/** Apartment type for complex update */
export class ApartmentTypeUpdateDto {
  @IsNumber()
  bedrooms!: number;

  @IsOptional()
  @IsNumber()
  sizeMin?: number;

  @IsOptional()
  @IsNumber()
  sizeMax?: number;

  @IsOptional()
  @IsNumber()
  priceMin?: number;

  @IsOptional()
  @IsNumber()
  priceMax?: number;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsNumber()
  bathrooms?: number;

  @IsOptional()
  @IsNumber()
  balcony?: number;
}

/** Financing option for complex update - matches Partial<FinancingOption> from DB */
export class FinancingOptionUpdateDto {
  @ApiPropertyOptional()
  @IsOptional()
  available?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  downPaymentPercent?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  durationMonths?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  interestRate?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  description?: string;
}

/** PATCH /business/my-complex */
export class UpdateMyComplexDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  name?: string;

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
  @IsString()
  logoUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  coverImageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  images?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  city?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  address?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lat?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  lng?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalBuildings?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalApartments?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  totalFloors?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  elevatorsPerBlock?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  apartmentsPerFloor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApartmentTypeUpdateDto)
  apartmentTypes?: ApartmentTypeUpdateDto[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  finishType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  completionYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  amenities?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  features?: string[];

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  priceRangeMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  priceRangeMax?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @ValidateNested()
  @Type(() => FinancingOptionUpdateDto)
  financing?: FinancingOptionUpdateDto;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactEmail?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  contactPhone?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  mainOfficeAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  salesOfficeAddress?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  workingHours?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  landmarkNearby?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationDescriptionAz?: string;
}
