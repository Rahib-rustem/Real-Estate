

export interface BackgroundMusicTrack {
  id: string;
  name: string;
  category: string;
  fileKey: string;
  fileUrl: string;
  durationSeconds: number | null;
  fileSizeBytes: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}
