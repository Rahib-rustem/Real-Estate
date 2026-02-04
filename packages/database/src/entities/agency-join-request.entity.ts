import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { Agency } from './agency.entity';
import { Customer } from './customer.entity';

export enum JoinRequestStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  CANCELLED = 'cancelled',
}

export enum JoinRequestType {
  INVITATION = 'invitation', // Agency/owner invites user to join
  REQUEST = 'request', // User requests to join agency
}

@Entity('agency_join_requests')
export class AgencyJoinRequest {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'agency_id' })
  @Index()
  agencyId: string;

  @ManyToOne(() => Agency, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'agency_id' })
  agency: Agency;

  @Column({ name: 'customer_id' })
  @Index()
  customerId: string;

  @ManyToOne(() => Customer, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer: Customer;

  @Column({
    name: 'status',
    type: 'enum',
    enum: JoinRequestStatus,
    default: JoinRequestStatus.PENDING,
  })
  @Index()
  status: JoinRequestStatus;

  @Column({
    name: 'request_type',
    type: 'enum',
    enum: JoinRequestType,
    default: JoinRequestType.INVITATION,
  })
  @Index()
  requestType: JoinRequestType;

  @Column({ name: 'message', type: 'text', nullable: true })
  message?: string; // Optional message from requester (agency or user)

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}

