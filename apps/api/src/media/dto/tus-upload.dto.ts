/**
 * TUS upload DTOs.
 */
import { IsOptional, IsObject } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/** Video edit options passed in body (avoids 431 header-too-large) */
export interface VideoEditsPayload {
  trimStart?: number;
  trimEnd?: number;
  backgroundMusicId?: string;
  volume?: number;
  [key: string]: unknown;
}

/** POST /media/tus - body (videoEdits optional) */
export class TusCreateUploadBodyDto {
  @ApiPropertyOptional({ description: 'Video edit options (trim, bg music, etc.)' })
  @IsOptional()
  @IsObject()
  videoEdits?: VideoEditsPayload;
}
