/**
 * Video analytics DTOs.
 */
import { IsString, IsNumber, IsOptional, Min, Max } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /media/analytics/track */
export class TrackViewDto {
  @ApiProperty()
  @IsString()
  mediaId!: string;

  @ApiProperty()
  @IsString()
  listingId!: string;

  @ApiProperty()
  @IsString()
  sessionId!: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  watchDuration!: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  totalDuration!: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Max(100)
  completionRate!: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  qualityLevel?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  bufferingEvents?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  seekEvents?: number;
}
