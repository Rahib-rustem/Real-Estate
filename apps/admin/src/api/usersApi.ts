import { baseApi } from './baseApi';
import type { User } from '@apartments/shared';
import type { PaginatedResponse } from '@apartments/shared';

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

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getAllUsers: builder.query<PaginatedResponse<User>, { page?: number; limit?: number; search?: string } | void>({
      query: (filters) => ({
        url: '/admin/public-users',
        params: filters || undefined,
      }),
      providesTags: (result) =>
        result?.data
          ? [
              ...result.data.map(({ id }) => ({ type: 'Users' as const, id })),
              { type: 'Users', id: 'LIST' },
            ]
          : [{ type: 'Users', id: 'LIST' }],
    }),
    updatePublicUser: builder.mutation<
      User,
      {
        userId: string;
        updateData: {
          profileData?: { firstName?: string; lastName?: string; email?: string };
          userType?: 'owner' | 'agent';
          isVerified?: boolean;
        };
      }
    >({
      query: ({ userId, updateData }) => ({
        url: `/admin/public-users/${userId}`,
        method: 'PUT',
        body: updateData,
      }),
      invalidatesTags: (_result, _error, { userId }) => [{ type: 'Users', id: userId }, { type: 'Users', id: 'LIST' }],
    }),
    deletePublicUser: builder.mutation<void, string>({
      query: (userId) => ({
        url: `/admin/public-users/${userId}`,
        method: 'DELETE',
      }),
      invalidatesTags: ['Users'],
    }),
    bulkDeleteUsers: builder.mutation<{ deleted: number }, string[]>({
      query: (ids) => ({
        url: '/admin/public-users/bulk-delete',
        method: 'POST',
        body: { ids },
      }),
      invalidatesTags: ['Users'],
    }),
    trustUser: builder.mutation<{ success: boolean; message: string; user: User }, string>({
      query: (userId) => ({
        url: `/admin/users/${userId}/trust`,
        method: 'POST',
      }),
      invalidatesTags: ['Users'],
    }),
    untrustUser: builder.mutation<{ success: boolean; message: string; user: User }, string>({
      query: (userId) => ({
        url: `/admin/users/${userId}/untrust`,
        method: 'POST',
      }),
      invalidatesTags: ['Users'],
    }),
    getUserStatistics: builder.query<UserStatistics, string>({
      query: (userId) => `/admin/users/${userId}/statistics`,
      providesTags: (_result, _error, userId) => [{ type: 'Users', id: userId }],
    }),
    getUserActivityLogs: builder.query<
      { data: UserActivityLog[]; total: number; page: number; limit: number },
      { userId: string; page?: number; limit?: number; activityType?: ActivityType; startDate?: string; endDate?: string }
    >({
      query: ({ userId, ...params }) => ({
        url: `/admin/users/${userId}/activity-logs`,
        params,
      }),
      providesTags: (_result, _error, { userId }) => [{ type: 'Users', id: userId }],
    }),
    getUserSuspensions: builder.query<UserSuspension[], { userId: string; includeInactive?: boolean }>({
      query: ({ userId, includeInactive }) => ({
        url: `/admin/users/${userId}/suspensions`,
        params: { includeInactive },
      }),
      providesTags: (_result, _error, { userId }) => [{ type: 'Users', id: userId }],
    }),
    suspendUser: builder.mutation<
      UserSuspension,
      {
        userId: string;
        suspensionData: {
          suspensionType: SuspensionType;
          reason: SuspensionReason;
          reasonDetails?: string;
          startsAt?: string;
          endsAt?: string;
        };
      }
    >({
      query: ({ userId, suspensionData }) => ({
        url: `/admin/users/${userId}/suspend`,
        method: 'POST',
        body: suspensionData,
      }),
      invalidatesTags: ['Users'],
    }),
    liftSuspension: builder.mutation<
      UserSuspension,
      { suspensionId: string; liftReason?: string }
    >({
      query: ({ suspensionId, liftReason }) => ({
        url: `/admin/users/suspensions/${suspensionId}/lift`,
        method: 'PATCH',
        body: { liftReason },
      }),
      invalidatesTags: ['Users'],
    }),
    getUserCommunications: builder.query<
      { data: UserCommunication[]; total: number; page: number; limit: number },
      { userId: string; page?: number; limit?: number; type?: CommunicationType; status?: string }
    >({
      query: ({ userId, ...params }) => ({
        url: `/admin/users/${userId}/communications`,
        params,
      }),
      providesTags: (_result, _error, { userId }) => [{ type: 'Users', id: userId }],
    }),
    sendCommunication: builder.mutation<
      UserCommunication,
      {
        userId: string;
        communicationData: {
          type: CommunicationType;
          subject?: string;
          message: string;
          templateId?: string;
          metadata?: Record<string, unknown>;
        };
      }
    >({
      query: ({ userId, communicationData }) => ({
        url: `/admin/users/${userId}/communications`,
        method: 'POST',
        body: communicationData,
      }),
      invalidatesTags: ['Users'],
    }),
  }),
});

export const {
  useGetAllUsersQuery,
  useLazyGetAllUsersQuery,
  useUpdatePublicUserMutation,
  useDeletePublicUserMutation,
  useBulkDeleteUsersMutation,
  useTrustUserMutation,
  useUntrustUserMutation,
  useGetUserStatisticsQuery,
  useLazyGetUserStatisticsQuery,
  useGetUserActivityLogsQuery,
  useLazyGetUserActivityLogsQuery,
  useGetUserSuspensionsQuery,
  useLazyGetUserSuspensionsQuery,
  useSuspendUserMutation,
  useLiftSuspensionMutation,
  useGetUserCommunicationsQuery,
  useLazyGetUserCommunicationsQuery,
  useSendCommunicationMutation,
} = usersApi;
