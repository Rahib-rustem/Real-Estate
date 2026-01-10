import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  Index,
  CreateDateColumn,
} from 'typeorm';

/**
 * Advanced Audit Log Entity
 * Follows best practices from global platforms (GitHub, AWS CloudTrail, etc.)
 * 
 * Tracks:
 * - Module (Agencies, Users, Listings, etc.)
 * - Actor (who performed the action - admin or customer)
 * - Action method (created, edited, deleted, approved, rejected, etc.)
 * - Before/after values (what was changed)
 * - IP address, user agent
 * - Timestamps
 */
export enum AuditModule {
  LISTINGS = 'listings',
  USERS = 'users',
  AGENCIES = 'agencies',
  ADMIN_USERS = 'admin_users',
  ROLES = 'roles',
  PERMISSIONS = 'permissions',
  TRANSACTIONS = 'transactions',
  PROMOTIONS = 'promotions',
  LOCATIONS = 'locations',
  RESIDENTIAL_COMPLEXES = 'residential_complexes',
  SUPPORT_TICKETS = 'support_tickets',
  SYSTEM = 'system',
  OTHER = 'other',
}

export enum AuditAction {
  // CRUD Operations
  CREATED = 'created',
  UPDATED = 'updated',
  DELETED = 'deleted',
  
  // Listing-specific
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PUBLISHED = 'published',
  UNPUBLISHED = 'unpublished',
  EXPIRED = 'expired',
  RENEWED = 'renewed',
  EDITED = 'edited',
  
  // User-specific
  VERIFIED = 'verified',
  UNVERIFIED = 'unverified',
  BANNED = 'banned',
  UNBANNED = 'unbanned',
  TIER_UPGRADED = 'tier_upgraded',
  TIER_DOWNGRADED = 'tier_downgraded',
  
  // Agency-specific
  MEMBER_ADDED = 'member_added',
  MEMBER_REMOVED = 'member_removed',
  MEMBER_APPROVED = 'member_approved',
  MEMBER_REJECTED = 'member_rejected',
  
  // Transaction-specific
  PAYMENT_RECEIVED = 'payment_received',
  PAYMENT_FAILED = 'payment_failed',
  REFUND_PROCESSED = 'refund_processed',
  
  // System-specific
  LOGIN = 'login',
  LOGOUT = 'logout',
  PERMISSION_GRANTED = 'permission_granted',
  PERMISSION_REVOKED = 'permission_revoked',
  
  // Generic
  VIEWED = 'viewed',
  EXPORTED = 'exported',
  IMPORTED = 'imported',
  BACKED_UP = 'backed_up',
  RESTORED = 'restored',
}

export enum ActorType {
  ADMIN = 'admin',
  CUSTOMER = 'customer',
  SYSTEM = 'system',
  API = 'api',
}

@Entity('audit_logs')
@Index(['module', 'createdAt'])
@Index(['actorType', 'actorId', 'createdAt'])
@Index(['entityType', 'entityId'])
@Index(['action', 'createdAt'])
@Index(['createdAt'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  // Module tracking (e.g., 'listings', 'users', 'agencies')
  @Column({
    type: 'enum',
    enum: AuditModule,
    default: AuditModule.OTHER,
    name: 'module',
  })
  @Index()
  module: AuditModule;

  // Actor information
  @Column({
    type: 'enum',
    enum: ActorType,
    default: ActorType.SYSTEM,
    name: 'actor_type',
  })
  @Index()
  actorType: ActorType;

  @Column({ name: 'actor_id' })
  @Index()
  actorId: string;

  @Column({ name: 'actor_name', nullable: true })
  actorName?: string; // Cached actor name for quick display

  @Column({ name: 'actor_email', nullable: true })
  actorEmail?: string; // Cached actor email

  // Action details
  @Column({
    type: 'enum',
    enum: AuditAction,
    name: 'action',
  })
  @Index()
  action: AuditAction;

  @Column({ name: 'action_description', type: 'text', nullable: true })
  actionDescription?: string; // Human-readable description

  // Entity information
  @Column({ name: 'entity_type' })
  @Index()
  entityType: string; // e.g., 'listing', 'user', 'agency'

  @Column({ name: 'entity_id' })
  @Index()
  entityId: string;

  @Column({ name: 'entity_name', nullable: true })
  entityName?: string; // Cached entity name (e.g., listing title, user name)

  // Change tracking
  @Column({ type: 'jsonb', nullable: true })
  changes?: {
    before?: Record<string, any>; // Previous values
    after?: Record<string, any>; // New values
    fields?: string[]; // List of changed field names
  };

  // Request context
  @Column({ name: 'ip_address', type: 'varchar', length: 45, nullable: true })
  @Index()
  ipAddress?: string; // IPv4 or IPv6

  @Column({ name: 'user_agent', type: 'text', nullable: true })
  userAgent?: string; // Browser/client information

  @Column({ name: 'request_id', nullable: true })
  requestId?: string; // Request ID for tracing

  @Column({ name: 'session_id', nullable: true })
  sessionId?: string; // Session ID

  // Additional metadata
  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any>; // Additional context (e.g., rejection reason, error details)

  // Result
  @Column({ name: 'success', type: 'boolean', default: true })
  success: boolean; // Whether the action succeeded

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage?: string; // Error message if action failed

  // Timestamps
  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  @Index()
  createdAt: Date;
}
