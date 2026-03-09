import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNumber,
  IsObject,
  ValidateNested,
  Min,
  IsOptional,
  IsEnum,
  IsBoolean,
  IsEmail,
} from 'class-validator';
import { Type } from 'class-transformer';
import { UpdateListingDto, PropertyCategory, ListingType } from '@apartments/shared';

class AddressDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  city?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  street?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  district?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  lat?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  lng?: number;
}

export class UpdateListingDtoClass implements UpdateListingDto {
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  title?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @Min(1, { message: 'Qiymət 0-dan böyük olmalıdır' })
  @IsOptional()
  price?: number;

  @ApiProperty({ enum: ListingType, enumName: 'ListingType', required: false })
  @IsEnum(ListingType)
  @IsOptional()
  listingType?: ListingType;

  @ApiProperty({ enum: PropertyCategory, enumName: 'PropertyCategory', required: false })
  @IsEnum(PropertyCategory)
  @IsOptional()
  propertyCategory?: PropertyCategory;

  @ApiProperty({
    enum: ['owner', 'agent', 'residential_complex'],
    enumName: 'OwnerType',
    required: false,
    description:
      'Mülkiyyətçi (owner), Vasitəçi (agent), or Yaşayış kompleksi (residential_complex)',
  })
  @IsEnum(['owner', 'agent', 'residential_complex'])
  @IsOptional()
  ownerType?: 'owner' | 'agent' | 'residential_complex';

  @ApiProperty({ type: AddressDto, required: false })
  @IsObject()
  @ValidateNested()
  @Type(() => AddressDto)
  @IsOptional()
  address?: AddressDto;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  residentialComplexId?: string | null;

  // Property details
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  district?: string;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  roomCount?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  area?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  landAreaSot?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  floor?: number;

  @ApiProperty({ required: false })
  @IsNumber()
  @IsOptional()
  totalFloors?: number;

  @ApiProperty({ enum: ['renovated', 'not_renovated'], required: false })
  @IsEnum(['renovated', 'not_renovated'])
  @IsOptional()
  renovationStatus?: 'renovated' | 'not_renovated';

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  hasTitleDeed?: boolean;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  hasMortgage?: boolean;

  @ApiProperty({ enum: ['long_term', 'daily'], required: false })
  @IsEnum(['long_term', 'daily'])
  @IsOptional()
  rentalType?: 'long_term' | 'daily';

  @ApiProperty({ enum: ['business_center', 'house_apartment', 'villa'], required: false })
  @IsEnum(['business_center', 'house_apartment', 'villa'])
  @IsOptional()
  officeType?: 'business_center' | 'house_apartment' | 'villa';

  @ApiProperty({ enum: ['office', 'garage', 'object'], required: false })
  @IsEnum(['office', 'garage', 'object'])
  @IsOptional()
  commercialType?: 'office' | 'garage' | 'object';

  @ApiProperty({ enum: ['new', 'old'], required: false })
  @IsEnum(['new', 'old'])
  @IsOptional()
  buildingType?: 'new' | 'old';

  // Contact information
  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  contactName?: string;

  @ApiProperty({ required: false })
  @IsEmail()
  @IsOptional()
  contactEmail?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  contactPhone?: string;

  @ApiProperty({ required: false })
  @IsString()
  @IsOptional()
  additionalInfo?: string;
}
