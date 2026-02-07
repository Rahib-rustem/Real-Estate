import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { Customer } from './customer.entity';

export enum PaymentMethod {
  BANK_CARD = 'bank_card',
  TERMINAL = 'terminal',
  PORTMANAT = 'portmanat',
}

export enum TransactionType {
  TOP_UP = 'top_up', // Adding money to account
  PURCHASE = 'purchase', // Spending money
  REFUND = 'refund', // Money returned
}

export enum TransactionStatus {
  PENDING = 'pending',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  REFUNDED = 'refunded',
  DISPUTED = 'disputed',
}

@Entity('personal_accounts')
@Index(['userId'], { unique: true })
export class PersonalAccount {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  @Column({ name: 'balance', type: 'decimal', precision: 10, scale: 2, default: 0 })
  balance: number; // Current balance in AZN

  @Column({ name: 'last_updated', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;
}

@Entity('personal_account_transactions')
@Index(['userId', 'status'])
@Index(['userId', 'type'])
@Index(['createdAt'])
export class PersonalAccountTransaction {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  @Column({
    type: 'enum',
    enum: TransactionType,
  })
  @Index()
  type: TransactionType; // 'top_up', 'purchase', 'refund'

  @Column({ name: 'amount', type: 'decimal', precision: 10, scale: 2 })
  amount: number; // Transaction amount in AZN

  @Column({
    type: 'enum',
    enum: TransactionStatus,
    default: TransactionStatus.PENDING,
  })
  @Index()
  status: TransactionStatus; // 'pending', 'completed', 'failed', 'cancelled'

  @Column({
    name: 'payment_method',
    type: 'enum',
    enum: PaymentMethod,
    enumName: 'payment_method_enum',
    nullable: true,
  })
  paymentMethod?: PaymentMethod; // 'bank_card', 'terminal', 'portmanat'

  @Column({ name: 'payment_ref', nullable: true })
  paymentRef?: string; // Payment reference/transaction ID

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string; // Transaction description

  @Column({ name: 'related_entity_type', nullable: true })
  relatedEntityType?: string; // e.g., 'package', 'promotion', 'listing'

  @Column({ name: 'related_entity_id', nullable: true })
  relatedEntityId?: string; // ID of related entity

  @Column({ name: 'completed_at', type: 'timestamptz', nullable: true })
  completedAt?: Date; // When transaction was completed

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
