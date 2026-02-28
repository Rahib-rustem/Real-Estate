import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';

export enum MusicCategory {
  // Legacy values (kept for backward compat with existing DB rows)
  JAZZ = 'JAZZ',
  CLASSICAL = 'CLASSICAL',
  AMBIENT = 'AMBIENT',
  POP = 'POP',
  ELECTRONIC = 'ELECTRONIC',
  OTHER = 'OTHER',
  // New AZ-friendly categories
  MILLI = 'MILLI',
  KLASSIK = 'KLASSIK',
  SAKIT = 'SAKIT',
  ENERJILI = 'ENERJILI',
  MODERN = 'MODERN',
  DIGER = 'DIGER',
}

@Entity('background_music_tracks')
export class BackgroundMusicTrack {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({
    type: 'enum',
    enum: MusicCategory,
    default: MusicCategory.OTHER,
  })
  category: MusicCategory;

  @Column({ name: 'file_key', type: 'varchar', length: 500 })
  fileKey: string;

  @Column({ name: 'file_url', type: 'varchar', length: 1000 })
  fileUrl: string;

  @Column({ name: 'duration_seconds', type: 'float', nullable: true })
  durationSeconds: number | null;

  @Column({ name: 'file_size_bytes', type: 'int', nullable: true })
  fileSizeBytes: number | null;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
