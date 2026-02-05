import { IsOptional, IsNumber, IsString, IsBoolean, IsEnum, Min, Max } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export enum VideoEffect {
  NONE = 'none',
  CINEMATIC = 'cinematic',
  WARM = 'warm',
  COOL = 'cool',
  BW = 'bw',
  VINTAGE = 'vintage',
  VIBRANT = 'vibrant',
  SOFT = 'soft',
}

export enum VideoTextPosition {
  TOP_LEFT = 'top-left',
  TOP_CENTER = 'top-center',
  TOP_RIGHT = 'top-right',
  CENTER = 'center',
  BOTTOM_LEFT = 'bottom-left',
  BOTTOM_CENTER = 'bottom-center',
  BOTTOM_RIGHT = 'bottom-right',
}

export enum VideoTextStyle {
  TITLE = 'title',
  SUBTITLE = 'subtitle',
  CAPTION = 'caption',
}

export class VideoEditsDto {
  @ApiPropertyOptional({ description: 'Trim start time in seconds' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  trimStart?: number;

  @ApiPropertyOptional({ description: 'Trim end time in seconds' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  trimEnd?: number;

  @ApiPropertyOptional({ description: 'Text to overlay on video' })
  @IsOptional()
  @IsString()
  overlayText?: string;

  @ApiPropertyOptional({ enum: VideoTextPosition, description: 'Position of text overlay' })
  @IsOptional()
  @IsEnum(VideoTextPosition)
  textPosition?: VideoTextPosition;

  @ApiPropertyOptional({ enum: VideoTextStyle, description: 'Style of text overlay' })
  @IsOptional()
  @IsEnum(VideoTextStyle)
  textStyle?: VideoTextStyle;

  @ApiPropertyOptional({ enum: VideoEffect, description: 'Visual effect to apply' })
  @IsOptional()
  @IsEnum(VideoEffect)
  effect?: VideoEffect;

  @ApiPropertyOptional({ description: 'Mute original audio' })
  @IsOptional()
  @IsBoolean()
  muteOriginal?: boolean;

  @ApiPropertyOptional({ description: 'Music volume (0-1)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(1)
  musicVolume?: number;
}
