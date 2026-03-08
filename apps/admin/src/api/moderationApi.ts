import { baseApi } from './baseApi';
import type { ListingResponse, ListingStatus } from '@apartments/shared';
import type { PaginatedResponse } from '@apartments/shared';

export interface ValidationHistoryItem {
  id: string;
  listingId: string;
  validationType: 'rule_based' | 'ai_text' | 'ai_image' | 'duplicate_check';
  isValid: boolean;
  severity: 'critical' | 'warning' | null;
  errors: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'critical' | 'warning';
  }>;
  warnings: Array<{
    field: string;
    message: string;
    messageAz?: string;
    severity: 'warning';
  }>;
  validatedAt: string;
}

export const moderationApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getModerationQueue: builder.query<
      PaginatedResponse<ListingResponse>,
      { status?: ListingStatus; page?: number; limit?: number } | void
    >({
      query: (params = {}) => ({
        url: '/admin/moderation-queue',
        params: params || undefined,
      }),
      providesTags: ['ModerationQueue'],
    }),
    getPendingListingsCount: builder.query<number, void>({
      query: () => '/admin/moderation-queue/pending-count',
      transformResponse: (response: { count: number }) => response?.count ?? 0,
      providesTags: ['ModerationQueue'],
    }),
    approveListing: builder.mutation<ListingResponse, { id: string; comment?: string }>({
      query: ({ id, comment }) => ({
        url: `/admin/listings/${id}/approve`,
        method: 'POST',
        body: { comment },
      }),
      invalidatesTags: ['ModerationQueue', 'Listings'],
    }),
    rejectListing: builder.mutation<ListingResponse, { id: string; reason: string }>({
      query: ({ id, reason }) => ({
        url: `/admin/listings/${id}/reject`,
        method: 'POST',
        body: { reason },
      }),
      invalidatesTags: ['ModerationQueue', 'Listings'],
    }),
    getValidationHistory: builder.query<{ data: ValidationHistoryItem[] }, string>({
      query: (listingId) => `/admin/listings/${listingId}/validation-history`,
      providesTags: (_result, _error, listingId) => [{ type: 'Listings', id: `${listingId}-validation` }],
    }),
  }),
});

export const {
  useGetModerationQueueQuery,
  useGetPendingListingsCountQuery,
  useApproveListingMutation,
  useRejectListingMutation,
  useGetValidationHistoryQuery,
  useLazyGetValidationHistoryQuery,
} = moderationApi;
