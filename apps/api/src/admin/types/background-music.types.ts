/**
 * Background Music Admin - service layer types.
 * Used by BackgroundMusicAdminService - no business logic changes.
 */
import type { BackgroundMusicTrack, MusicCategory } from '@apartments/database';
import type { PaginatedResponse } from '../../common/types';

/** Filter options for findAll */
export interface BackgroundMusicFindAllOptions {
  category?: MusicCategory;
  page?: number;
  limit?: number;
}

/** TypeORM where clause for BackgroundMusicTrack - typed instead of any */
export type BackgroundMusicWhereClause = Partial<Pick<BackgroundMusicTrack, 'category'>>;

/** Response type for findAll */
export type BackgroundMusicPaginatedResponse = PaginatedResponse<BackgroundMusicTrack>;

/** Update payload - partial of track fields that can be updated */
export interface BackgroundMusicUpdatePayload {
  name?: string;
  category?: MusicCategory;
}

/** URL info from yt-dlp - getUrlInfo return type */
export interface BackgroundMusicUrlInfo {
  title: string;
  duration: number;
}
