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
import { UserTier as UserTierEnum } from '@apartments/shared';

@Entity('user_tiers')
@Index(['customerId'])
export class UserTierEntity {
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
    enum: UserTierEnum,
    default: UserTierEnum.NEW,
  })
  tier: UserTierEnum;

  @Column({ name: 'upgraded_at', nullable: true })
  upgradedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
