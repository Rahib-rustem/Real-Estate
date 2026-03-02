/**
 * Residential Complexes API DTOs.
 */
import { EntityStatus } from '@apartments/database';
import {
  IsString,
  IsOptional,
  IsNumber,
  IsArray,
  IsEnum,
  IsBoolean,
  IsObject,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** Apartment type for structured data */
export class ApartmentTypeDto {
  @ApiProperty()
  @IsNumber()
  bedrooms!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  sizeMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  sizeMax?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  priceMin?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  priceMax?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  imageUrl?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  bathrooms?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  balcony?: number;
}

/** Financing option */
export class FinancingOptionDto {
  @ApiProperty()
  @IsBoolean()
  available!: boolean;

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

/** POST /admin/residential-complexes */
export class CreateResidentialComplexDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ownerId?: string;

  @ApiProperty()
  @IsString()
  name!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nameAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  nameRu?: string;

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
  descriptionRu?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescriptionRu?: string;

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
  @Min(0)
  totalBuildings?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalApartments?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  totalFloors?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  elevatorsPerBlock?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  apartmentsPerFloor?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApartmentTypeDto)
  apartmentTypes?: ApartmentTypeDto[];

  @ApiPropertyOptional({ enum: ['raw', 'fully_finished', 'both'] })
  @IsOptional()
  @IsString()
  finishType?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  completionYear?: number;

  @ApiPropertyOptional({ enum: ['active', 'inactive', 'upcoming', 'completed'] })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiPropertyOptional({ enum: EntityStatus })
  @IsOptional()
  @IsEnum(EntityStatus)
  entityStatus?: EntityStatus;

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
  @Type(() => FinancingOptionDto)
  financing?: FinancingOptionDto;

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
  locationDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationDescriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationDescriptionRu?: string;
}

/** PUT /admin/residential-complexes/:id - all fields optional */
export class UpdateResidentialComplexDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  ownerId?: string;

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
  @IsString()
  nameRu?: string;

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
  descriptionRu?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerName?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  developerDescriptionRu?: string;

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
  @Type(() => ApartmentTypeDto)
  apartmentTypes?: ApartmentTypeDto[];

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
  @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsEnum(EntityStatus)
  entityStatus?: EntityStatus;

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
  @Type(() => FinancingOptionDto)
  financing?: FinancingOptionDto;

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
  locationDescription?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationDescriptionAz?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  locationDescriptionRu?: string;
}

/** PATCH /admin/residential-complexes/:id/status */
export class UpdateComplexStatusDto {
  @ApiProperty({ enum: ['active', 'inactive', 'upcoming', 'completed'] })
  @IsString()
  status!: string;
}
