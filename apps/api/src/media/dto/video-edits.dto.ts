import {
  IsOptional,
  IsNumber,
  IsString,
  IsBoolean,
  IsEnum,
  IsIn,
  IsArray,
  Min,
  Max,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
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

export enum VideoFlipEnum {
  NONE = 'none',
  HORIZONTAL = 'horizontal',
  VERTICAL = 'vertical',
  BOTH = 'both',
}

export enum VideoAspectRatioEnum {
  SIXTEEN_NINE = '16:9',
  NINE_SIXTEEN = '9:16',
  FOUR_THREE = '4:3',
  ONE_ONE = '1:1',
  ORIGINAL = 'original',
}

export class CropDto {
  @IsNumber()
  @Min(0)
  @Max(100)
  x: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  y: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  width: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  height: number;
}

export class OverlayElementDto {
  @IsString()
  id: string;

  @IsIn(['text', 'drawing', 'icon', 'emoji'])
  type: 'text' | 'drawing' | 'icon' | 'emoji';

  @IsNumber()
  @Min(0)
  @Max(100)
  x: number;

  @IsNumber()
  @Min(0)
  @Max(100)
  y: number;

  // Text fields
  @IsOptional()
  @IsString()
  @MaxLength(500)
  text?: string;

  @IsOptional()
  @IsNumber()
  @Min(8)
  @Max(120)
  fontSize?: number;

  @IsOptional()
  @IsString()
  color?: string;

  @IsOptional()
  @IsBoolean()
  bold?: boolean;

  @IsOptional()
  @IsBoolean()
  italic?: boolean;

  // Drawing fields
  @IsOptional()
  @IsString()
  @MaxLength(50000)
  pathData?: string;

  @IsOptional()
  @IsString()
  strokeColor?: string;

  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(50)
  strokeWidth?: number;

  // Icon fields
  @IsOptional()
  @IsString()
  iconId?: string;

  @IsOptional()
  @IsNumber()
  @Min(0.1)
  @Max(10)
  scale?: number;

  // Emoji fields
  @IsOptional()
  @IsString()
  @MaxLength(20)
  emoji?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  emojiUnified?: string;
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
  @MaxLength(200)
  overlayText?: string;

  @ApiPropertyOptional({ enum: VideoTextPosition, description: 'Position of text overlay' })
  @IsOptional()
  @IsEnum(VideoTextPosition)
  textPosition?: VideoTextPosition;

  @ApiPropertyOptional({ enum: VideoTextStyle, description: 'Style of text overlay' })
  @IsOptional()
  @IsEnum(VideoTextStyle)
  textStyle?: VideoTextStyle;

  @ApiPropertyOptional({ description: 'Text color (CSS color name or hex)' })
  @IsOptional()
  @IsString()
  textColor?: string;

  @ApiPropertyOptional({ enum: VideoEffect, description: 'Visual effect to apply' })
  @IsOptional()
  @IsEnum(VideoEffect)
  effect?: VideoEffect;

  @ApiPropertyOptional({ description: 'Brightness adjustment (-1 to 1, 0 = no change)' })
  @IsOptional()
  @IsNumber()
  @Min(-1)
  @Max(1)
  brightness?: number;

  @ApiPropertyOptional({ description: 'Contrast adjustment (0 to 2, 1 = no change)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  contrast?: number;

  @ApiPropertyOptional({ description: 'Saturation adjustment (0 to 2, 1 = no change)' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Max(2)
  saturation?: number;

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

  @ApiPropertyOptional({ description: 'Add random background music from curated library' })
  @IsOptional()
  @IsBoolean()
  addMusic?: boolean;

  @ApiPropertyOptional({ description: 'URL to a specific music track' })
  @IsOptional()
  @IsString()
  musicUrl?: string;

  @ApiPropertyOptional({ description: 'Playback speed (0.25 to 4, 1 = normal)' })
  @IsOptional()
  @IsNumber()
  @Min(0.25)
  @Max(4)
  speed?: number;

  @ApiPropertyOptional({ description: 'Rotation angle', enum: [0, 90, 180, 270] })
  @IsOptional()
  @IsIn([0, 90, 180, 270])
  rotate?: number;

  @ApiPropertyOptional({ enum: VideoFlipEnum, description: 'Flip direction' })
  @IsOptional()
  @IsEnum(VideoFlipEnum)
  flip?: VideoFlipEnum;

  @ApiPropertyOptional({ enum: VideoAspectRatioEnum, description: 'Aspect ratio' })
  @IsOptional()
  @IsEnum(VideoAspectRatioEnum)
  aspectRatio?: VideoAspectRatioEnum;

  @ApiPropertyOptional({ description: 'Crop region (percentages 0-100)' })
  @IsOptional()
  @ValidateNested()
  @Type(() => CropDto)
  crop?: CropDto;

  @ApiPropertyOptional({ description: 'Rich overlay elements (text, drawing, icons)' })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OverlayElementDto)
  overlayElements?: OverlayElementDto[];

  @ApiPropertyOptional({ description: 'Canvas width used when creating overlay elements' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  overlayCanvasWidth?: number;

  @ApiPropertyOptional({ description: 'Canvas height used when creating overlay elements' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  overlayCanvasHeight?: number;
}
