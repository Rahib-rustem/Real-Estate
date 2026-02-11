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

export enum BusinessApplicationStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}

export enum BusinessServiceType {
  AGENCY = 'agency',
  RESIDENTIAL_COMPLEX = 'residential_complex',
  INDIVIDUAL_AGENT = 'individual_agent',
}

// Entity status for Agency and ResidentialComplex business pages
export enum EntityStatus {
  DRAFT = 'draft',                    // Admin created, not linked to user yet
  PENDING_REVIEW = 'pending_review',  // Linked to user, waiting for user to review
  ACTIVE = 'active',                  // User published, visible on site
  INACTIVE = 'inactive',              // User disabled temporarily
  SUSPENDED = 'suspended',            // Admin suspended
}

@Entity('business_applications')
@Index(['status'])
@Index(['userId'])
export class BusinessApplication {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', nullable: true })
  userId?: string;

  @ManyToOne(() => Customer, { nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: Customer;

  @Column({ name: 'name' })
  name: string;

  @Column({ name: 'mobile_number' })
  mobileNumber: string;

  @Column({ name: 'email' })
  email: string;

  @Column({
    name: 'service_type',
    type: 'enum',
    enum: BusinessServiceType,
    enumName: 'business_service_type_enum',
  })
  serviceType: BusinessServiceType;

  @Column({ name: 'company_name', nullable: true })
  companyName?: string; // Not required for INDIVIDUAL_AGENT (Fərdi agent)

  @Column({
    name: 'status',
    type: 'enum',
    enum: BusinessApplicationStatus,
    enumName: 'business_application_status_enum',
    default: BusinessApplicationStatus.PENDING,
  })
  status: BusinessApplicationStatus;

  @Column({ name: 'entity_id', nullable: true })
  @Index()
  entityId?: string; // ID of linked Agency or ResidentialComplex after admin creates it

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes?: string;

  @Column({ name: 'applicant_note', type: 'text', nullable: true })
  applicantNote?: string;

  @Column({ name: 'applicant_note_at', type: 'timestamptz', nullable: true })
  applicantNoteAt?: Date;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
