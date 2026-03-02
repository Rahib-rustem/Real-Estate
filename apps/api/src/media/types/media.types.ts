/**
 * Media module types - video, upload, transcoding, analytics.
 */
import type { MusicCategory } from '@apartments/database';
import type { MediaType } from '@apartments/shared';

/** Extended media meta - includes processing fields from transcoding pipeline */
export interface MediaMetaExtended {
  width?: number;
  height?: number;
  duration?: number;
  size?: number;
  mimeType?: string;
  originalName?: string;
  processingStatus?: string;
  tusUploadId?: string;
  uploadComplete?: boolean;
  [key: string]: unknown;
}

/** Background music track for video editor (public API shape) */
export interface BackgroundMusicTrackOption {
  id: string;
  url: string;
  name: string;
  durationSeconds: number | null;
  category: string;
}

/** Query params for background-music/options */
export interface BackgroundMusicOptionsQuery {
  count?: string;
  category?: MusicCategory;
}

/** Category with count - getCategories response item */
export interface BackgroundMusicCategoryWithCount {
  category: string;
  count: number;
}
