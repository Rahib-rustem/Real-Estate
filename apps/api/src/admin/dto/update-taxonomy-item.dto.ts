import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString } from 'class-validator';
import { TaxonomyItemStatus } from '@apartments/database';

export class UpdateTaxonomyItemDto {
  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  key?: string;

  @ApiProperty({ enum: TaxonomyItemStatus, required: false })
  @IsOptional()
  @IsEnum(TaxonomyItemStatus)
  status?: TaxonomyItemStatus;
}
