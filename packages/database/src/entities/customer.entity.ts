import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';

@Entity('customers')
export class Customer {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'mobile_number', unique: true })
  @Index()
  mobileNumber: string;

  @Column({ name: 'is_verified', default: false })
  isVerified: boolean;

  @Column({ name: 'profile_data', type: 'jsonb', nullable: true })
  profileData?: {
    firstName?: string;
    lastName?: string;
    email?: string;
    avatarUrl?: string;
  };

  @Column({
    name: 'user_type',
    type: 'enum',
    enum: ['owner', 'agent'],
    default: 'owner',
  })
  @Index()
  userType: 'owner' | 'agent'; // Mülkiyyətçi (owner) or Vasitəçi (agent/agency)

  @Column({ name: 'agency_name', nullable: true })
  agencyName?: string; // For agents/agencies

  @Column({ name: 'agency_description', type: 'text', nullable: true })
  agencyDescription?: string; // For agents/agencies

  @Column({ name: 'agency_logo_url', nullable: true })
  agencyLogoUrl?: string; // Agency logo image URL

  @Column({ name: 'agency_banner_url', nullable: true })
  agencyBannerUrl?: string; // Agency banner image URL

  @Column({ name: 'agency_address', nullable: true })
  agencyAddress?: string; // Agency physical address

  @Column({ name: 'agency_working_hours', nullable: true })
  agencyWorkingHours?: string; // e.g., "Hər gün: 10:00 - 20:00"

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Listing, (listing) => listing.owner)
  listings: Listing[];
}

