import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Customer } from './customer.entity';

// Notification types for customers
export enum CustomerNotificationType {
  // Business Application
  BUSINESS_REQUEST_SUBMITTED = 'business_request_submitted',
  BUSINESS_REQUEST_APPROVED = 'business_request_approved',
  BUSINESS_REQUEST_REJECTED = 'business_request_rejected',

  // Entity (Agency/Complex)
  ENTITY_READY_FOR_REVIEW = 'entity_ready_for_review',
  ENTITY_PUBLISHED = 'entity_published',
  ENTITY_SUSPENDED = 'entity_suspended',

  // Package
  PACKAGE_PURCHASED = 'package_purchased',
  PACKAGE_ACTIVATED = 'package_activated',
  PACKAGE_EXPIRING_SOON = 'package_expiring_soon',
  PACKAGE_EXPIRED = 'package_expired',

  // Balance
  BALANCE_LOW = 'balance_low',
  BALANCE_TOPPED_UP = 'balance_topped_up',
  BALANCE_DEDUCTED = 'balance_deducted',

  // Listing
  LISTING_APPROVED = 'listing_approved',
  LISTING_REJECTED = 'listing_rejected',
  LISTING_EXPIRING = 'listing_expiring',
  LISTING_EXPIRED = 'listing_expired',

  // Promotion
  PROMOTION_STARTED = 'promotion_started',
  PROMOTION_ENDED = 'promotion_ended',

  // Agency
  AGENCY_INVITATION_RECEIVED = 'agency_invitation_received',
  AGENCY_INVITATION_ACCEPTED = 'agency_invitation_accepted',
  AGENCY_INVITATION_REJECTED = 'agency_invitation_rejected',
  AGENCY_JOIN_REQUEST_RECEIVED = 'agency_join_request_received',
  AGENCY_JOIN_REQUEST_APPROVED = 'agency_join_request_approved',
  AGENCY_JOIN_REQUEST_REJECTED = 'agency_join_request_rejected',
  AGENCY_MEMBER_ADDED = 'agency_member_added',
  AGENCY_MEMBER_REMOVED = 'agency_member_removed',
  AGENCY_MEMBER_LEFT = 'agency_member_left',

  // General
  SYSTEM_ANNOUNCEMENT = 'system_announcement',
  WELCOME = 'welcome',
}

export enum CustomerNotificationCategory {
  BUSINESS = 'business',
  PACKAGE = 'package',
  BALANCE = 'balance',
  LISTING = 'listing',
  PROMOTION = 'promotion',
  AGENCY = 'agency',
  SYSTEM = 'system',
}

export enum CustomerNotificationPriority {
  LOW = 'low',
  NORMAL = 'normal',
  HIGH = 'high',
  URGENT = 'urgent',
}

@Entity('customer_notifications')
@Index(['customerId', 'read', 'createdAt'])
@Index(['customerId', 'category', 'createdAt'])
@Index(['type', 'createdAt'])
export class CustomerNotification {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_id' })
  @Index()
  customerId: string;

  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({
    type: 'enum',
    enum: CustomerNotificationType,
    enumName: 'customer_notification_type_enum',
  })
  @Index()
  type: CustomerNotificationType;

  @Column({
    type: 'enum',
    enum: CustomerNotificationCategory,
    enumName: 'customer_notification_category_enum',
  })
  @Index()
  category: CustomerNotificationCategory;

  @Column({
    type: 'enum',
    enum: CustomerNotificationPriority,
    enumName: 'customer_notification_priority_enum',
    default: CustomerNotificationPriority.NORMAL,
  })
  priority: CustomerNotificationPriority;

  @Column({ name: 'title_az' })
  titleAz: string; // Azerbaijani title

  @Column({ name: 'title_ru', nullable: true })
  titleRu?: string; // Russian title

  @Column({ name: 'title_en', nullable: true })
  titleEn?: string; // English title

  @Column({ name: 'message_az', type: 'text' })
  messageAz: string; // Azerbaijani message

  @Column({ name: 'message_ru', type: 'text', nullable: true })
  messageRu?: string; // Russian message

  @Column({ name: 'message_en', type: 'text', nullable: true })
  messageEn?: string; // English message

  @Column({ default: false })
  @Index()
  read: boolean;

  @Column({ name: 'read_at', nullable: true })
  readAt?: Date;

  @Column({ name: 'link', nullable: true })
  link?: string; // Deep link to related page (e.g., /cabinet/packages)

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>; // Additional data (e.g., packageId, listingId)

  @Column({ name: 'sms_sent', default: false })
  smsSent: boolean; // Whether SMS was sent for this notification

  @Column({ name: 'sms_sent_at', nullable: true })
  smsSentAt?: Date;

  @Column({ name: 'email_sent', default: false })
  emailSent: boolean; // Whether email was sent for this notification

  @Column({ name: 'email_sent_at', nullable: true })
  emailSentAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  @Index()
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
