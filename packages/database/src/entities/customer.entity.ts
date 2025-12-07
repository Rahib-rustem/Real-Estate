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

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @OneToMany(() => Listing, (listing) => listing.owner)
  listings: Listing[];

  @OneToMany(() => AgencyMember, (member) => member.customer)
  agencyMemberships: AgencyMember[];

  @OneToMany(() => AgencyJoinRequest, (request) => request.customer)
  agencyJoinRequests: AgencyJoinRequest[];
}

