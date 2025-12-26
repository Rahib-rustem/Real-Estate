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

export enum SmsTemplateType {
  OTP_VERIFICATION = 'OTP_VERIFICATION',
  PASSWORD_RESET = 'PASSWORD_RESET',
  LISTING_APPROVED = 'LISTING_APPROVED',
  LISTING_REJECTED = 'LISTING_REJECTED',
  PROMOTION_CONFIRMATION = 'PROMOTION_CONFIRMATION',
  PROMOTION_EXPIRING = 'PROMOTION_EXPIRING',
  PAYMENT_SUCCESS = 'PAYMENT_SUCCESS',
  REFUND_PROCESSED = 'REFUND_PROCESSED',
  TICKET_UPDATE = 'TICKET_UPDATE',
  CUSTOM = 'CUSTOM',
}

@Entity('sms_templates')
export class SmsTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({
    type: 'enum',
    enum: SmsTemplateType,
  })
  type: SmsTemplateType;

  @Column({ type: 'text' })
  content: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  variables: string[];

  @Column({ name: 'max_length', type: 'int', default: 160 })
  maxLength: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'is_default', type: 'boolean', default: false })
  isDefault: boolean;

  @Column({ name: 'created_by_id' })
  createdById: string;

  @ManyToOne(() => AdminUser)
  @JoinColumn({ name: 'created_by_id' })
  createdBy: AdminUser;

  @Column({ name: 'last_used_at', type: 'timestamp', nullable: true })
  lastUsedAt: Date;

  @Column({ name: 'usage_count', type: 'int', default: 0 })
  usageCount: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
