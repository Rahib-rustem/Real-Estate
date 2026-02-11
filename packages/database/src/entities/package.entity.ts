import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum PackageType {
  RESIDENTIAL_COMPLEX = 'residential_complex',
  AGENCY = 'agency',
  INDIVIDUAL_AGENT = 'individual_agent',
}

export enum PackageTier {
  TRIAL = 'trial', // Pulsuz Sınaq (for individual_agent)
  BASIC = 'basic',
  SILVER = 'silver',
  GOLD = 'gold',
  PLATINUM = 'platinum',
}

@Entity('packages')
@Index(['type', 'tier'])
@Index(['isActive', 'type'])
export class Package {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({
    type: 'enum',
    enum: PackageType,
  })
  @Index()
  type: PackageType; // 'residential_complex' or 'agency'

  @Column({
    type: 'enum',
    enum: PackageTier,
  })
  @Index()
  tier: PackageTier; // 'basic', 'silver', 'gold', 'platinum'

  @Column({ name: 'name' })
  name: string; // English name

  @Column({ name: 'name_az' })
  nameAz: string; // Azerbaijani name

  @Column({ name: 'price', type: 'decimal', precision: 10, scale: 2 })
  price: number; // Package price in AZN

  @Column({ name: 'duration_days' })
  durationDays: number; // 30, 60, or 90 days

  @Column({ name: 'service_balance', type: 'decimal', precision: 10, scale: 2 })
  serviceBalance: number; // Pre-paid credits in AZN for promotions

  @Column({ name: 'listing_balance', type: 'int', nullable: true })
  listingBalance?: number; // Pre-paid listing quota (for agencies only)

  @Column({ name: 'discount_percent', type: 'int', default: 0 })
  discountPercent: number; // Discount on paid services: 0, 10, 15, or 20

  @Column({ name: 'features', type: 'jsonb', nullable: true })
  features?: string[]; // List of included features

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string; // Package description

  @Column({ name: 'description_az', type: 'text', nullable: true })
  descriptionAz?: string; // Package description in Azerbaijani

  @Column({ name: 'is_active', default: true })
  @Index()
  isActive: boolean; // Whether package is available for purchase

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
