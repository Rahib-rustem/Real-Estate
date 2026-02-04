import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { PromotionType, PromotionStatus } from '@apartments/shared';

@Entity('promotions')
@Index(['status', 'startAt', 'endAt'])
@Index(['listingId', 'status'])
export class Promotion {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'listing_id' })
  @Index()
  listingId: string;

  @ManyToOne(() => Listing, (listing) => listing.promotions, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'listing_id' })
  listing: Listing;

  @Column({
    type: 'enum',
    enum: PromotionType,
  })
  type: PromotionType;

  @Column({ name: 'start_at', type: 'timestamptz' })
  @Index()
  startAt: Date;

  @Column({ name: 'end_at', type: 'timestamptz' })
  @Index()
  endAt: Date;

  @Column({
    type: 'enum',
    enum: PromotionStatus,
    default: PromotionStatus.ACTIVE,
  })
  @Index()
  status: PromotionStatus;

  @Column({ name: 'payment_ref', nullable: true })
  paymentRef?: string;

  @Column({ name: 'auto_renew', default: false })
  autoRenew: boolean;

  @Column({ name: 'auto_renew_failed_at', type: 'timestamptz', nullable: true })
  autoRenewFailedAt?: Date;

  @Column({ type: 'jsonb', nullable: true })
  meta?: {
    budget?: number;
    impressions?: number;
    clicks?: number;
    // Scheduled/activation tracking
    scheduledAt?: string;
    activatedAt?: string;
    cancelledAt?: string;
    cancelledBy?: string;
    // Auto-boost tracking
    boostCount?: number;
    lastBoostedAt?: string;
    boostHistory?: Array<{
      boostedAt: string;
      boostNumber: number;
    }>;
    // Admin features
    isAdminGift?: boolean;
    grantedBy?: string;
    // Expiry notification tracking
    lastExpiryNotificationSent?: string;
    // Renewal tracking
    renewedAt?: string;
    renewedBy?: string;
    renewalCount?: number;
  };
}
