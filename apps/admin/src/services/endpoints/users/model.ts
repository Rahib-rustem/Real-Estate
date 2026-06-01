import type { User } from '@apartments/shared';

export enum ActivityType {
  LOGIN = 'LOGIN',
  LOGOUT = 'LOGOUT',
  PASSWORD_CHANGE = 'PASSWORD_CHANGE',
  LISTING_CREATED = 'LISTING_CREATED',
  LISTING_UPDATED = 'LISTING_UPDATED',
  LISTING_DELETED = 'LISTING_DELETED',
  LISTING_APPROVED = 'LISTING_APPROVED',
  LISTING_REJECTED = 'LISTING_REJECTED',
  PROMOTION_PURCHASED = 'PROMOTION_PURCHASED',
  PROMOTION_ACTIVATED = 'PROMOTION_ACTIVATED',
  TRANSACTION_CREATED = 'TRANSACTION_CREATED',
  TRANSACTION_COMPLETED = 'TRANSACTION_COMPLETED',
  PROFILE_UPDATED = 'PROFILE_UPDATED',
  ACCOUNT_SUSPENDED = 'ACCOUNT_SUSPENDED',
  ACCOUNT_UNSUSPENDED = 'ACCOUNT_UNSUSPENDED',
}

export enum SuspensionType {
  TEMPORARY = 'TEMPORARY',
  PERMANENT = 'PERMANENT',
}

export enum SuspensionReason {
  SPAM = 'SPAM',
  FRAUD = 'FRAUD',
  INAPPROPRIATE_CONTENT = 'INAPPROPRIATE_CONTENT',
  MULTIPLE_VIOLATIONS = 'MULTIPLE_VIOLATIONS',
  PAYMENT_DISPUTE = 'PAYMENT_DISPUTE',
  ABUSE = 'ABUSE',
  OTHER = 'OTHER',
}

export enum CommunicationType {
  EMAIL = 'EMAIL',
  SMS = 'SMS',
  IN_APP = 'IN_APP',
  PUSH = 'PUSH',
}

export interface UserActivityLog {
  id: string;
  customerId: string;
  activityType: ActivityType;
  description?: string;
  ipAddress?: string;
  userAgent?: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface UserSuspension {
  id: string;
  customerId: string;
  suspensionType: SuspensionType;
  reason: SuspensionReason;
  reasonDetails?: string;
  startsAt?: string;
  endsAt?: string;
  suspendedById: string;
  liftedAt?: string;
  liftedById?: string;
  liftReason?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  suspendedBy?: Record<string, unknown>;
  liftedBy?: Record<string, unknown>;
}

export interface UserCommunication {
  id: string;
  customerId: string;
  type: CommunicationType;
  subject?: string;
  message: string;
  templateId?: string;
  status: string;
  sentAt?: string;
  deliveredAt?: string;
  readAt?: string;
  failureReason?: string;
  retryCount: number;
  metadata?: Record<string, unknown>;
  sentById: string;
  createdAt: string;
  updatedAt: string;
  customer?: User;
  sentBy?: Record<string, unknown>;
}

export interface UserStatistics {
  totalListings: number;
  activeListings: number;
  approvedListings: number;
  rejectedListings: number;
  totalTransactions: number;
  totalRevenue: number;
  activePromotions: number;
  accountAge: string | { days: number; createdAt: string };
  lastLoginAt: string | null;
  lastActive?: string | null;
  suspensionCount: number;
  isCurrentlySuspended: boolean;
  listings?: { total: number; active: number; pending: number; rejected: number };
  transactions?: { total: number; completed: number; revenue: number };
}
