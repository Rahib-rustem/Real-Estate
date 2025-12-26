import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { AdminUser } from './admin-user.entity';

export enum BannerPosition {
  HOMEPAGE_HERO = 'HOMEPAGE_HERO',
  HOMEPAGE_SIDEBAR = 'HOMEPAGE_SIDEBAR',
  SEARCH_RESULTS_TOP = 'SEARCH_RESULTS_TOP',
  SEARCH_RESULTS_SIDEBAR = 'SEARCH_RESULTS_SIDEBAR',
  LISTING_DETAIL_TOP = 'LISTING_DETAIL_TOP',
  LISTING_DETAIL_SIDEBAR = 'LISTING_DETAIL_SIDEBAR',
}

export enum BannerStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SCHEDULED = 'SCHEDULED',
  EXPIRED = 'EXPIRED',
}

@Entity('banners')
export class Banner {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ name: 'image_url', type: 'varchar', length: 500 })
  imageUrl: string;

  @Column({ name: 'mobile_image_url', type: 'varchar', length: 500, nullable: true })
  mobileImageUrl: string;

  @Column({ name: 'link_url', type: 'varchar', length: 500, nullable: true })
  linkUrl: string;

  @Column({
    type: 'enum',
    enum: BannerPosition,
  })
  position: BannerPosition;

  @Column({
    type: 'enum',
    enum: BannerStatus,
    default: BannerStatus.INACTIVE,
  })
  status: BannerStatus;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ name: 'start_date', type: 'timestamp', nullable: true })
  startDate: Date;

  @Column({ name: 'end_date', type: 'timestamp', nullable: true })
  endDate: Date;

  @Column({ name: 'click_count', type: 'int', default: 0 })
  clickCount: number;

  @Column({ name: 'impression_count', type: 'int', default: 0 })
  impressionCount: number;

  @Column({ name: 'target_blank', type: 'boolean', default: true })
  targetBlank: boolean;

  @Column({ name: 'created_by_id' })
  createdById: string;

  @ManyToOne(() => AdminUser)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: AdminUser;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
