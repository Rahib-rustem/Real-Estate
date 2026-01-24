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
  })
  serviceType: BusinessServiceType;

  @Column({ name: 'company_name' })
  companyName: string;

  @Column({
    name: 'status',
    type: 'enum',
    enum: BusinessApplicationStatus,
    default: BusinessApplicationStatus.PENDING,
  })
  status: BusinessApplicationStatus;

  @Column({ name: 'admin_notes', type: 'text', nullable: true })
  adminNotes?: string;

  @Column({ name: 'reviewed_at', type: 'timestamptz', nullable: true })
  reviewedAt?: Date;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
