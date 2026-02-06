import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  OneToMany,
  Index,
} from 'typeorm';
import { Listing } from './listing.entity';
import { AgencyMember } from './agency-member.entity';
import { AgencyJoinRequest } from './agency-join-request.entity';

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
  userType: 'owner' | 'agent'; // Mülkiyyətçi (owner) or Vasitəçi (agent)

  // Note: Agency fields (agencyName, agencyDescription, etc.) have been moved to Agency entity
  // Individual agent users can join an Agency through AgencyMember relationship

  @Column({ name: 'tier', length: 20, default: 'new' })
  @Index()
  tier: string; // User tier for listing limits

  @Column({ name: 'is_trusted_for_auto_moderation', default: false })
  isTrustedForAutoModeration: boolean; // Admin-approved for auto-moderation (bina.az style)

  @Column({ name: 'trusted_at', nullable: true })
  trustedAt?: Date; // When admin approved user for auto-moderation

  @Column({ name: 'trusted_by_admin_id', nullable: true })
  trustedByAdminId?: string; // Which admin approved this user

  @Column({ name: 'verified_at', nullable: true })
  verifiedAt?: Date;

  @Column({ name: 'listings_count', type: 'int', default: 0 })
  listingsCount: number;

  @Column({ name: 'rejected_listings_count', type: 'int', default: 0 })
  rejectedListingsCount: number;

  @Column({ name: 'last_free_listing_at', nullable: true })
  lastFreeListingAt?: Date; // Track when user used their free listing (1 free per 30 days)

  @Column({ name: 'paid_listings_count', type: 'int', default: 0 })
  paidListingsCount: number; // Count of paid listings user has created

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at' })
  deletedAt?: Date;

  @OneToMany(() => Listing, (listing) => listing.owner)
  listings: Listing[];

  @OneToMany(() => AgencyMember, (member) => member.customer)
  agencyMemberships: AgencyMember[];

  @OneToMany(() => AgencyJoinRequest, (request) => request.customer)
  agencyJoinRequests: AgencyJoinRequest[];
}

