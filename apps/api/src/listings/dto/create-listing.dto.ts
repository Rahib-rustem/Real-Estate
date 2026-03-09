import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsObject,
  ValidateNested,
  Min,
  IsEnum,
  IsOptional,
  IsBoolean,
  IsArray,
  IsEmail,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateListingDto, ListingType, PropertyCategory } from '@apartments/shared';

class AddressDto {
  @ApiProperty()
  @IsString()
  city: string;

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

class ContactInfoDto {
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
}

export class CreateListingDtoClass implements CreateListingDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  description?: string;

  @ApiProperty()
  @IsNumber()
  @Min(1, { message: 'Qiymət 0-dan böyük olmalıdır' })
  price: number;

  @ApiProperty({ enum: ListingType, enumName: 'ListingType' })
  @IsEnum(ListingType)
  listingType: ListingType;

  @ApiProperty({ enum: PropertyCategory, enumName: 'PropertyCategory', required: false })
  @IsEnum(PropertyCategory)
  @IsOptional()
  propertyCategory?: PropertyCategory;

  @ApiProperty({
    enum: ['owner', 'agent', 'residential_complex'],
    enumName: 'OwnerType',
    required: false,
    description: 'Elanın sahibi (owner), vasitəçi (agent), or Yaşayış kompleksi',
  })
  @IsEnum(['owner', 'agent', 'residential_complex'])
  @IsOptional()
  ownerType?: 'owner' | 'agent' | 'residential_complex';

  @ApiProperty({
    required: false,
    description: 'When creating as Yaşayış kompleksi, set to complex entity id',
  })
  @IsOptional()
  @IsString()
  residentialComplexId?: string;

  @ApiProperty({ type: AddressDto })
  @IsObject()
  @ValidateNested()
  @Type(() => AddressDto)
  address: AddressDto;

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
  @ApiProperty({ type: ContactInfoDto, required: false })
  @IsObject()
  @ValidateNested()
  @Type(() => ContactInfoDto)
  @IsOptional()
  contactInfo?: ContactInfoDto;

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

  // Images (handled separately via media upload)
  @ApiProperty({ type: [String], required: false })
  @IsArray()
  @IsOptional()
  images?: string[];
}
