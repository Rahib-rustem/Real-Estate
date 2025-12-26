import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Customer } from './customer.entity';
import { AdminUser } from './admin-user.entity';

export enum SuspensionType {
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT',
}

export enum SuspensionReason {
  SPAM = 'SPAM',
  FRAUD = 'FRAUD',
  INAPPROPRIATE_CONTENT = 'INAPPROPRIATE_CONTENT',
  TERMS_VIOLATION = 'TERMS_VIOLATION',
  MULTIPLE_VIOLATIONS = 'MULTIPLE_VIOLATIONS',
  USER_REQUEST = 'USER_REQUEST',
  OTHER = 'OTHER',
}

@Entity('user_suspensions')
@Index(['customerId', 'isActive'])
export class UserSuspension {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'customer_id' })
  customerId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({
    name: 'suspension_type',
    type: 'enum',
    enum: SuspensionType,
  })
  suspensionType: SuspensionType;

  @Column({
    name: 'reason',
    type: 'enum',
    enum: SuspensionReason,
  })
  reason: SuspensionReason;

  @Column({ name: 'reason_details', type: 'text', nullable: true })
  reasonDetails: string;

  @Column({ name: 'starts_at', type: 'timestamp' })
  startsAt: Date;

  @Column({ name: 'ends_at', type: 'timestamp', nullable: true })
  endsAt: Date;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  @Column({ name: 'suspended_by_id' })
  suspendedById: string;

  @ManyToOne(() => AdminUser)
  @JoinColumn({ name: 'suspended_by_id' })
  suspendedBy: AdminUser;

  @Column({ name: 'lifted_by_id', nullable: true })
  liftedById: string;

  @ManyToOne(() => AdminUser, { nullable: true })
  @JoinColumn({ name: 'lifted_by_id' })
  liftedBy: AdminUser;

  @Column({ name: 'lifted_at', type: 'timestamp', nullable: true })
  liftedAt: Date;

  @Column({ name: 'lift_reason', type: 'text', nullable: true })
  liftReason: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
