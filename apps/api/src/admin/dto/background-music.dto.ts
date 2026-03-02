/**
 * Background Music Admin API DTOs.
 * All request/response shapes for /admin/background-music endpoints.
 */
import { MusicCategory } from '@apartments/database';
import { IsString, IsOptional, IsEnum, IsArray, ArrayMinSize } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/** POST /admin/background-music/import/info - fetch URL metadata */
export class ImportBackgroundMusicInfoDto {
  @ApiProperty({ description: 'YouTube, SoundCloud or Vimeo URL' })
  @IsString()
  url!: string;
}

/** POST /admin/background-music/import - import track from URL */
export class ImportBackgroundMusicDto {
  @ApiProperty({ description: 'YouTube, SoundCloud or Vimeo URL' })
  @IsString()
  url!: string;

  @ApiPropertyOptional({ description: 'Track name (default: from URL)' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ enum: MusicCategory, description: 'Music category' })
  @IsOptional()
  @IsEnum(MusicCategory)
  category?: MusicCategory;
}

/** PATCH /admin/background-music/:id - update track */
export class UpdateBackgroundMusicTrackDto {
  @ApiPropertyOptional({ description: 'Track name' })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({ enum: MusicCategory, description: 'Music category' })
  @IsOptional()
  @IsEnum(MusicCategory)
  category?: MusicCategory;
}

/** PATCH /admin/background-music/reorder/bulk - reorder tracks */
export class ReorderBackgroundMusicDto {
  @ApiProperty({
    type: [String],
    description: 'Ordered list of track IDs',
    example: ['uuid-1', 'uuid-2', 'uuid-3'],
  })
  @IsArray()
  @ArrayMinSize(1, { message: 'ids array must not be empty' })
  @IsString({ each: true })
  ids!: string[];
}

/** Response: GET /admin/background-music/import/info */
export interface BackgroundMusicUrlInfoResponse {
  title: string;
  duration: number;
}
