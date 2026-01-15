import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsString } from 'class-validator';
import { TaxonomyItemStatus, TaxonomyItemType } from '@apartments/database';

export class CreateTaxonomyItemDto {
  @ApiProperty({ enum: TaxonomyItemType })
  @IsEnum(TaxonomyItemType)
  type: TaxonomyItemType;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  key: string;

  @ApiProperty({ enum: TaxonomyItemStatus, required: false })
  @IsEnum(TaxonomyItemStatus)
  status: TaxonomyItemStatus;
}
