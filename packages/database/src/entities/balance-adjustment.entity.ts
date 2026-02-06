import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Customer } from './customer.entity';
import { AdminUser } from './admin-user.entity';

export enum BalanceType {
  SERVICE = 'service',
  LISTING = 'listing',
}

export enum AdjustmentType {
  CREDIT = 'credit',       // Add balance
  DEBIT = 'debit',         // Remove balance
  REFUND = 'refund',       // Refund from promotion
  PACKAGE_GRANT = 'package_grant', // From package purchase
  ADMIN_GRANT = 'admin_grant',     // Manual admin grant
  ADMIN_DEDUCT = 'admin_deduct',   // Manual admin deduction
  PROMOTION_PURCHASE = 'promotion_purchase', // Spent on promotion
  EXPIRY = 'expiry',       // Balance expired
}

@Entity('balance_adjustments')
@Index(['userId', 'balanceType'])
@Index(['entityType', 'entityId'])
@Index(['createdAt'])
export class BalanceAdjustment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  @Index()
  userId: string;

  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  // For agency/complex specific balances
  @Column({ name: 'entity_type', type: 'varchar', length: 50, nullable: true })
  entityType?: string; // 'agency' | 'residential_complex'

  @Column({ name: 'entity_id', type: 'uuid', nullable: true })
  entityId?: string;

  @Column({
    name: 'balance_type',
    type: 'enum',
    enum: BalanceType,
  })
  balanceType: BalanceType;

  @Column({
    name: 'adjustment_type',
    type: 'enum',
    enum: AdjustmentType,
  })
  adjustmentType: AdjustmentType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  amount: number;

  @Column({ name: 'balance_before', type: 'decimal', precision: 10, scale: 2 })
  balanceBefore: number;

  @Column({ name: 'balance_after', type: 'decimal', precision: 10, scale: 2 })
  balanceAfter: number;

  @Column({ type: 'text', nullable: true })
  reason?: string;

  // Reference to related entity (promotion, package, refund, etc.)
  @Column({ name: 'reference_type', type: 'varchar', length: 50, nullable: true })
  referenceType?: string; // 'promotion' | 'package' | 'refund'

  @Column({ name: 'reference_id', type: 'uuid', nullable: true })
  referenceId?: string;

  // Admin who made the adjustment (for manual adjustments)
  @Column({ name: 'admin_id', type: 'uuid', nullable: true })
  adminId?: string;

  @ManyToOne(() => AdminUser, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'admin_id' })
  admin?: AdminUser;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
