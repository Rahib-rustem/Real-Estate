import { baseApi } from './baseApi';

// Types from lib/api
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

export const transactionsApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllTransactions: builder.query<
      { data: Transaction[]; total: number; page: number; limit: number; totalPages: number },
      {
        page?: number;
        limit?: number;
        status?: string;
        startDate?: string;
        endDate?: string;
        minAmount?: number;
        maxAmount?: number;
        customerId?: string;
        search?: string;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/transactions',
        params: filters || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    getTransactionAnalytics: builder.query<
      TransactionAnalytics,
      { startDate: string; endDate: string }
    >({
      query: ({ startDate, endDate }) => ({
        url: '/admin/transactions/analytics',
        params: { startDate, endDate },
      }),
      providesTags: ['Transactions'],
    }),
    getFailedTransactions: builder.query<
      { data: Transaction[]; total: number; page: number; limit: number; totalPages: number },
      { page?: number; limit?: number } | void
    >({
      query: (params) => ({
        url: '/admin/transactions/failed',
        params: params || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    processRefund: builder.mutation<
      Refund,
      {
        transactionId: string;
        refundData: { amount: number; reason: string; notes?: string };
      }
    >({
      query: ({ transactionId, refundData }) => ({
        url: `/admin/transactions/${transactionId}/refund`,
        method: 'POST',
        body: refundData,
      }),
      invalidatesTags: ['Transactions'],
    }),
    getAllRefunds: builder.query<
      { data: Refund[]; total: number; page: number; limit: number; totalPages: number },
      {
        page?: number;
        limit?: number;
        status?: string;
        startDate?: string;
        endDate?: string;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/transactions/refunds',
        params: filters || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    getAllDisputes: builder.query<
      {
        data: TransactionDispute[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      },
      {
        page?: number;
        limit?: number;
        status?: string;
        assignedToId?: string;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/transactions/disputes',
        params: filters || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    getDisputeStatistics: builder.query<
      { total: number; open: number; investigating: number; resolved: number; rejected: number },
      void
    >({
      query: () => '/admin/transactions/disputes/stats',
      providesTags: ['Transactions'],
    }),
    createDispute: builder.mutation<
      TransactionDispute,
      {
        transactionId: string;
        customerId: string;
        reason: string;
        description: string;
      }
    >({
      query: (data) => ({
        url: '/admin/transactions/disputes',
        method: 'POST',
        body: data,
      }),
      invalidatesTags: ['Transactions'],
    }),
    assignDispute: builder.mutation<TransactionDispute, string>({
      query: (disputeId) => ({
        url: `/admin/transactions/disputes/${disputeId}/assign`,
        method: 'PATCH',
        body: {},
      }),
      invalidatesTags: ['Transactions'],
    }),
    updateDisputeNotes: builder.mutation<
      TransactionDispute,
      { disputeId: string; adminNotes: string }
    >({
      query: ({ disputeId, adminNotes }) => ({
        url: `/admin/transactions/disputes/${disputeId}/notes`,
        method: 'PATCH',
        body: { adminNotes },
      }),
      invalidatesTags: ['Transactions'],
    }),
    resolveDispute: builder.mutation<
      TransactionDispute,
      {
        disputeId: string;
        resolution: {
          status: 'RESOLVED' | 'REJECTED';
          resolutionNotes: string;
          issueRefund?: boolean;
          refundAmount?: number;
        };
      }
    >({
      query: ({ disputeId, resolution }) => ({
        url: `/admin/transactions/disputes/${disputeId}/resolve`,
        method: 'PATCH',
        body: resolution,
      }),
      invalidatesTags: ['Transactions'],
    }),
    // Payment intents
    getPaymentIntents: builder.query<
      { data: PaymentIntentRecord[]; total: number; page: number; limit: number; totalPages: number },
      {
        page?: number;
        limit?: number;
        provider?: string;
        status?: string;
        purpose?: 'promotion_purchase' | 'personal_account_topup';
        userId?: string;
        paymentIntentId?: string;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/payments/intents',
        params: filters || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    // Payment webhooks
    getPaymentWebhookEvents: builder.query<
      { data: PaymentWebhookEvent[]; total: number; page: number; limit: number; totalPages: number },
      {
        page?: number;
        limit?: number;
        provider?: string;
        status?: string;
        eventType?: string;
        eventId?: string;
        paymentIntentId?: string;
      } | void
    >({
      query: (filters) => ({
        url: '/admin/payments/webhooks',
        params: filters || undefined,
      }),
      providesTags: ['Transactions'],
    }),
    replayPaymentWebhookEvent: builder.mutation<{ success: boolean }, string>({
      query: (id) => ({
        url: `/admin/payments/webhooks/${id}/replay`,
        method: 'POST',
      }),
      invalidatesTags: ['Transactions'],
    }),
    // Personal account transactions
    getAdminPersonalAccountTransactions: builder.query<
      { data: PersonalAccountTransaction[]; total: number },
      {
        userId?: string;
        type?: 'top_up' | 'purchase' | 'refund';
        status?: 'pending' | 'completed' | 'failed' | 'cancelled';
        page?: number;
        limit?: number;
      } | void
    >({
      query: (filters) => {
        const limit = filters?.limit ?? 20;
        const page = filters?.page ?? 1;
        const offset = (page - 1) * limit;
        const params: Record<string, string> = {
          limit: limit.toString(),
          offset: offset.toString(),
        };
        if (filters?.userId) params.userId = filters.userId;
        if (filters?.type) params.type = filters.type;
        if (filters?.status) params.status = filters.status;
        return { url: '/admin/personal-accounts/transactions', params };
      },
      transformResponse: (response: { transactions: PersonalAccountTransaction[]; total: number }) => ({
        data: response.transactions || [],
        total: response.total || 0,
      }),
      providesTags: ['Transactions'],
    }),
    getAdminPersonalAccountStats: builder.query<
      {
        totalTopUps: number;
        totalPurchases: number;
        totalRefunds: number;
        pendingTransactions: number;
      },
      void
    >({
      query: () => '/admin/personal-accounts/stats',
      providesTags: ['Transactions'],
    }),
  }),
});

export const {
  useGetAllTransactionsQuery,
  useLazyGetAllTransactionsQuery,
  useGetTransactionAnalyticsQuery,
  useGetFailedTransactionsQuery,
  useProcessRefundMutation,
  useGetAllRefundsQuery,
  useGetAllDisputesQuery,
  useGetDisputeStatisticsQuery,
  useCreateDisputeMutation,
  useAssignDisputeMutation,
  useUpdateDisputeNotesMutation,
  useResolveDisputeMutation,
  useGetPaymentIntentsQuery,
  useGetPaymentWebhookEventsQuery,
  useLazyGetPaymentWebhookEventsQuery,
  useReplayPaymentWebhookEventMutation,
  useGetAdminPersonalAccountTransactionsQuery,
  useGetAdminPersonalAccountStatsQuery,
} = transactionsApi;
