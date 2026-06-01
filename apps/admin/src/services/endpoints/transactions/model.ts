

// Domain types colocated with this RTK slice
export interface Transaction {
  id: string;
  customerId: string;
  listingId?: string;
  promotionId?: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  stripePaymentIntentId: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
  customer?: Record<string, unknown>;
  listing?: Record<string, unknown>;
}

export interface Refund {
  id: string;
  transactionId: string;
  amount: number;
  reason: string;
  notes?: string;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  initiatedById: string;
  stripeRefundId?: string;
  failureReason?: string;
  processedAt?: string;
  createdAt: string;
  updatedAt: string;
  transaction?: Transaction;
  initiatedBy?: Record<string, unknown>;
}

export interface TransactionDispute {
  id: string;
  transactionId: string;
  customerId: string;
  reason: string;
  description: string;
  status: 'OPEN' | 'INVESTIGATING' | 'RESOLVED' | 'REJECTED';
  assignedToId?: string;
  adminNotes?: string;
  resolutionNotes?: string;
  resolvedAt?: string;
  resolvedById?: string;
  createdAt: string;
  updatedAt: string;
  transaction?: Transaction;
  customer?: Record<string, unknown>;
  assignedTo?: Record<string, unknown>;
  resolvedBy?: Record<string, unknown>;
}

export interface TransactionAnalytics {
  totalTransactions: number;
  totalRevenue: number;
  totalRefunded: number;
  netRevenue: number;
  averageTransactionValue: number;
  statusBreakdown: Record<string, number>;
  successRate: string;
}

export interface PaymentIntentRecord {
  id: string;
  userId: string;
  provider: string | null;
  paymentIntentId?: string | null;
  status: string;
  amount: number | string;
  currency: string;
  purpose: 'promotion_purchase' | 'personal_account_topup';
  relatedId?: string | null;
  createdAt: string;
  source: 'transactions' | 'personal_account';
}

export interface PaymentWebhookEvent {
  id: string;
  provider: string;
  eventId: string;
  eventType: string;
  status: 'received' | 'processed' | 'failed';
  error?: string | null;
  createdAt: string;
  processedAt?: string | null;
}

export interface PersonalAccountTransaction {
  id: string;
  userId: string;
  type: 'top_up' | 'purchase' | 'refund';
  amount: number | string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  paymentMethod?: 'bank_card' | 'terminal' | 'portmanat';
  paymentRef?: string;
  description?: string;
  relatedEntityType?: string;
  relatedEntityId?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}
