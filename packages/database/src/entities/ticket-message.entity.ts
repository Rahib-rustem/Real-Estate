import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';
import { SupportTicket } from './support-ticket.entity';
import { Customer } from './customer.entity';
import { AdminUser } from './admin-user.entity';

export enum MessageSenderType {
  CUSTOMER = 'CUSTOMER',
  ADMIN = 'ADMIN',
  SYSTEM = 'SYSTEM',
}

@Entity('ticket_messages')
export class TicketMessage {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'ticket_id' })
  ticketId: string;

  @ManyToOne(() => SupportTicket)
  @JoinColumn({ name: 'ticket_id' })
  ticket: SupportTicket;

  @Column({
    name: 'sender_type',
    type: 'enum',
    enum: MessageSenderType,
  })
  senderType: MessageSenderType;

  @Column({ name: 'sender_id', nullable: true })
  senderId: string;

  // This will be populated based on senderType
  // If CUSTOMER, it's a Customer
  // If ADMIN, it's an AdminUser
  @ManyToOne(() => Customer, { nullable: true })
  @JoinColumn({ name: 'sender_id' })
  customerSender: Customer;

  @ManyToOne(() => AdminUser, { nullable: true })
  @JoinColumn({ name: 'sender_id' })
  adminSender: AdminUser;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'jsonb', nullable: true })
  attachments: Array<{
    url: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
  }>;

  @Column({ name: 'is_internal', type: 'boolean', default: false })
  isInternal: boolean;

  @Column({ name: 'is_read', type: 'boolean', default: false })
  isRead: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
