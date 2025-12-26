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

export enum EmailTemplateType {
  WELCOME = 'WELCOME',
  PASSWORD_RESET = 'PASSWORD_RESET',
  EMAIL_VERIFICATION = 'EMAIL_VERIFICATION',
  LISTING_APPROVED = 'LISTING_APPROVED',
  LISTING_REJECTED = 'LISTING_REJECTED',
  PROMOTION_CONFIRMATION = 'PROMOTION_CONFIRMATION',
  PROMOTION_EXPIRING = 'PROMOTION_EXPIRING',
  TRANSACTION_SUCCESS = 'TRANSACTION_SUCCESS',
  REFUND_PROCESSED = 'REFUND_PROCESSED',
  TICKET_CREATED = 'TICKET_CREATED',
  TICKET_REPLY = 'TICKET_REPLY',
  TICKET_RESOLVED = 'TICKET_RESOLVED',
  CUSTOM = 'CUSTOM',
}

@Entity('email_templates')
export class EmailTemplate {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100, unique: true })
  slug: string;

  @Column({
    type: 'enum',
    enum: EmailTemplateType,
  })
  type: EmailTemplateType;

  @Column({ type: 'varchar', length: 255 })
  subject: string;

  @Column({ name: 'html_body', type: 'text' })
  htmlBody: string;

  @Column({ name: 'text_body', type: 'text', nullable: true })
  textBody: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  variables: string[];

  @Column({ name: 'from_name', type: 'varchar', length: 255, nullable: true })
  fromName: string;

  @Column({ name: 'from_email', type: 'varchar', length: 255, nullable: true })
  fromEmail: string;

  @Column({ name: 'reply_to', type: 'varchar', length: 255, nullable: true })
  replyTo: string;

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
