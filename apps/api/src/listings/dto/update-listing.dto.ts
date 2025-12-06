import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNumber, IsObject, ValidateNested, Min, IsOptional, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { UpdateListingDto, PropertyCategory } from '@apartments/shared';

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
  @Min(0)
  @IsOptional()
  price?: number;

  @ApiProperty({ enum: PropertyCategory, enumName: 'PropertyCategory', required: false })
  @IsEnum(PropertyCategory)
  @IsOptional()
  propertyCategory?: PropertyCategory;

  @ApiProperty({ enum: ['owner', 'agent'], enumName: 'OwnerType', required: false, description: 'Elanın sahibi (owner) or Mən vasitəçiyəm (agent)' })
  @IsEnum(['owner', 'agent'])
  @IsOptional()
  ownerType?: 'owner' | 'agent';

  @ApiProperty({ type: AddressDto, required: false })
  @IsObject()
  @ValidateNested()
  @Type(() => AddressDto)
  @IsOptional()
  address?: AddressDto;
}

