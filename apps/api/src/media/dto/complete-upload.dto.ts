import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID, IsBoolean, IsOptional } from 'class-validator';
import { CompleteMediaUploadDto } from '@apartments/shared';

export class CompleteMediaUploadDtoClass implements CompleteMediaUploadDto {
  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  listingId: string;

  @ApiProperty()
  @IsUUID()
  @IsNotEmpty()
  mediaId: string;

  @ApiProperty({ required: false })
  @IsBoolean()
  @IsOptional()
  isPrimary?: boolean;
}

