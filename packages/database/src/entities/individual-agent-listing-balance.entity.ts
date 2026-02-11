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

/**
 * Listing quota for Fərdi agent (individual agent) – no agency, no service balance.
 * One row per user; quota/used from package activation.
 */
@Entity('individual_agent_listing_balances')
@Index(['userId'], { unique: true })
export class IndividualAgentListingBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string;

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  @Column({ name: 'quota', type: 'int', default: 0 })
  quota: number;

  @Column({ name: 'used', type: 'int', default: 0 })
  used: number;

  @Column({ name: 'last_updated', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  get remaining(): number {
    return Math.max(0, this.quota - this.used);
  }

  get hasQuota(): boolean {
    return this.remaining > 0;
  }
}
