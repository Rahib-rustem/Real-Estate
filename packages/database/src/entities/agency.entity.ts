import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { AgencyMember } from './agency-member.entity';
import { AgencyJoinRequest } from './agency-join-request.entity';
import { Customer } from './customer.entity';
import { EntityStatus } from './business-application.entity';

@Entity('agencies')
export class Agency {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_id', nullable: true })
  @Index()
  ownerId?: string; // Primary owner user ID

  @ManyToOne(() => Customer, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'owner_id' })
  owner?: Customer;

  @Column({ name: 'name' })
  @Index()
  name: string; // Agency company name

  @Column({ name: 'description', type: 'text', nullable: true })
  description?: string;

  @Column({ name: 'logo_url', nullable: true })
  logoUrl?: string;

  @Column({ name: 'banner_url', nullable: true })
  bannerUrl?: string;

  @Column({ name: 'address', nullable: true })
  address?: string; // Location/area

  @Column({ name: 'working_hours', nullable: true })
  workingHours?: string; // e.g., "Hər gün: 10:00 - 20:00"

  @Column({ name: 'is_active', default: false })
  @Index()
  isActive: boolean; // Legacy field - use entityStatus instead

  @Column({
    name: 'entity_status',
    type: 'enum',
    enum: EntityStatus,
    enumName: 'entity_status_enum',
    default: EntityStatus.DRAFT,
  })
  @Index()
  entityStatus: EntityStatus;

  @Column({ name: 'trial_start_at', type: 'timestamp', nullable: true })
  trialStartAt?: Date;

  @Column({ name: 'trial_end_at', type: 'timestamp', nullable: true })
  trialEndAt?: Date;

  @Column({ name: 'trial_listing_quota', type: 'int', nullable: true })
  trialListingQuota?: number;

  /** Number of trial listing slots ever consumed (never decreases when listing is deleted). */
  @Column({ name: 'trial_listing_used', type: 'int', default: 0 })
  trialListingUsed: number;

  @Column({ name: 'trial_is_active', type: 'boolean', default: false })
  trialIsActive: boolean;

  @Column({ name: 'trial_grace_period_end_at', type: 'timestamp', nullable: true })
  trialGracePeriodEndAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;

  @OneToMany(() => AgencyMember, (member) => member.agency)
  members: AgencyMember[];

  @OneToMany(() => AgencyJoinRequest, (request) => request.agency)
  joinRequests: AgencyJoinRequest[];
}
