import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export type NotificationType = 'info' | 'success' | 'warning' | 'error';
export type NotificationCategory = 'listing' | 'user' | 'system' | 'moderation' | 'transaction';

@Entity('admin_notifications')
@Index(['read', 'createdAt'])
@Index(['category', 'createdAt'])
@Index(['adminUserId', 'read'])
export class AdminNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'admin_user_id', nullable: true })
  @Index()
  adminUserId?: string; // null = notification for all admins

  @Column({
    type: 'enum',
    enum: ['info', 'success', 'warning', 'error'],
    default: 'info',
  })
  type: NotificationType;

  @Column({
    type: 'enum',
    enum: ['listing', 'user', 'system', 'moderation', 'transaction'],
    nullable: true,
  })
  @Index()
  category?: NotificationCategory;

  @Column()
  title: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ default: false })
  @Index()
  read: boolean;

  @Column({ name: 'read_at', nullable: true })
  readAt?: Date;

  @Column({ type: 'text', nullable: true })
  link?: string; // Link to related resource (e.g., /listings/:id)

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>; // Additional data (e.g., listingId, userId, etc.)

  @CreateDateColumn({ name: 'created_at' })
  @Index()
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

