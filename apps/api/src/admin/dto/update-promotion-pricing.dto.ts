import { ApiProperty } from '@nestjs/swagger';
import {
  IsNumber,
  IsOptional,
  IsString,
  IsBoolean,
  Min,
  Max,
  MinLength,
  MaxLength,
  IsInt,
} from 'class-validator';

export class UpdatePromotionPricingDto {
  @ApiProperty({ required: false, minimum: 0.01, maximum: 10000 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0.01, { message: 'Qiymət minimum 0.01 AZN olmalıdır' })
  @Max(10000, { message: 'Qiymət maksimum 10000 AZN ola bilər' })
  price?: number;

  @ApiProperty({ required: false, minimum: 1, maximum: 365 })
  @IsOptional()
  @IsInt({ message: 'Müddət tam ədəd olmalıdır' })
  @Min(1, { message: 'Müddət minimum 1 gün olmalıdır' })
  @Max(365, { message: 'Müddət maksimum 365 gün ola bilər' })
  durationDays?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'Ad minimum 2 simvol olmalıdır' })
  @MaxLength(100, { message: 'Ad maksimum 100 simvol ola bilər' })
  nameAz?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nameRu?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  nameEn?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Təsvir maksimum 500 simvol ola bilər' })
  descriptionAz?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionRu?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  descriptionEn?: string;

  @ApiProperty({ required: false, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsInt()
  @Min(0, { message: 'Sıra nömrəsi mənfi ola bilməz' })
  @Max(100)
  displayOrder?: number;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  badgeColor?: string;

  @ApiProperty({ required: false })
  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @ApiProperty({ required: false, minimum: 0, maximum: 100 })
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0, { message: 'Endirim faizi mənfi ola bilməz' })
  @Max(100, { message: 'Endirim faizi 100%-dən çox ola bilməz' })
  discountPercent?: number;

  @ApiProperty({ required: false, minimum: 1, maximum: 1000 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(1000)
  minQuantityForDiscount?: number;
}
