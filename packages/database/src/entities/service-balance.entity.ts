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
import { PackageType } from './package.entity';

@Entity('service_balances')
@Index(['userId', 'entityType', 'entityId'], { unique: true })
export class ServiceBalance {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string; // Owner of the balance

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  @Column({
    name: 'entity_type',
    type: 'enum',
    enum: PackageType,
  })
  @Index()
  entityType: PackageType; // 'residential_complex' or 'agency'

  @Column({ name: 'entity_id' })
  @Index()
  entityId: string; // ID of the complex or agency

  @Column({ name: 'balance', type: 'decimal', precision: 10, scale: 2, default: 0 })
  balance: number; // Current balance in AZN

  @Column({ name: 'last_updated', type: 'timestamptz', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated: Date; // Last time balance was updated

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
