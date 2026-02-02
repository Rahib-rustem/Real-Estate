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
import { Package, PackageType } from './package.entity';
import { Customer } from './customer.entity';

export enum UserPackageStatus {
  PENDING = 'pending', // Payment pending
  ACTIVE = 'active', // Package is active
  EXPIRED = 'expired', // Package has expired
  CANCELLED = 'cancelled', // Package was cancelled
}

@Entity('user_packages')
@Index(['userId', 'status'])
@Index(['entityType', 'entityId', 'status'])
@Index(['endDate', 'status'])
export class UserPackage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id' })
  @Index()
  userId: string; // Owner of the package (complex or agency owner)

  @ManyToOne(() => Customer)
  @JoinColumn({ name: 'user_id' })
  user: Customer;

  @Column({ name: 'package_id' })
  @Index()
  packageId: string;

  @ManyToOne(() => Package)
  @JoinColumn({ name: 'package_id' })
  package: Package;

  @Column({
    name: 'entity_type',
    type: 'enum',
    enum: PackageType,
    enumName: 'package_type_enum',
  })
  @Index()
  entityType: PackageType; // 'residential_complex' or 'agency'

  @Column({ name: 'entity_id' })
  @Index()
  entityId: string; // ID of the complex or agency

  @Column({ name: 'start_date', type: 'timestamptz' })
  @Index()
  startDate: Date; // When package becomes active

  @Column({ name: 'end_date', type: 'timestamptz' })
  @Index()
  endDate: Date; // When package expires

  @Column({
    type: 'enum',
    enum: UserPackageStatus,
    default: UserPackageStatus.PENDING,
  })
  @Index()
  status: UserPackageStatus; // 'pending', 'active', 'expired', 'cancelled'

  @Column({ name: 'service_balance_initial', type: 'decimal', precision: 10, scale: 2 })
  serviceBalanceInitial: number; // Initial service balance when package was purchased

  @Column({ name: 'listing_balance_initial', type: 'int', nullable: true })
  listingBalanceInitial?: number; // Initial listing quota (for agencies)

  @Column({ name: 'payment_ref', nullable: true })
  paymentRef?: string; // Payment reference/transaction ID

  @Column({ name: 'activated_at', type: 'timestamptz', nullable: true })
  activatedAt?: Date; // When package was actually activated

  @Column({ name: 'expired_at', type: 'timestamptz', nullable: true })
  expiredAt?: Date; // When package was actually expired

  @Column({ name: 'auto_renew', type: 'boolean', default: false })
  autoRenew: boolean; // If true, package will auto-renew when it expires

  @Column({ name: 'auto_renew_failed_at', type: 'timestamptz', nullable: true })
  autoRenewFailedAt?: Date; // When auto-renewal last failed (insufficient balance)

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
