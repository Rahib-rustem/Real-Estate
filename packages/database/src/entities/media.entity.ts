import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { MediaType } from '@apartments/shared';

@Entity('media')
@Index(['listingId', 'isPrimary'])
export class Media {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id' })
  @Index()
  listingId: string;

  @ManyToOne(() => Listing, (listing) => listing.media, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({
    type: 'enum',
    enum: MediaType,
  })
  type: MediaType;

  @Column()
  url: string;

  @Column({ name: 'is_primary', default: false })
  isPrimary: boolean;

  @Column({ name: 'thumb_url', nullable: true })
  thumbUrl?: string;

  @Column({ type: 'jsonb', nullable: true })
  meta?: {
    width?: number;
    height?: number;
    duration?: number;
    size?: number;
    mimeType?: string;
    originalName?: string;
  };

  @Column({ name: 'image_hash', length: 64, nullable: true })
  @Index()
  imageHash?: string; // For duplicate image detection

  @Column({ name: 'validation_status', default: 'pending' })
  validationStatus: 'pending' | 'approved' | 'rejected';

  @Column({ name: 'ai_labels', type: 'jsonb', nullable: true })
  aiLabels?: string[]; // AI-detected labels

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}

